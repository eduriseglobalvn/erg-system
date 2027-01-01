import { useState } from "react";
import Box from "@mui/material/Box";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgEmptyState, ErgErrorState, ErgSkeleton } from "@/components/erg-mui/erg-feedback";
import { todayInput } from "@/domain/formatters/format-date";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useMyAccess } from "@/platform/auth/access/my-access";
import { AUTH_BYPASS_ENABLED } from "@/platform/auth/config/auth-bypass";
import { getAuthScope } from "@/platform/auth/api/auth-storage";
import { evaluatePermission } from "@/platform/auth/permissions/permission-evaluator";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";
import { ALL_SCHOOLS_LABEL } from "@/features/timekeeping/admin/school-filter";
import { useTimekeepingSchools } from "../../api/timekeeping-admin-query";
import { monthLabel } from "../../components/my-timesheet/timesheet-summary";
import { useTeachingMonthSheet, useTeachingPeriods, useTeachingTeachers } from "../api/teaching-hours-query";
import { monthRange, teachingTabPatch, yearMonths, yearRange } from "../domain/teaching-model";
import { TeachingExportDialog } from "./export-dialog";
import { MonthCloseButton, MonthStatusStrip } from "./month-close-card";
import { MonthSheet } from "./month-sheet";
import { TeachingPrintStyles } from "./teaching-print-styles";
import { PeriodSelects, RoleSwitch, TeachingToolbar } from "./teaching-toolbar";
import { TotalSheet } from "./total-sheet";
import { usePrintPeriods } from "./use-print-periods";
import { useTeachingSearch } from "./use-teaching-search";

/** Closing a month is `timekeeping.manage` (HR); the page itself is `timekeeping.approve`. */
function canCloseMonth(): boolean {
  if (AUTH_BYPASS_ENABLED) return true;
  const session = getAuthScope("lcms").session;
  return evaluatePermission({ permission: "timekeeping.manage", grantedPermissions: session?.permissions ?? [], deniedPermissions: session?.deniedPermissions ?? [] });
}

const noPrint = { "@media print": { display: "none" } } as const;
const bar = { borderColor: "divider", fontWeight: "fontWeightMedium", px: 2 } as const;

/** «Công tiết dạy»: one page, one card, two tabs on top («Chi tiết tiết dạy» = every period, «Thống kê & xác nhận tháng» = the month sheet teachers confirm). `?sheet=total|yyyy-MM`; both tabs share one «Năm · Tháng» picker (`?month=`). */
export function TeachingHoursPage() {
  const { search, update } = useTeachingSearch();
  const today = todayInput();
  const schools = useTimekeepingSchools();
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const debouncedQ = useDebouncedValue(q.trim(), 300);
  const isTotal = search.sheet === "total";
  // The month tab follows the year of its own month, whatever `?year=` says.
  const year = isTotal ? search.year : Number(search.sheet.slice(0, 4));
  const months = yearMonths(year, today);
  const range = search.month ? monthRange(search.month) : yearRange(search.year);
  const filters = { role: search.role, ...range, schoolId: search.schoolId, teacherId: search.teacherId, teacherType: search.teacherType, q: debouncedQ || undefined };
  const periods = useTeachingPeriods({ ...filters, page }, isTotal);
  const printing = usePrintPeriods(filters, periods.data, JSON.stringify([filters, q, search.sheet]));
  const month = useTeachingMonthSheet(isTotal ? "" : search.sheet, search.role, !isTotal);
  const mayListTeachers = useMyAccess().mayRead("users.read");
  const roster = useTeachingTeachers(isTotal && mayListTeachers);
  const people = (roster.data ?? []).map((u) => ({ label: u.fullName.trim() || u.email, value: u.id, type: u.teacherType })).sort((a, b) => a.label.localeCompare(b.label, "vi"));
  const teachers = people.filter((x) => !search.teacherType || x.type === search.teacherType);
  // A chosen teacher outside the list (a shared link) is still shown, by name when known.
  const chosen = people.find((x) => x.value === search.teacherId);
  if (search.teacherId && !teachers.some((x) => x.value === search.teacherId)) teachers.push(chosen ?? { label: roster.isLoading ? "Đang tải…" : "Giáo viên đã chọn", value: search.teacherId, type: "REGULAR" });
  const active = isTotal ? periods : month;
  const years = [Number(today.slice(0, 4)) - 1, Number(today.slice(0, 4))].filter((y) => y >= 2025);

  const [exporting, setExporting] = useState(false);
  const change = (patch: Parameters<typeof update>[0]) => { setPage(0); update(patch); };
  const changeTeacherType = (teacherType: string) => change({ teacherType, teacherId: !teacherType || chosen?.type === teacherType ? search.teacherId : undefined });
  const description = isTotal
    ? "Mỗi dòng là 1 tiết đã dạy, tự lấy từ lịch dạy. Cột «Nội dung giảng dạy» lấy từ sổ đầu bài: bài tra KCT theo tiết thực tế GV ghi."
    : `Thống kê số tiết ${monthLabel(search.sheet).toLowerCase()}: số tiết mỗi tuần cộng từ tab «Chi tiết tiết dạy». Giáo viên xem và bấm xác nhận thay cho ký giấy.`;
  // Switching tabs keeps the month: the detail tab filters by it, the month tab opens it (latest month when the detail tab shows the whole year).
  const openTab = (tab: string) => change(teachingTabPatch(tab, search.sheet, search.month, months));
  const openMonth = (sheet: string | undefined) => change({ sheet, month: sheet, year: sheet ? Number(sheet.slice(0, 4)) : search.year });
  const monthFilters = (
    <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1, ...noPrint }}>
      <RoleSwitch onChange={(role) => change({ role })} value={search.role} />
      <PeriodSelects month={search.sheet} months={months} onMonth={openMonth} onYear={(next) => openMonth(yearMonths(next, today).at(-1))} year={year} years={years} />
    </Box>
  );
  const count = periods.data ? `${periods.data.rows?.length ?? 0} / ${(periods.data.total ?? 0).toLocaleString("vi-VN")} tiết` : "";

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.75, px: { xs: 2, md: 1 }, py: 1 }}>
      <TeachingPrintStyles />
      <Box sx={{ alignItems: "flex-start", display: "flex", flexWrap: "wrap", gap: 1.5 }}>
        <Box sx={{ display: "flex", flex: 1, flexDirection: "column", gap: 0.5, minWidth: 240 }}>
          <Box component="nav" aria-label="Breadcrumb" sx={{ ...t.type.note, color: "text.secondary", ...noPrint }}>Chấm công / Công tiết dạy</Box>
          <Box component="h1" sx={{ color: "text.primary", m: 0, typography: "h1" }}>Công tiết dạy</Box>
          <Box component="span" sx={{ ...t.type.small, color: "text.secondary" }}>{description}</Box>
        </Box>
        <Box sx={{ display: "flex", gap: 1.5, ...noPrint }}>
          <ErgButton disabled={isTotal && periods.isPlaceholderData} loading={isTotal && printing.loading} onClick={() => (isTotal ? void printing.print() : window.print())} sx={bar} variant="outlined">{isTotal ? "In" : "In bảng ký"}</ErgButton>
          {isTotal ? (
            <ErgButton onClick={() => setExporting(true)} sx={{ px: "18px" }} variant="contained">Xuất Excel (chi tiết + từng tháng)</ErgButton>
          ) : (
            month.data ? <MonthCloseButton canClose={canCloseMonth()} data={month.data} month={search.sheet} /> : null
          )}
        </Box>
      </Box>
      <Box component="section" sx={{ bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: `${t.radius.card}px`, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <Tabs aria-label="Bảng công tiết dạy" onChange={(_, tab: string) => openTab(tab)} sx={{ borderBottom: 1, borderColor: "divider", px: 1, ...noPrint }} value={isTotal ? "total" : "month"}>
          <Tab label="Chi tiết tiết dạy" value="total" />
          <Tab label="Thống kê & xác nhận tháng" value="month" />
        </Tabs>
        {isTotal ? (
          <TeachingToolbar
            count={count}
            months={months}
            onChange={change}
            onQuery={(value) => { setQ(value); setPage(0); }}
            onTeacherType={changeTeacherType}
            q={q}
            schools={(schools.data ?? []).map((s) => ({ label: s.name, value: s.id }))}
            search={search}
            teachers={teachers}
            years={years}
          />
        ) : month.data ? (
          <MonthStatusStrip data={month.data} leading={monthFilters} month={search.sheet} />
        ) : (
          <Box sx={{ alignItems: "center", borderBottom: 1, borderColor: "divider", display: "flex", flexWrap: "wrap", gap: 1, px: 2, py: 1.5, ...noPrint }}>{monthFilters}</Box>
        )}
        {active.isError ? (
          <Box sx={{ p: 2 }}><ErgErrorState action={<ErgButton onClick={() => void active.refetch()} variant="outlined">Thử lại</ErgButton>} description="Không tải được dữ liệu." title="Có lỗi xảy ra" /></Box>
        ) : isTotal && periods.data ? (
          (periods.data.rows ?? []).length === 0 ? <ErgEmptyState description="Thử đổi bộ lọc hoặc từ khoá." title="Không có tiết nào" /> : <TotalSheet data={printing.data ?? periods.data} onPage={setPage} role={search.role} teacherType={search.teacherType ?? chosen?.type} />
        ) : !isTotal && month.data ? (
          <MonthSheet data={month.data} month={search.sheet} onOpenTeacher={(teacherId) => change({ sheet: "total", teacherId, teacherType: undefined, month: search.sheet, year: Number(search.sheet.slice(0, 4)) })} role={search.role} />
        ) : (
          <Box sx={{ p: 2 }}><ErgSkeleton height={360} /></Box>
        )}
      </Box>
      {exporting ? (
        <TeachingExportDialog
          initialTeacherId={search.teacherId}
          initialType={search.teacherType}
          onClose={() => setExporting(false)}
          people={people}
          rosterFailed={roster.isError || !mayListTeachers}
          schoolId={search.schoolId || undefined}
          schoolName={search.schoolId ? schools.data?.find((s) => s.id === search.schoolId)?.name ?? "trường đang lọc" : ALL_SCHOOLS_LABEL}
          year={search.year}
        />
      ) : null}
    </Box>
  );
}
