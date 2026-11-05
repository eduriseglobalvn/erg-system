import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import { type ElementType } from "react";
import AlertTriangle from "@mui/icons-material/WarningAmberOutlined";
import BarChart3 from "@mui/icons-material/BarChartOutlined";
import BookOpenCheck from "@mui/icons-material/LibraryBooksOutlined";
import Building2 from "@mui/icons-material/BusinessOutlined";
import CalendarDays from "@mui/icons-material/CalendarMonthOutlined";
import ClipboardCheck from "@mui/icons-material/FactCheckOutlined";
import FileText from "@mui/icons-material/DescriptionOutlined";
import LibraryBig from "@mui/icons-material/LocalLibraryOutlined";
import UsersRound from "@mui/icons-material/GroupsOutlined";
import { DashboardSectionCard } from "@/components/dashboard/dashboard-page-shell";
import type { ClassroomSchool } from "@/domain/school/classroom-types";
import { LcmsActionRow, LcmsMetricCard, LcmsStatusChip } from "@/features/lcms/components/admin-ui";
import { ActionItem, CenterRow } from "./admin-operations-support";

export function AdminOverview({
  centers,
  classCount,
  onOpenLeaf,
  studentCount,
}: {
  centers: ClassroomSchool[];
  classCount: number;
  onOpenLeaf: (leafId: string) => void;
  studentCount: number;
}) {
  const flaggedStudents = centers.reduce((sum, center) => sum + center.flaggedStudents, 0);
  const coverageItems = [
    {
      icon: ClipboardCheck,
      lmsArea: "Homework",
      lcmsSource: "Quiz bank + Gói giao bài",
      status: "Đủ nguồn",
      leafId: "quiz-bank",
      detail: "Bài Train/Test có thể giao lại ngay.",
    },
    {
      icon: BarChart3,
      lmsArea: "Score",
      lcmsSource: "Thang điểm + rubric",
      status: "Setup",
      leafId: "rubric-templates",
      detail: "Chuẩn phân loại kết quả trước khi đẩy sang bảng điểm.",
    },
    {
      icon: CalendarDays,
      lmsArea: "Attendance, Calendar",
      lcmsSource: "Mẫu buổi học",
      status: "Setup",
      leafId: "session-templates",
      detail: "Khung buổi học, ghi chú lớp và quy tắc điểm danh.",
    },
    {
      icon: LibraryBig,
      lmsArea: "Resources",
      lcmsSource: "Quản trị học liệu",
      status: "Đang dùng",
      leafId: "resources",
      detail: "Taxonomy, metadata, file học liệu và publish.",
    },
    {
      icon: FileText,
      lmsArea: "Reports",
      lcmsSource: "Mẫu báo cáo",
      status: "Setup",
      leafId: "report-templates",
      detail: "Chỉ số, nhãn cảnh báo và cấu trúc tổng hợp.",
    },
    {
      icon: BookOpenCheck,
      lmsArea: "Quiz runtime",
      lcmsSource: "Tạo quiz",
      status: "Đang dùng",
      leafId: "course-modules",
      detail: "Biên soạn slide, câu hỏi và cấu hình player.",
    },
  ] satisfies Array<{
    detail: string;
    icon: ElementType;
    leafId: string;
    lcmsSource: string;
    lmsArea: string;
    status: string;
  }>;

  return (
    <Stack spacing={2.5}>
      <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))", lg: "repeat(4, minmax(0, 1fr))" } }}>
        <LcmsMetricCard icon={<Building2 fontSize="small" />} label="Đơn vị trong scope" value={String(centers.length)} detail="Đơn vị backend cấp quyền quản trị." tone="blue" />
        <LcmsMetricCard icon={<Building2 fontSize="small" />} label="Lớp học" value={String(classCount)} detail="Đang nhận nội dung." tone="emerald" />
        <LcmsMetricCard icon={<UsersRound fontSize="small" />} label="Học sinh" value={studentCount.toLocaleString("vi-VN")} detail="Tài khoản đích." tone="violet" />
        <LcmsMetricCard icon={<AlertTriangle fontSize="small" />} label="Cần rà soát" value={String(flaggedStudents)} detail="Ảnh hưởng vận hành LMS." tone="amber" />
      </Box>

      <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { lg: "minmax(0,1.45fr) minmax(320px,0.8fr)" } }}>
        <DashboardSectionCard
          title="Admin cung cấp gì cho Teacher Workspace"
          description="Mỗi chức năng giáo viên dùng trong Teacher Workspace đều có nguồn cấu hình hoặc nội dung tương ứng ở Admin."
        >
          <Box sx={{ display: "grid", gap: 1.5, mt: 1 }}>
            {coverageItems.map((item) => (
              <LmsCoverageRow key={item.lmsArea} item={item} onOpenLeaf={onOpenLeaf} />
            ))}
          </Box>
        </DashboardSectionCard>

        <DashboardSectionCard
          title="Việc cần xử lý"
          description="Chỉ giữ các việc ảnh hưởng trực tiếp tới khả năng giao bài và xuất bản."
        >
          <Stack spacing={1.5} sx={{ mt: 1 }}>
            {flaggedStudents > 0 ? <ActionItem title="Học sinh cần rà soát" detail={`${flaggedStudents} học sinh được backend đánh dấu trong scope hiện tại.`} urgent /> : null}
            {centers.length === 0 ? <ActionItem title="Chưa có dữ liệu đơn vị" detail="Backend chưa trả đơn vị nào cho scope hiện tại; kiểm tra quyền hoặc tải lại." urgent /> : null}
            {flaggedStudents === 0 && centers.length > 0 ? <ActionItem title="Không có cảnh báo" detail="Backend chưa trả cảnh báo vận hành trong scope hiện tại." /> : null}
          </Stack>
        </DashboardSectionCard>
      </Box>

      <Box sx={{ display: "grid", gap: 3 }}>
        <DashboardSectionCard 
          title="Sức khỏe vận hành theo đơn vị" 
          description="Theo dõi cơ sở đang nhận nội dung, lớp học và tín hiệu cần hỗ trợ."
        >
          <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { lg: "repeat(2, minmax(0, 1fr))" }, mt: 1 }}>
            {centers.map((center) => (
              <CenterRow key={center.id} center={center} />
            ))}
          </Box>
        </DashboardSectionCard>
      </Box>
    </Stack>
  );
}

export function LmsCoverageRow({
  item,
  onOpenLeaf,
}: {
  item: {
    detail: string;
    icon: ElementType;
    leafId: string;
    lcmsSource: string;
    lmsArea: string;
    status: string;
  };
  onOpenLeaf: (leafId: string) => void;
}) {
  const Icon = item.icon;
  const setup = item.status === "Setup";

  return (
    <LcmsActionRow
      onClick={() => onOpenLeaf(item.leafId)}
      icon={<Icon fontSize="small" />}
      tone={setup ? "amber" : "blue"}
      action={<LcmsStatusChip tone={setup ? "amber" : "emerald"}>{item.status}</LcmsStatusChip>}
    >
      <Box component="span" sx={{ display: "grid", gap: { xs: 0.5, sm: 2 }, gridTemplateColumns: { sm: "minmax(0,0.7fr) minmax(0,1fr)" } }}>
        <Box component="span" sx={{ minWidth: 0 }}>
          <Box component="span" sx={{ color: "text.disabled", display: "block", fontWeight: "fontWeightBold", textTransform: "uppercase", typography: "caption" }}>LMS</Box>
          <Box component="span" sx={{ color: "text.primary", display: "block", fontWeight: "fontWeightBold", mt: 0.25, overflow: "hidden", textOverflow: "ellipsis", typography: "body2", whiteSpace: "nowrap" }}>{item.lmsArea}</Box>
        </Box>
        <Box component="span" sx={{ minWidth: 0 }}>
          <Box component="span" sx={{ color: "text.secondary", display: "block", fontWeight: "fontWeightBold", overflow: "hidden", textOverflow: "ellipsis", typography: "body2", whiteSpace: "nowrap" }}>{item.lcmsSource}</Box>
          <Box component="span" sx={{ color: "text.secondary", display: "-webkit-box", fontWeight: "fontWeightMedium", lineHeight: 1.75, mt: 0.5, overflow: "hidden", typography: "caption", WebkitBoxOrient: "vertical", WebkitLineClamp: 2 }}>{item.detail}</Box>
        </Box>
      </Box>
    </LcmsActionRow>
  );
}
