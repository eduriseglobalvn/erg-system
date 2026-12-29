import AddRoundedIcon from "@mui/icons-material/AddRounded";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Skeleton from "@mui/material/Skeleton";
import { useTheme } from "@mui/material/styles";
import Tab from "@mui/material/Tab";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TableSortLabel from "@mui/material/TableSortLabel";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgSearchField } from "@/components/erg-mui/erg-form";
import { foldSearchText } from "@/domain/formatters/search-text";
import { useAdminShellModel } from "@/features/lcms/admin-shell-context";
import { SchoolDirectoryMobile } from "@/features/lcms/school-management/components/school-directory-mobile";
import { SchoolFormDialog } from "@/features/lcms/school-management/components/school-form-dialog";
import { SchoolBar, SchoolRowMenu, SchoolStatusText, schoolListTableSx } from "@/features/lcms/school-management/components/school-list-parts";
import { useSchoolManagementContext } from "@/features/lcms/school-management/components/school-management-context";
import { SchoolPageShell } from "@/features/lcms/school-management/components/school-page-shell";
import { matchesSchoolStatusFilter, SCHOOL_STATUS_FILTERS, schoolStatusMeta, type SchoolStatusFilter } from "@/features/lcms/school-management/components/school-status-filter";
import { isWorkingSchool, type PartnerSchool, type SchoolDraft } from "@/features/lcms/school-management/types/school-management-types";
import { schoolTypeMeta } from "@/features/lcms/school-management/types/school-type-config";
import { adminPath } from "@/platform/workspaces/workspace-paths";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

export default function SchoolDirectoryScreen() {
  const { error, isLoading, refetch, saveSchool, schools, selectSchool } = useSchoolManagementContext();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<SchoolStatusFilter>("working");
  const [sort, setSort] = useState<Sort>({ desc: false, key: "name" });
  const { canAccess } = useAdminShellModel();
  const [adding, setAdding] = useState(false);
  const isMobile = useMediaQuery(useTheme().breakpoints.down("md"), { noSsr: true });

  const filtered = useMemo(
    () =>
      schools.filter((school) =>
        matchesSchoolStatusFilter(school, statusFilter)
        && foldSearchText(`${school.name} ${school.id} ${school.district}`).includes(foldSearchText(search))
      ),
    [schools, search, statusFilter]
  );

  const workingSchools = schools.filter(isWorkingSchool);
  const totalStudents = workingSchools.reduce((acc, s) => acc + (s.studentCount ?? 0), 0);
  const unscheduled = workingSchools.reduce((sum, s) => sum + (s.scheduledClassCount === undefined ? 0 : Math.max(0, (s.classCount ?? 0) - s.scheduledClassCount)), 0);

  function openSchool(id: string, path = "/schools/detail") {
    selectSchool(id);
    void navigate({ href: `${adminPath(path)}?schoolId=${encodeURIComponent(id)}` });
  }

  async function createSchool(draft: SchoolDraft) {
    const id = await saveSchool(draft);
    if (id) void navigate({ href: `${adminPath("/schools/detail")}?schoolId=${encodeURIComponent(id)}` });
  }

  const formDialog = adding ? <SchoolFormDialog onClose={() => setAdding(false)} onSave={createSchool} /> : null;

  if (isMobile) {
    return (
      <>
        <SchoolDirectoryMobile
          error={error}
          isLoading={isLoading}
          onAdd={() => setAdding(true)}
          onOpen={openSchool}
          onRetry={() => void refetch()}
          onSearchChange={setSearch}
          onStatusFilterChange={setStatusFilter}
          schools={filtered}
          search={search}
          statusFilter={statusFilter}
          totalCount={schools.length}
        />
        {formDialog}
      </>
    );
  }

  const countFor = (filter: SchoolStatusFilter) => schools.filter((school) => matchesSchoolStatusFilter(school, filter)).length;
  const rows = sortSchools(filtered, sort);
  const sortBy = (key: SortKey) => setSort((current) => ({ key, desc: current.key === key ? !current.desc : key === "students" || key === "classes" }));

  return (
    <SchoolPageShell
      action={<ErgButton onClick={() => setAdding(true)} startIcon={<AddRoundedIcon />} variant="contained">Thêm trường</ErgButton>}
      summary={isLoading || !schools.length ? undefined : (
        <>
          {workingSchools.length} trường đang hợp tác, {formatNumber(totalStudents)} học sinh.
          {unscheduled ? <> Còn <Box component="b" sx={{ color: "text.primary", fontWeight: "fontWeightMedium" }}>{unscheduled} lớp</Box> chưa có lịch dạy.</> : null}
        </>
      )}
      title="Danh sách trường"
      section="/schools/list"
      unscoped
    >
      <Box sx={{ alignItems: "flex-end", borderBottom: `1px solid ${t.color.border}`, columnGap: 3, display: "flex", flexWrap: "wrap", justifyContent: "space-between" }}>
        <Tabs
          aria-label="Trạng thái"
          onChange={(_, next: SchoolStatusFilter) => setStatusFilter(next)}
          sx={{ mb: "-1px", "& .MuiTabs-list": { gap: 2.5 }, "& .MuiTab-root": { minHeight: 44, minWidth: 0, px: 0 } }}
          value={statusFilter}
        >
          {SCHOOL_STATUS_FILTERS.map(([value, label]) => (
            <Tab
              key={value}
              label={<span>{label}<Box component="span" sx={{ color: "text.secondary", fontWeight: "fontWeightRegular", ml: 0.75 }}>{countFor(value)}</Box></span>}
              value={value}
            />
          ))}
        </Tabs>
        <ErgSearchField
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Tìm tên trường, quận"
          slotProps={{ htmlInput: { "aria-label": "Tìm trường" } }}
          sx={{ mb: 0.75, width: 260 }}
          value={search}
        />
      </Box>

      {error ? (
        <Alert action={<Button color="inherit" onClick={() => void refetch()} size="small" variant="text">Thử lại</Button>} severity="error" sx={{ my: 2 }}>
          Không thể tải danh sách trường: {error instanceof Error ? error.message : "Lỗi không xác định"}
        </Alert>
      ) : null}

      <Table aria-label="Danh sách trường" sx={schoolListTableSx}>
        <TableHead>
          <TableRow>
            <SortCell label="Trường" name="name" onSort={sortBy} sort={sort} />
            <TableCell>Loại hình</TableCell>
            <SortCell align="right" label="Lớp" name="classes" onSort={sortBy} sort={sort} />
            <SortCell align="right" label="Học sinh" name="students" onSort={sortBy} sort={sort} />
            <SortCell label="Lớp có lịch dạy" name="schedule" onSort={sortBy} sort={sort} />
            <TableCell>Trạng thái</TableCell>
            <TableCell aria-label="Thao tác" sx={{ width: 44 }} />
          </TableRow>
        </TableHead>
        <TableBody>
          {isLoading ? Array.from({ length: 6 }, (_, index) => (
            <TableRow key={index}>{Array.from({ length: 7 }, (__, cell) => <TableCell key={cell}><Skeleton width={cell === 0 ? 200 : 56} /></TableCell>)}</TableRow>
          )) : rows.map((school) => {
            const status = schoolStatusMeta[school.status];
            const classCount = school.classCount ?? school.classes.length;
            return (
              <TableRow hover key={school.id} onClick={() => openSchool(school.id)} sx={{ cursor: "pointer" }}>
                <TableCell>
                  {/* The row takes the click anywhere; the name is the button for keyboards and screen readers. */}
                  <ButtonBase aria-label={`Mở ${school.name}`} sx={{ borderRadius: 1, fontWeight: "fontWeightMedium", textAlign: "left", typography: "subtitle2", "&:focus-visible": { boxShadow: t.shadow.focus } }}>{school.name}</ButtonBase>
                  {school.district ? <Typography color="text.secondary" component="div" variant="caption">{school.district}</Typography> : null}
                </TableCell>
                <TableCell sx={{ color: "text.secondary" }}>{schoolTypeMeta[school.schoolType].shortLabel}</TableCell>
                <TableCell align="right">{classCount}</TableCell>
                <TableCell align="right">{formatNumber(school.studentCount ?? 0)}</TableCell>
                <TableCell>
                  {school.scheduledClassCount === undefined ? <Box component="span" sx={{ color: "text.secondary" }}>–</Box> : (
                    <Box sx={{ alignItems: "center", display: "inline-flex", gap: 1.25 }}>
                      <SchoolBar max={classCount} value={school.scheduledClassCount} />
                      <span>{school.scheduledClassCount}<Box component="span" sx={{ color: "text.secondary" }}>/{classCount}</Box></span>
                    </Box>
                  )}
                </TableCell>
                <TableCell><SchoolStatusText tone={status.tone}>{status.label}</SchoolStatusText></TableCell>
                <TableCell align="right">
                  <SchoolRowMenu
                    actions={ROW_LINKS.filter((link) => canAccess(adminPath(link.path))).map((link) => ({ label: link.label, onClick: () => openSchool(school.id, link.path) }))}
                    label={`Mở mục khác của ${school.name}`}
                  />
                </TableCell>
              </TableRow>
            );
          })}
          {!isLoading && !error && !rows.length ? (
            <TableRow><TableCell colSpan={7} sx={{ color: "text.secondary" }}>{schools.length ? "Không có trường nào khớp bộ lọc." : "Chưa có trường nào. Bấm «Thêm trường» để tạo trường đầu tiên."}</TableCell></TableRow>
          ) : null}
        </TableBody>
      </Table>

      {formDialog}
    </SchoolPageShell>
  );
}

type SortKey = "classes" | "name" | "schedule" | "students";
type Sort = { desc: boolean; key: SortKey };

/** Share of a school's classes that have a timetable; a school without classes counts as nothing left to schedule. */
const scheduleShare = (school: PartnerSchool) => (school.classCount ? (school.scheduledClassCount ?? 0) / school.classCount : 1);

function sortSchools(schools: PartnerSchool[], { desc, key }: Sort) {
  const byName = (a: PartnerSchool, b: PartnerSchool) => a.name.localeCompare(b.name, "vi", { numeric: true });
  const compare = {
    classes: (a: PartnerSchool, b: PartnerSchool) => (a.classCount ?? 0) - (b.classCount ?? 0),
    name: byName,
    schedule: (a: PartnerSchool, b: PartnerSchool) => scheduleShare(a) - scheduleShare(b),
    students: (a: PartnerSchool, b: PartnerSchool) => (a.studentCount ?? 0) - (b.studentCount ?? 0),
  }[key];
  return [...schools].sort((a, b) => (desc ? compare(b, a) : compare(a, b)) || byName(a, b));
}

const formatNumber = (value: number) => value.toLocaleString("vi-VN");

// The other screens about one school, opened straight from its row.
const ROW_LINKS = [
  { label: "Người học", path: "/schools/students" },
  { label: "Giáo viên phụ trách", path: "/schools/class-teachers" },
  { label: "Giám sát đào tạo", path: "/schools/reports" },
  { label: "Bảng điểm lớp", path: "/schools/scores" },
];

function SortCell({ align, label, name, onSort, sort }: { align?: "right"; label: string; name: SortKey; onSort: (key: SortKey) => void; sort: Sort }) {
  const active = sort.key === name;
  const direction = active && sort.desc ? "desc" : "asc";
  return (
    <TableCell align={align} sortDirection={active ? direction : false}>
      <TableSortLabel active={active} direction={direction} onClick={() => onSort(name)}>{label}</TableSortLabel>
    </TableCell>
  );
}
