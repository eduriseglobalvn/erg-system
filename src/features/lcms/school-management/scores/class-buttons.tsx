import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import { useEffect, useRef, useState } from "react";

import { Segments } from "@/features/lcms/school-management/components/school-ui";
import type { SchoolClass } from "@/features/lcms/school-management/types/school-management-types";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** Up to this many classes fit on one line of a laptop; a bigger school picks the grade first. */
const ONE_LINE = 14;
const byName = (a: string, b: string) => a.localeCompare(b, "vi", { numeric: true });

export function ClassButtons({ classes, onChange, value }: { classes: ReadonlyArray<SchoolClass>; onChange: (classId: string) => void; value?: string }) {
  const selected = classes.find((item) => item.id === value);
  const grades = classes.length > ONE_LINE ? [...new Set(classes.map((item) => item.grade))].sort(byName) : [];
  const [openGrade, setOpenGrade] = useState<string | null>(null);
  const grade = openGrade ?? selected?.grade ?? "";
  const shown = [...classes].filter((item) => grades.length < 2 || item.grade === grade).sort((a, b) => byName(a.name, b.name));
  // A class opened from a link can sit beyond the edge of the phone's sideways-scrolling row.
  const selectedRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { selectedRef.current?.scrollIntoView?.({ block: "nearest", inline: "nearest" }); }, [value]);

  return (
    <Box sx={{ display: "grid", gap: 1.25, gridTemplateColumns: "minmax(0, 1fr)" }}>
      {grades.length > 1 ? <Box><Segments label="Khối" onChange={setOpenGrade} options={grades.map((item) => [item, item ? `Khối ${item}` : "Chưa gán khối"] as const)} value={grade} /></Box> : null}
      <Box aria-label="Lớp" role="group" sx={{ display: "flex", gap: 0.75, overflowX: "auto", p: 0.25 }}>
        {shown.map((item) => {
          const on = item.id === value;
          return (
            <ButtonBase
              aria-label={`Lớp ${item.name}, ${item.studentCount} học sinh`}
              aria-pressed={on}
              key={item.id}
              onClick={() => { setOpenGrade(null); onChange(item.id); }}
              ref={on ? selectedRef : undefined}
              sx={{
                bgcolor: on ? "primary.main" : "background.paper",
                border: 1,
                borderColor: on ? "primary.main" : t.color.border,
                borderRadius: `${t.radius.control}px`,
                color: on ? "primary.contrastText" : "text.primary",
                flex: "1 0 74px",
                flexDirection: "column",
                maxWidth: 160,
                minHeight: 52,
                px: 1,
                "&:hover": { borderColor: "primary.main" },
                "&:focus-visible": { boxShadow: t.shadow.focus },
              }}
            >
              <Box component="span" sx={{ typography: "subtitle2" }}>{item.name}</Box>
              <Box component="span" sx={{ color: on ? "inherit" : "text.secondary", ...t.type.note }}>{item.studentCount} em</Box>
            </ButtonBase>
          );
        })}
      </Box>
    </Box>
  );
}
