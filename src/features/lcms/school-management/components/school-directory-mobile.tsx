import AddRoundedIcon from "@mui/icons-material/AddRounded";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgEmptyState, ErgErrorState } from "@/components/erg-mui/erg-feedback";
import { ErgSearchField } from "@/components/erg-mui/erg-form";
import { SchoolDirectoryMobileCard } from "@/features/lcms/school-management/components/school-directory-mobile-card";
import { SchoolSectionTabs } from "@/features/lcms/school-management/components/school-section-tabs";
import { type SchoolStatusFilter, SchoolStatusFilterField } from "@/features/lcms/school-management/components/school-status-filter";
import type { PartnerSchool } from "@/features/lcms/school-management/types/school-management-types";
import { ContentPendingSkeleton } from "@/routes/route-feedback";

type Props = {
  error: unknown;
  isLoading: boolean;
  onAdd: () => void;
  onOpen: (id: string) => void;
  onRetry: () => void;
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (value: SchoolStatusFilter) => void;
  /** Already filtered by the search box and the status filter. */
  schools: PartnerSchool[];
  search: string;
  statusFilter: SchoolStatusFilter;
  totalCount: number;
};

/** Phone "Trường học" (canvas N6) on SchoolDirectoryScreen's state: section chips, search, count + "Thêm trường", school cards. */
export function SchoolDirectoryMobile({ error, isLoading, onAdd, onOpen, onRetry, onSearchChange, onStatusFilterChange, schools, search, statusFilter, totalCount }: Props) {
  const sorted = [...schools].sort((a, b) => a.name.localeCompare(b.name, "vi", { numeric: true }));

  const failed = Boolean(error) && !totalCount;
  let body;
  if (isLoading) {
    body = <ContentPendingSkeleton />;
  } else if (failed) {
    body = (
      <ErgErrorState
        action={<ErgButton onClick={onRetry} variant="outlined">Thử lại</ErgButton>}
        description="Vui lòng kiểm tra kết nối, phiên đăng nhập hoặc quyền truy cập rồi thử lại."
        title="Không tải được danh sách trường"
      />
    );
  } else if (!sorted.length) {
    body = totalCount
      ? <ErgEmptyState description="Thử từ khóa hoặc trạng thái khác." title="Không có trường phù hợp" />
      : <ErgEmptyState description="Bấm “Thêm trường” để tạo trường liên kết đầu tiên." title="Chưa có trường nào" />;
  } else {
    body = (
      <Box aria-label="Danh sách trường" component="ul" sx={{ display: "flex", flexDirection: "column", listStyle: "none", m: 0, p: 0 }}>
        {sorted.map((school) => <SchoolDirectoryMobileCard key={school.id} onOpen={onOpen} school={school} />)}
      </Box>
    );
  }

  return (
    <Box sx={{ bgcolor: "background.paper", color: "text.primary", minHeight: "100%", minWidth: 0, overflowX: "hidden" }}>
      <Box sx={{ pb: 1, pt: 2, px: 2 }}>
        <Typography component="h1" noWrap variant="h1">Trường học</Typography>
      </Box>
      <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, pb: 2, px: 2 }}>
        <SchoolSectionTabs value="/schools/list" />
        <ErgSearchField
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Tìm trường, mã trường"
          slotProps={{ htmlInput: { "aria-label": "Tìm trường" } }}
          value={search}
        />
        <SchoolStatusFilterField onChange={onStatusFilterChange} value={statusFilter} />
        <Box sx={{ alignItems: "center", display: "flex", gap: 1, justifyContent: "space-between" }}>
          <Typography color="text.secondary" variant="caption">{isLoading || failed ? "" : `${sorted.length} trường · sắp theo tên`}</Typography>
          <ErgButton onClick={onAdd} size="small" startIcon={<AddRoundedIcon />} variant="contained">Thêm trường</ErgButton>
        </Box>
        {body}
      </Box>
    </Box>
  );
}
