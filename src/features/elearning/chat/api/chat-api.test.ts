import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const net = vi.hoisted(() => ({ graphQlRequest: vi.fn(), apiRequest: vi.fn() }));
vi.mock("@/lib/graphql-client", () => ({ getDefaultTenantId: () => "erg", graphQlRequest: net.graphQlRequest }));
const viewer = vi.hoisted(() => ({ session: null as null | { viewerKind: string; learnerPortal?: string } }));
vi.mock("@/platform/auth/api/elearning-viewer-session", async (original) => ({ ...(await original<object>()), getCurrentElearningViewerSession: () => viewer.session }));
vi.mock("@/lib/api-client", async (original) => ({ ...(await original<object>()), apiRequest: net.apiRequest }));

import { loadConversations, loadSupportContext, sendMessage, studentChatPortal } from "./chat-api";
import { uploadChatImage } from "./chat-media";

const message = { id: "m1", conversationId: "c1", body: "hi", link: '{"kind":"discussion"}' };

beforeEach(() => {
  net.graphQlRequest.mockReset();
  net.apiRequest.mockReset();
});

describe("chat api", () => {
  it("uses the portal a learner signed in through, else the student portal", () => {
    viewer.session = { viewerKind: "teacher", learnerPortal: "lms" };
    expect(studentChatPortal()).toBe("lms");
    viewer.session = { viewerKind: "student" };
    expect(studentChatPortal()).toBe("elearning");
    viewer.session = null;
    expect(studentChatPortal()).toBe("elearning");
  });

  it("sends the caller's idempotencyKey and carries link as JSON text both ways", async () => {
    net.graphQlRequest.mockResolvedValue({ chatSend: message });
    const sent = await sendMessage("elearning", { conversationId: "c1", body: "hi", link: { kind: "discussion" }, idempotencyKey: "key-1" });
    expect(net.graphQlRequest.mock.calls[0][0].variables.input).toEqual({
      tenantId: "erg", conversationId: "c1", body: "hi", link: '{"kind":"discussion"}', idempotencyKey: "key-1",
    });
    expect(sent.link).toEqual({ kind: "discussion" });
  });

  it("rejects a conversation list of the wrong shape", async () => {
    net.graphQlRequest.mockResolvedValue({ elearning: { chatConversations: null } });
    await expect(loadConversations("lms")).rejects.toMatchObject({ code: "INVALID_RESPONSE_SHAPE" });
  });

  it("reads bad support context JSON as null", async () => {
    net.graphQlRequest.mockResolvedValue({ elearning: { chatSupportContext: "{oops" } });
    await expect(loadSupportContext("lcms", "c1")).resolves.toBeNull();
  });
});

function stubCanvas() {
  vi.stubGlobal("Image", class {
    naturalWidth = 3200;
    naturalHeight = 800;
    onload?: () => void;
    set src(_: string) { queueMicrotask(() => this.onload?.()); }
  });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ fillRect: vi.fn(), drawImage: vi.fn() } as never);
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((done) => done(new Blob(["jpg"], { type: "image/jpeg" })));
}

describe("uploadChatImage", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("rejects a file over 5 MB before any network call", async () => {
    const big = new File([new Uint8Array(5 * 1024 * 1024 + 1)], "big.jpg", { type: "image/jpeg" });
    await expect(uploadChatImage("elearning", big)).rejects.toMatchObject({ reason: "size" });
    expect(net.apiRequest).not.toHaveBeenCalled();
  });

  it("on a deduped presign returns the mediaId without PUT or commit (commit is the original uploader's only)", async () => {
    stubCanvas();
    const put = vi.fn();
    vi.stubGlobal("fetch", put);
    net.apiRequest.mockResolvedValueOnce({ deduped: true, mediaId: "med1", url: "https://cdn/x.jpg" });

    await expect(uploadChatImage("elearning", new File(["png"], "a.png", { type: "image/png" }))).resolves.toBe("med1");

    expect(put).not.toHaveBeenCalled();
    expect(net.apiRequest).toHaveBeenCalledTimes(1);
  });

  it("presigns a JPEG no longer than 1600 px, PUTs it, commits it and returns the mediaId", async () => {
    stubCanvas();
    const put = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", put);
    net.apiRequest.mockResolvedValueOnce({ deduped: false, mediaId: "med1", uploadUrl: "https://up/x" }).mockResolvedValueOnce({});

    await expect(uploadChatImage("elearning", new File(["png"], "a.png", { type: "image/png" }))).resolves.toBe("med1");

    expect(put).toHaveBeenCalledWith("https://up/x", expect.objectContaining({ method: "PUT" }));
    expect(net.apiRequest.mock.calls[1][0]).toBe("/api/v1/elearning/media/med1/commit");
    expect(JSON.parse(net.apiRequest.mock.calls[1][1].body)).toEqual({ mediaId: "med1", width: 1600, height: 400 });
  });
});
