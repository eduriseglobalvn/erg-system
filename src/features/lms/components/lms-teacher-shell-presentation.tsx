import Box from "@mui/material/Box";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import DomainRoundedIcon from "@mui/icons-material/DomainRounded";
import GroupsRoundedIcon from "@mui/icons-material/GroupsRounded";

import { classroomSchools } from "@/features/lms/classroom/api/classroom-defaults";
import {
  scopeMenuItemSx,
  scopeMenuProps,
  scopeSelectSx,
} from "@/features/lms/components/lms-teacher-shell-scope-styles";
import type { ClassroomSnapshot } from "@/domain/school/classroom-types";

export function LmsHeaderSchoolControl({
  schoolId,
  schools,
  onSchoolChange,
}: {
  schoolId: string;
  schools: typeof classroomSchools;
  onSchoolChange: (event: { target: { value: string } }) => void;
}) {
  return (
        <Select
          value={schoolId}
          onChange={onSchoolChange}
          size="small"
          displayEmpty
          disabled={schools.length === 0}
          MenuProps={scopeMenuProps}
          sx={scopeSelectSx({ minWidth: 176, variant: "title" })}
          renderValue={(value) => {
            const school = schools.find((item) => item.id === value);
            return (
              <Stack direction="row" spacing={0.85} sx={{ alignItems: "center", minWidth: 0 }}>
                <SchoolLogo school={school} />
                <Typography noWrap variant="subtitle2">
                  {school?.name ?? (schools.length ? "Trường" : "Chưa có trường")}
                </Typography>
              </Stack>
            );
          }}
        >
          {schools.map((school) => (
            <MenuItem key={school.id} value={school.id} sx={scopeMenuItemSx}>
              <SchoolLogo school={school} />
              <Typography noWrap sx={{ flex: 1, minWidth: 0 }} variant="subtitle2">
                {school.name}
              </Typography>
            </MenuItem>
          ))}
        </Select>
  );
}

export function LmsHeaderClassControl({
  classes,
  selectedClassId,
  onClassChange,
}: {
  classes: ClassroomSnapshot[];
  selectedClassId: string;
  onClassChange: (event: { target: { value: string } }) => void;
}) {
  return (
    <Select
      value={selectedClassId}
      onChange={onClassChange}
      size="small"
      displayEmpty
      MenuProps={scopeMenuProps}
      sx={scopeSelectSx({ minWidth: 118, maxWidth: 184, variant: "title" })}
      renderValue={(value) => {
        const classroom = classes.find((item) => item.id === value);
        return (
          <Stack direction="row" spacing={0.85} sx={{ alignItems: "center", minWidth: 0 }}>
            <GroupsRoundedIcon color="action" fontSize="small" />
            <Typography noWrap variant="subtitle2">
              {classroom ? `Lớp ${classroom.className}` : "Lớp"}
            </Typography>
          </Stack>
        );
      }}
    >
      {classes.map((classroom) => (
        <MenuItem key={classroom.id} value={classroom.id} sx={scopeMenuItemSx}>
          <GroupsRoundedIcon color="action" fontSize="small" />
          <Typography noWrap sx={{ flex: 1, minWidth: 0 }} variant="subtitle2">
            {classroom.className}
          </Typography>
        </MenuItem>
      ))}
    </Select>
  );
}

function SchoolLogo({ school }: { school?: (typeof classroomSchools)[number] | { logoURL?: string; name?: string } }) {
  const logoUrl = school?.logoURL;

  if (logoUrl) {
    return (
      <Box
        component="img"
        alt={school?.name ?? "School"}
        src={logoUrl}
        sx={{
          borderRadius: "8px",
          flexShrink: 0,
          height: 24,
          objectFit: "cover",
          width: 24,
        }}
      />
    );
  }

  return <DomainRoundedIcon color="action" fontSize="small" />;
}
