import { newYearTarget } from "@/domain/seasonal/new-year-date";

import type { ComposePortalKind } from "./campaign-paths";

/** A built-in greeting picked by the URL (`?greeting=`). The URL only names it; no text is ever read from there. */
export function greetingDraft(greeting: unknown, portalKind: ComposePortalKind, now: Date) {
  if (greeting !== "new-year") return undefined;
  return {
    title: `Chúc mừng năm mới ${newYearTarget(now)}`,
    body: portalKind === "admin"
      ? "Chúc thầy cô và các bạn học sinh một năm mới mạnh khỏe, nhiều niềm vui và dạy tốt, học tốt."
      : "Chúc cả lớp năm mới mạnh khỏe, nhiều niềm vui và học thật tốt nhé.",
  };
}
