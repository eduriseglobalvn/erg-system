import { toast } from "sonner";

import { attendanceRate, averageScore, didRate, goodRate, lateRate, leftRate, lessonLogRate, meanScore, quality, qualityLevel, QUALITY_META, weakRate } from "@/features/lcms/school-management/monitoring/monitor-model";
import type { MonitorView } from "@/features/lcms/school-management/monitoring/monitor-view";

const tenth = (value: number | null) => (value === null ? "" : Math.round(value * 10) / 10);
const whole = (value: number | null) => (value === null ? "" : Math.round(value));

/** One line per school, or per class of the chosen school, with the figures of the last full week. */
export function monitorSheet(view: MonitorView): Array<Array<number | string>> {
  const period = view.monitor.weeks[view.monitor.weeks.length - 1];
  return [
    [`Giám sát đào tạo · ${view.school?.name ?? "Tất cả trường"} · tuần ${period.start} đến ${period.end}`],
    [
      view.school ? "Lớp" : "Trường", "Quận", "Số lớp", "Học sinh", "Chất lượng", "Đánh giá", "Làm bài (%)", "Điểm tốt (%)", "Dưới 500 (%)", "Điểm TB", "Điểm luyện tập",
      "Điểm kiểm tra", "Nộp trễ (%)", "Đi học (%)", `Nghỉ hẳn từ ${view.since}`, "Nghỉ hẳn (%)", "Cần quan tâm", "Ghi sổ đầu bài đúng hạn (%)", "Bài giao trong tuần", "Tiết chưa điểm danh", "Câu hỏi chờ trả lời",
    ],
    ...view.rows.map(({ unit, week }) => [
      unit.name, unit.district ?? "", unit.classCount, unit.studentCount, whole(quality(week)), QUALITY_META[qualityLevel(quality(week))].label, tenth(didRate(week)), tenth(goodRate(week)),
      tenth(weakRate(week)), whole(averageScore(week)), whole(meanScore(week.practiceSum, week.practiceCount)), whole(meanScore(week.testSum, week.testCount)), tenth(lateRate(week)), tenth(attendanceRate(week)),
      unit.now.left, tenth(leftRate(unit)), unit.now.watch, tenth(lessonLogRate(week)), unit.now.assignments, unit.now.unmarkedLessons, unit.now.openQuestions,
    ]),
  ];
}

/** Builds the workbook in the browser (xlsx is loaded on click). Names are text cells, so class "5/1" stays a class. */
export async function exportMonitor(view: MonitorView) {
  try {
    const XLSX = await import("xlsx");
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(monitorSheet(view)), "Giám sát");
    XLSX.writeFile(workbook, `giam-sat-dao-tao-${view.monitor.weeks[view.monitor.weeks.length - 1].start}.xlsx`);
  } catch {
    toast.error("Không xuất được file Excel. Thử lại.");
  }
}
