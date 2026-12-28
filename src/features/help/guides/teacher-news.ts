import type { HelpChapter } from "@/features/help/help-types";

/**
 * «Có gì mới»: what teachers need to know about each release, newest first. `note` is a line they can repeat to students.
 * Same text as the notice sent to their Zalo group (section «Tin cho giáo viên» of the pull request).
 */
export const teacherNews: HelpChapter = {
  id: "co-gi-moi",
  title: "Có gì mới",
  intro: "Các thay đổi gần đây, mới nhất ở trên. Dùng câu gợi ý để giải thích khi học sinh hỏi.",
  steps: [
    {
      text: "28/12/2026, menu giao diện năm mới: di chuột vào tên cổng ở đầu menu vẫn đọc được chữ, và số thông báo ở mục đang mở không còn bị hoa mai che.",
    },
    {
      text: "27/12/2026, cách tính XP: sai quá nửa số câu hoặc làm bừa thì được 0 XP. Đúng từ một nửa trở lên vẫn có XP.",
      note: "Nói với học sinh: «Làm cẩn thận thì được XP, làm bừa thì không.»",
    },
    {
      text: "27/12/2026, bỏ bài: bậc càng cao trừ càng nhiều, từ 100 XP (Gỗ) đến 200 XP (Kim cương, Cao thủ).",
      note: "Nói với học sinh: «Bậc cao thì càng phải giữ, đừng bỏ bài.»",
    },
    {
      text: "Từ 28/12/2026, trứng ấm thêm nhờ nhiều nhất 3 bài mỗi ngày, tính cả bài thầy cô giao và Tự ôn.",
      note: "Nói với học sinh: «Mỗi ngày làm đều 3 bài là đủ cho trứng, không cần làm dồn.»",
    },
  ],
};
