import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";
import { useSchoolManagementContext } from "@/features/lcms/school-management/components/school-management-context";
import { isWorkingSchool } from "@/features/lcms/school-management/types/school-management-types";
import { schoolTypeMeta } from "@/features/lcms/school-management/types/school-type-config";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** Title and actions on one line; under it the school the page is about and one line of facts. */
export function SchoolPageToolbar({ action, description, title }: {
  action?: ReactNode;
  description?: string;
  title: string;
}) {
  const { schools, selectedSchool, selectSchool } = useSchoolManagementContext();
  const facts = selectedSchool
    ? [schoolTypeMeta[selectedSchool.schoolType].shortLabel, selectedSchool.academicYear && `Năm học ${selectedSchool.academicYear}`, selectedSchool.address].filter(Boolean).join(" · ")
    : description;

  return (
    <Box component="header" sx={{ display: "grid", gap: 1.25, gridTemplateColumns: "minmax(0, 1fr)", mb: 2.5 }}>
      <Box sx={{ alignItems: "center", columnGap: 2, display: "flex", flexWrap: "wrap", justifyContent: "space-between", minHeight: t.size.controlMd, rowGap: 1.25 }}>
        <Typography component="h1" variant="h1">{title}</Typography>
        {action ? <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1 }}>{action}</Box> : null}
      </Box>
      {selectedSchool || facts ? (
        <Box sx={{ alignItems: "center", columnGap: 2, display: "flex", flexWrap: "wrap", rowGap: 1 }}>
          {selectedSchool ? (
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
          {facts ? <Typography color="text.secondary" component="div" noWrap={Boolean(selectedSchool)} sx={{ minWidth: 0 }} variant="body2">{facts}</Typography> : null}
        </Box>
      ) : null}
    </Box>
  );
}
