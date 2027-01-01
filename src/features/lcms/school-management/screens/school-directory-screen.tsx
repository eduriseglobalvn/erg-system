import AddRoundedIcon from "@mui/icons-material/AddRounded";
import FileDownloadRoundedIcon from "@mui/icons-material/FileDownloadRounded";
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Skeleton from "@mui/material/Skeleton";
import { useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgEmptyState, ErgErrorState } from "@/components/erg-mui/erg-feedback";
import { ErgSearchField, ErgSelect } from "@/components/erg-mui/erg-form";
import { useAdminShellModel } from "@/features/lcms/admin-shell-context";
import { CountStrip } from "@/features/lcms/school-management/components/count-strip";
import { SchoolFormDialog } from "@/features/lcms/school-management/components/school-form-dialog";
import { SchoolRowMenu } from "@/features/lcms/school-management/components/school-list-parts";
import { useSchoolManagementContext } from "@/features/lcms/school-management/components/school-management-context";
import { SchoolPage } from "@/features/lcms/school-management/components/school-page";
import { SchoolPager, SchoolPanel, Segments } from "@/features/lcms/school-management/components/school-ui";
import { usePage } from "@/features/lcms/school-management/components/use-page";
import { type DirectoryMark, type DirectoryOrder, type DirectoryRow, directoryRows, type DirectoryState, exportDirectory, matchesMark, orderRows, searchRows, stateOf } from "@/features/lcms/school-management/directory/school-directory-model";
import { SchoolDirectoryCards, SchoolDirectoryTable } from "@/features/lcms/school-management/directory/school-directory-results";
import { formatCount, QUALITY_META } from "@/features/lcms/school-management/monitoring/monitor-model";
import { trainingMonitorQuery } from "@/features/lcms/school-management/monitoring/training-monitor-api";
import { useSchoolActions } from "@/features/lcms/school-management/hooks/use-school-actions";
import type { SchoolDraft } from "@/features/lcms/school-management/types/school-management-types";
import { adminPath } from "@/platform/workspaces/workspace-paths";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const STATES: ReadonlyArray<readonly [DirectoryState, string]> = [["working", "Đang hợp tác"], ["paused", "Tạm dừng"], ["archived", "Đã lưu trữ"]];
const ORDERS: ReadonlyArray<readonly [DirectoryOrder, string]> = [["first", "Cần xem trước"], ["best", "Chất lượng cao"], ["name", "Tên A–Z"]];

const MARKS: ReadonlyArray<{ color: string; label: string; value: DirectoryMark }> = [
  { color: t.monitor.excused, label: "trường", value: "all" },
  { ...QUALITY_META.good, value: "good" },
  { ...QUALITY_META.fair, value: "fair" },
  { ...QUALITY_META.review, value: "review" },
  { color: t.monitor.left, label: "Thiếu giáo viên", value: "missing" },
];
const ALL = "all";

// The other screens about one school, opened straight from its row.
const ROW_LINKS = [
  { label: "Người học", path: "/schools/students" },
  { label: "Giáo viên phụ trách", path: "/schools/class-teachers" },
  { label: "Giám sát đào tạo", path: "/schools/reports" },
  { label: "Bảng điểm lớp", path: "/schools/scores" },
];

export default function SchoolDirectoryScreen() {
  const { error, isLoading, refetch, saveSchool, schools, selectSchool } = useSchoolManagementContext();
  const { canAccess } = useAdminShellModel();
  const { canCreate } = useSchoolActions();
  const navigate = useNavigate();
  const isPhone = useMediaQuery(useTheme().breakpoints.down("sm"), { noSsr: true });
  const [adding, setAdding] = useState(false);
  const [district, setDistrict] = useState("");
  const [mark, setMark] = useState<DirectoryMark>("all");
  const [order, setOrder] = useState<DirectoryOrder>("first");
  const [search, setSearch] = useState("");
  const [state, setState] = useState<DirectoryState>("working");
  const [picked, setPicked] = useState<"cards" | "table" | null>(null);
  const layout = picked ?? (isPhone ? "cards" : "table");

  // The ratings join the list when they arrive; the list works without them.
  const monitor = useQuery({ ...trainingMonitorQuery(null), enabled: schools.length > 0, meta: { silent: true } });
  const rows = useMemo(() => directoryRows(schools, monitor.data?.units), [monitor.data, schools]);
  const found = searchRows(rows, { district, search, state });
  const shown = orderRows(found.filter((row) => matchesMark(row, mark)), order);
  const page = usePage(shown, layout === "cards" ? 12 : 10, [district, mark, order, search, state].join("|"));

  const working = rows.filter((row) => stateOf(row.school) === "working");
  const total = (key: "classes" | "students") => formatCount(working.reduce((sum, row) => sum + row[key], 0));
  const districts = [...new Set(schools.map((school) => school.district).filter(Boolean))].sort((a, b) => a.localeCompare(b, "vi", { numeric: true }));

  function openSchool(id: string, path = "/schools/detail") {
    selectSchool(id);
    void navigate({ href: `${adminPath(path)}?schoolId=${encodeURIComponent(id)}` });
  }

  async function createSchool(draft: SchoolDraft) {
    // The dialog says a taken name at the name field.
    const id = await saveSchool(draft, undefined, { conflictShownHere: true });
    if (id) void navigate({ href: `${adminPath("/schools/detail")}?schoolId=${encodeURIComponent(id)}` });
  }

  const menu = (row: DirectoryRow) => (
    <SchoolRowMenu
      actions={ROW_LINKS.filter((link) => canAccess(adminPath(link.path))).map((link) => ({ label: link.label, onClick: () => openSchool(row.school.id, link.path) }))}
      label={`Mở mục khác của ${row.school.name}`}
    />
  );
  const Results = layout === "cards" ? SchoolDirectoryCards : SchoolDirectoryTable;
  const results = <Results menu={menu} onOpen={openSchool} rows={page.items} />;

  return (
    <SchoolPage
      actions={(
        <>
          <ErgButton disabled={!shown.length} onClick={() => void exportDirectory(shown)} startIcon={<FileDownloadRoundedIcon />} variant="outlined">Xuất danh sách</ErgButton>
          {canCreate ? <ErgButton onClick={() => setAdding(true)} startIcon={<AddRoundedIcon />} variant="contained">Thêm trường</ErgButton> : null}
        </>
      )}
      facts={schools.length ? `${working.length} trường đang hợp tác · ${total("students")} học sinh · ${total("classes")} lớp` : undefined}
      section="/schools/list"
      title="Danh sách trường"
    >
      {error && !schools.length ? (
        <ErgErrorState action={<ErgButton onClick={() => void refetch()} variant="outlined">Thử lại</ErgButton>} description="Vui lòng kiểm tra kết nối, phiên đăng nhập hoặc quyền truy cập rồi thử lại." title="Không tải được danh sách trường" />
      ) : isLoading ? <DirectorySkeleton /> : !schools.length ? (
        <Paper variant="outlined"><ErgEmptyState description={canCreate ? "Bấm «Thêm trường» để tạo trường đầu tiên." : undefined} title="Chưa có trường nào" /></Paper>
      ) : (
        <>
          {state === "working" && monitor.data ? <CountStrip items={MARKS.map((item) => ({ ...item, count: found.filter((row) => matchesMark(row, item.value)).length }))} label="Lọc theo đánh giá" onChange={setMark} value={mark} /> : null}
          <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1.25, justifyContent: "space-between" }}>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.25, "& .MuiOutlinedInput-root": { bgcolor: "background.paper" }, "& > *": { flex: { xs: "1 1 140px", sm: "0 0 auto" } } }}>
              <ErgSearchField onChange={(event) => setSearch(event.target.value)} placeholder="Tìm trường" slotProps={{ htmlInput: { "aria-label": "Tìm trường" } }} sx={{ width: { sm: 220 } }} value={search} />
              <ErgSelect fullWidth={false} onChange={(event) => setDistrict(event.target.value === ALL ? "" : event.target.value)} options={[{ label: "Tất cả quận", value: ALL }, ...districts.map((name) => ({ label: name, value: name }))]} size="small" slotProps={{ htmlInput: { "aria-label": "Quận" } }} value={district || ALL} />
              <ErgSelect fullWidth={false} onChange={(event) => setOrder(event.target.value as DirectoryOrder)} options={ORDERS.map(([value, label]) => ({ label, value }))} size="small" slotProps={{ htmlInput: { "aria-label": "Sắp xếp" } }} value={order} />
            </Box>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.25, maxWidth: "100%" }}>
              <Segments label="Trạng thái" onChange={(next) => { setState(next); setMark("all"); }} options={STATES.map(([value, label]) => [value, `${label} ${rows.filter((row) => stateOf(row.school) === value).length}`] as const)} value={state} />
              <Segments label="Kiểu xem" onChange={setPicked} options={[["table", "Bảng"], ["cards", "Thẻ"]]} value={layout} />
            </Box>
          </Box>
          {!shown.length ? (
            <Paper variant="outlined"><ErgEmptyState description="Thử tên khác hoặc bỏ bớt bộ lọc." title="Không có trường nào khớp" /></Paper>
          ) : layout === "cards" ? <>{results}<SchoolPager page={page} /></> : <SchoolPanel label="Kết quả">{results}<SchoolPager page={page} /></SchoolPanel>}
        </>
      )}
      {adding ? <SchoolFormDialog onClose={() => setAdding(false)} onSave={createSchool} /> : null}
    </SchoolPage>
  );
}

function DirectorySkeleton() {
  return <Box aria-label="Đang tải danh sách trường" role="status" sx={{ display: "grid", gap: 2 }}><Skeleton height={54} variant="rounded" /><Skeleton height={40} variant="rounded" /><Skeleton height={480} variant="rounded" /></Box>;
}
