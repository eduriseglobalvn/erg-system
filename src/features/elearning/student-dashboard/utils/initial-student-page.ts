import type { StudentPageKey } from "@/features/elearning/student-dashboard/types/dashboard-view-types";

/** The tab a link asks for with `?tab=`; Tổng quan when it names none. */
export function initialStudentPage(search: string): StudentPageKey {
  const page = new URLSearchParams(search).get("tab");
  return page === "assignments" || page === "practice" || page === "scores" || page === "discussion" || page === "messages" || page === "ranking" || page === "shop" || page === "announcements" || page === "account" ? page : "overview";
}
