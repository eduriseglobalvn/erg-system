import { afterEach, expect, it, vi } from "vitest";

import { clearTeacherSessionSnapshot, TEACHER_LOCAL_SESSION_KEY } from "@/platform/auth/api/auth-token-storage";
import { requestErrorText } from "../components/requests/request-model";
import { schoolPunchApi } from "./school-punch-api";
import { timekeepingApi } from "./timekeeping-api";

afterEach(() => {
  clearTeacherSessionSnapshot();
  window.localStorage.clear();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

// The real client: the backend puts its error code in the envelope's `errors`, and the screens read `code` / `status`.
const answer = async (status: number, body: object) => {
  vi.stubEnv("VITE_API_BASE", "https://api.erg.test");
  window.localStorage.setItem(TEACHER_LOCAL_SESSION_KEY, JSON.stringify({ accountId: "a", accessToken: "t", loggedInAt: new Date().toISOString(), portal: "ams", portals: ["ams", "lms", "lcms", "crm"], rememberMe: true }));
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } })));
  return schoolPunchApi.assignments({}).then(() => { throw new Error("expected a failure"); }, (error: unknown) => error);
};

it("reads the code from `errors` and shows the server's sentence", async () => {
  const error = await answer(409, { statusCode: 409, message: "Đã có lượt gán trùng ngày", errors: "ASSIGNMENT_OVERLAP" });
  expect(error).toMatchObject({ code: "ASSIGNMENT_OVERLAP", status: 409 });
  expect(requestErrorText(error)).toBe("Đã có lượt gán trùng ngày");
});

it("keeps the 404 of a server without the API, which hides the tab", async () => {
  expect(await answer(404, { statusCode: 404, message: "Not Found", errors: "NOT_FOUND" })).toMatchObject({ status: 404 });
});

it("sends the school punch with its Idempotency-Key", async () => {
  await answer(500, {});
  const fetchMock = vi.mocked(fetch);
  fetchMock.mockClear();
  fetchMock.mockResolvedValue(new Response(JSON.stringify({ statusCode: 200, data: {} }), { status: 200, headers: { "Content-Type": "application/json" } }));
  await timekeepingApi.schoolPunch({ schoolId: "s1", direction: "IN" }, "key-1");
  const [url, init] = fetchMock.mock.calls[0];
  expect(String(url)).toContain("school-punches");
  expect(new Headers(init?.headers).get("Idempotency-Key")).toBe("key-1");
});
