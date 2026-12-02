import {
  commitQuizEditorMedia,
  presignQuizEditorMedia,
  type QuizEditorDraftDocument,
  type QuizEditorMediaCommitInput,
  type QuizEditorMediaCommitResult,
  type QuizEditorMediaPresignInput,
  type QuizEditorMediaPresignResult,
} from "@/features/lcms/quiz/quiz-editor/api/quiz-editor-api";
import { ApiClientError } from "@/lib/api-client";
import { QUIZ_IMAGE_TYPES, readImageSize } from "@/lib/media/quiz-image";

export type QuizImageUploader = {
  presign: (input: QuizEditorMediaPresignInput) => Promise<QuizEditorMediaPresignResult>;
  put: (uploadUrl: string, blob: Blob, mimeType: string, sha256: string) => Promise<void>;
  commit: (input: QuizEditorMediaCommitInput) => Promise<QuizEditorMediaCommitResult>;
};

export function createQuizImageUploader(): QuizImageUploader {
  return {
    presign: presignQuizEditorMedia,
    commit: commitQuizEditorMedia,
    async put(uploadUrl, blob, mimeType, sha256) {
      // The backend signs these checksum headers into the URL; without them R2 rejects the PUT.
      const headers = {
        "Content-Type": mimeType,
        "x-amz-checksum-sha256": hexToBase64(sha256),
        "x-amz-sdk-checksum-algorithm": "SHA256",
      };
      let response: Response;
      try {
        response = await fetch(uploadUrl, { method: "PUT", body: blob, headers });
      } catch (error) {
        // A dropped connection must read as a network error so the sync engine retries it.
        throw new ApiClientError(error instanceof Error && error.message ? error.message : "Tải ảnh lên thất bại (mất kết nối).", "NETWORK_ERROR", 0);
      }
      if (!response.ok) throw new Error(`Tải ảnh lên thất bại (${response.status}).`);
    },
  };
}

// Only raster types the server accepts are uploaded: one rejected type (an SVG placeholder) would fail every save.
const isUploadableImage = (value: string) =>
  QUIZ_IMAGE_TYPES.some((type) => value.startsWith(`data:${type};`) || value.startsWith(`data:${type},`));

export function dataUrlToBlob(dataUrl: string): Blob {
  const comma = dataUrl.indexOf(",");
  const header = /^data:([^;,]*)((?:;[^,]*)?)$/.exec(comma < 0 ? "" : dataUrl.slice(0, comma));
  if (!header) throw new Error("Ảnh không hợp lệ (data URL sai định dạng).");
  const mime = header[1] || "application/octet-stream";
  const payload = dataUrl.slice(comma + 1);
  try {
    if (header[2].includes(";base64")) {
      const binary = atob(payload);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
      return new Blob([bytes], { type: mime });
    }
    return new Blob([decodeURIComponent(payload)], { type: mime });
  } catch {
    throw new Error("Ảnh không hợp lệ (không giải mã được data URL).");
  }
}

export function hexToBase64(hex: string): string {
  return btoa(String.fromCharCode(...(hex.match(/../g) ?? []).map((byte) => parseInt(byte, 16))));
}

async function sha256Hex(blob: Blob): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}

function collect(value: unknown, found: Set<string>): void {
  if (typeof value === "string") {
    if (isUploadableImage(value)) found.add(value);
  } else if (Array.isArray(value)) {
    value.forEach((item) => collect(item, found));
  } else if (value && typeof value === "object") {
    Object.values(value).forEach((item) => collect(item, found));
  }
}

function replace(value: unknown, urls: Map<string, string>): unknown {
  if (typeof value === "string") return urls.get(value) ?? value;
  if (Array.isArray(value)) return value.map((item) => replace(item, urls));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, replace(item, urls)]));
  }
  return value;
}

export async function uploadInlineImages(
  doc: QuizEditorDraftDocument,
  uploader: QuizImageUploader,
  digest: (blob: Blob) => Promise<string> = sha256Hex,
  readSize: (dataUrl: string) => Promise<{ width: number; height: number }> = readImageSize,
  /** Long-lived data URL → server URL map, so a later save skips images already uploaded. */
  cache?: Map<string, string>,
): Promise<QuizEditorDraftDocument & { failedImages?: string[] }> {
  const inline = new Set<string>();
  collect(doc, inline);
  if (inline.size === 0) return doc;

  const urls = new Map<string, string>();
  const bySha = new Map<string, string>(); // identical bytes under different strings upload once
  const failedImages: string[] = [];
  for (const dataUrl of inline) {
    const cached = cache?.get(dataUrl);
    if (cached) {
      urls.set(dataUrl, cached);
      continue;
    }
    try {
      const blob = dataUrlToBlob(dataUrl);
      const sha256 = await digest(blob);
      let url = bySha.get(sha256);
      if (!url) {
        const presigned = await uploader.presign({ sha256, mimeType: blob.type, byteSize: blob.size });
        if (!presigned.deduped && presigned.uploadUrl) await uploader.put(presigned.uploadUrl, blob, blob.type, sha256);
        const { width, height } = await readSize(dataUrl);
        url = (await uploader.commit({ mediaId: presigned.mediaId, width, height })).url;
        bySha.set(sha256, url);
      }
      urls.set(dataUrl, url);
      cache?.set(dataUrl, url);
    } catch (error) {
      // Signed out: the whole save waits for re-login. Any other image failure (R2 CORS, a bad file) must not hold
      // back the rest of the draft (A1): the image is left out of this save and stays on the device for a retry.
      if (error instanceof ApiClientError && error.status === 401) throw error;
      failedImages.push(dataUrl);
      urls.set(dataUrl, "");
    }
  }
  const sent = replace(doc, urls) as QuizEditorDraftDocument;
  return failedImages.length ? { ...sent, failedImages } : sent;
}
