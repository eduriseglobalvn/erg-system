import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import type { ButtonProps } from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { useSchoolManagementContext } from "@/features/lcms/school-management/components/school-management-context";
import { isWorkingSchool } from "@/features/lcms/school-management/types/school-management-types";
import { schoolTypeMeta } from "@/features/lcms/school-management/types/school-type-config";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** Secondary page action: icon and label, only the icon on a phone so the title and the main action share one line. */
export function SchoolPageAction({ children, ...props }: ButtonProps & { children: string; loading?: boolean }) {
  return (
    <ErgButton aria-label={children} sx={(theme) => ({ [theme.breakpoints.down("sm")]: { minWidth: 0, px: 1.25, "& .MuiButton-startIcon": { mx: 0 } } })} variant="outlined" {...props}>
      <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>{children}</Box>
    </ErgButton>
  );
}

/** Title and actions on one line; under it the school the page is about and one line of facts (`summary`). */
export function SchoolPageToolbar({ action, description, summary, title, unscoped }: {
  action?: ReactNode;
  description?: string;
  summary?: ReactNode;
  title: string;
  unscoped: boolean;
}) {
  const { schools, selectedSchool, selectSchool } = useSchoolManagementContext();
  const scoped = !unscoped && selectedSchool;
  const facts = summary ?? (scoped
    ? [schoolTypeMeta[selectedSchool.schoolType].shortLabel, selectedSchool.academicYear && `Năm học ${selectedSchool.academicYear}`, selectedSchool.address].filter(Boolean).join(" · ")
    : description);

  return (
    <Box component="header" sx={{ display: "grid", gap: 1.25, gridTemplateColumns: "minmax(0, 1fr)", mb: 2.5 }}>
      <Box sx={{ alignItems: "center", columnGap: 2, display: "flex", flexWrap: "wrap", justifyContent: "space-between", minHeight: t.size.controlMd, rowGap: 1.25 }}>
        <Typography component="h1" variant="h1">{title}</Typography>
        {action ? <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1 }}>{action}</Box> : null}
      </Box>
      {scoped || facts ? (
        <Box sx={{ alignItems: "center", columnGap: 2, display: "flex", flexWrap: "wrap", rowGap: 1 }}>
          {scoped ? (
            <Autocomplete
              autoHighlight
              disableClearable
              getOptionKey={(school) => school.id}
              getOptionLabel={(school) => school.name}
              isOptionEqualToValue={(a, b) => a.id === b.id}
              noOptionsText="Không có trường phù hợp"
              onChange={(_, school) => selectSchool(school.id)}
              options={schools.filter((school) => isWorkingSchool(school) || school.id === selectedSchool.id)}
              renderInput={(params) => <TextField {...params} slotProps={{ ...params.slotProps, htmlInput: { ...params.slotProps.htmlInput, "aria-label": "Trường" } }} />}
              size="small"
              sx={{ width: { xs: "100%", sm: 280 }, "& .MuiInputBase-input": { fontWeight: "fontWeightMedium" } }}
              value={selectedSchool}
            />
          ) : null}
          {facts ? <Typography color="text.secondary" component="div" noWrap={Boolean(scoped)} sx={{ minWidth: 0 }} variant="body2">{facts}</Typography> : null}
        </Box>
      ) : null}
    </Box>
  );
}
