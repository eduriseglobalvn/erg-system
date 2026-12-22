import { apiRequest } from "@/lib/api-client";
import { API_ENDPOINTS } from "@/lib/api/api-endpoints";
import type { components } from "@/lib/api/generated/erg-openapi";
import type { GraphQlPortal } from "@/lib/graphql-client";
import {
  fitWithin,
  loadImage,
  putPresignedImage,
  QUIZ_IMAGE_MAX_BYTES,
  QUIZ_IMAGE_TYPES,
  QuizImageRejectedError,
  readAsDataUrl,
  sha256Hex,
} from "@/lib/media/quiz-image";

type Presigned = Required<Pick<components["schemas"]["MediaPresignResponse"], "deduped" | "mediaId">> & { uploadUrl?: string | null };

// HTMLImageElement + canvas + toBlob: all present on Safari 15.
async function toJpeg(file: File) {
  const image = await loadImage(await readAsDataUrl(file));
  const { width, height } = fitWithin(image.naturalWidth, image.naturalHeight);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Không thu nhỏ được ảnh.");
  context.fillStyle = "white"; // JPEG has no alpha: transparent pixels would turn black.
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
  if (!blob) throw new Error("Không thu nhỏ được ảnh.");
  return { blob, width, height };
}

/** Compresses to JPEG (long edge ≤ 1600 px), uploads, and returns the mediaId to attach. An animated GIF keeps one frame. */
export async function uploadChatImage(portal: GraphQlPortal, file: File, signal?: AbortSignal): Promise<string> {
  if (!(QUIZ_IMAGE_TYPES as readonly string[]).includes(file.type)) throw new QuizImageRejectedError("type");
  if (file.size > QUIZ_IMAGE_MAX_BYTES) throw new QuizImageRejectedError("size");
  const { blob, width, height } = await toJpeg(file);
  const sha256 = await sha256Hex(blob);
  const { deduped, mediaId, uploadUrl } = await apiRequest<Presigned>(API_ENDPOINTS.elearning.mediaPresign, {
    body: JSON.stringify({ sha256, mimeType: blob.type, byteSize: blob.size, originalName: file.name }),
    method: "POST",
    portal,
    signal,
  });
  // Presign already granted a deduped asset to us; commit accepts only its original uploader (404 for anyone else).
  if (deduped) return mediaId;
  if (uploadUrl) await putPresignedImage(uploadUrl, blob, blob.type, sha256);
  await apiRequest(API_ENDPOINTS.elearning.mediaCommit(mediaId), {
    body: JSON.stringify({ mediaId, width, height }),
    method: "POST",
    portal,
    signal,
  });
  return mediaId;
}
