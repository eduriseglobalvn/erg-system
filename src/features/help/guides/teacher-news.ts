import type { HelpChapter } from "@/features/help/help-types";

/**
 * «Có gì mới»: what teachers need to know about each release, newest first. `note` is a line they can repeat to students.
 * Same facts as the notice sent to their Zalo group (section «Tin cho giáo viên» of the pull request).
 */
export const teacherNews: HelpChapter = {
  id: "co-gi-moi",
  title: "Có gì mới",
  intro: "Các thay đổi gần đây, mới nhất ở trên. Dùng câu gợi ý để giải thích khi học sinh hỏi.",
  steps: [
    {
      text: "Đăng nhập: Chrome bị đầy bộ nhớ hoặc bị chặn cookie vẫn vào được LMS. Máy tính chạy sai giờ không còn báo «Bạn chưa có quyền». Máy quá cũ hiện hướng dẫn cập nhật, không còn trang trắng.",
      note: "Nói với học sinh: «iPad cần iPadOS 15 trở lên. Máy không cập nhật được thì đăng nhập trên máy khác.»",
    },
    {
