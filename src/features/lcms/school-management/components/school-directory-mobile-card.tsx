import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { SchoolStatusText } from "@/features/lcms/school-management/components/school-list-parts";
import { schoolStatusMeta } from "@/features/lcms/school-management/components/school-status-filter";
import type { PartnerSchool } from "@/features/lcms/school-management/types/school-management-types";
import { schoolTypeMeta } from "@/features/lcms/school-management/types/school-type-config";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** Phone row: name and status, then type · district and the counts. Tapping opens the school. */
export function SchoolDirectoryMobileCard({ onOpen, school }: { onOpen: (id: string) => void; school: PartnerSchool }) {
  const status = schoolStatusMeta[school.status] ?? schoolStatusMeta.paused;
  const meta = [schoolTypeMeta[school.schoolType]?.shortLabel, school.district].filter(Boolean).join(" · ");
  return (
    <Box component="li" sx={{ borderTop: `1px solid ${t.color.divider}` }}>
      <ButtonBase
        aria-label={`Mở ${school.name}`}
        onClick={() => onOpen(school.id)}
        sx={{ display: "grid", gap: 0.5, gridTemplateColumns: "minmax(0, 1fr)", justifyContent: "stretch", py: 1.5, textAlign: "left", width: "100%", "&:focus-visible": { boxShadow: t.shadow.focus } }}
      >
        <Box sx={{ alignItems: "baseline", display: "flex", gap: 1.5, justifyContent: "space-between", minWidth: 0 }}>
          <Typography noWrap sx={{ fontWeight: "fontWeightMedium" }} variant="body2">{school.name}</Typography>
          <Box component="span" sx={{ flexShrink: 0, typography: "caption" }}><SchoolStatusText tone={status.tone}>{status.label}</SchoolStatusText></Box>
        </Box>
        <Box sx={{ color: "text.secondary", display: "flex", fontVariantNumeric: "tabular-nums", gap: 1.5, justifyContent: "space-between", typography: "caption" }}>
          <Box component="span" sx={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{meta}</Box>
          <Box component="span" sx={{ flexShrink: 0 }}>{school.classCount ?? school.classes.length} lớp · {school.studentCount ?? 0} HS</Box>
        </Box>
      </ButtonBase>
    </Box>
  );
}
