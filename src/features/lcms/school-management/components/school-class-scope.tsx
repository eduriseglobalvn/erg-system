import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import { useEffect, useRef } from "react";
import type { PartnerSchool, SchoolClass } from "@/features/lcms/school-management/types/school-management-types";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** "" means no narrowing on that level. */
export type ClassScope = { className: string; grade: string };
export const WHOLE_SCHOOL: ClassScope = { className: "", grade: "" };

const UNGRADED = "__ungraded__";
// Up to this many classes fit on one line of a laptop, so the score board skips the grade step.
const ONE_LINE_CLASSES = 14;

/** Size of the class roll: suspended students and those who left are not counted. */
function Count({ children }: { children: number }) {
  return <Box component="span" sx={{ color: "text.secondary", fontVariantNumeric: "tabular-nums", fontWeight: "fontWeightRegular", ml: 0.75 }}>{children}</Box>;
}

/**
 * Whole school, then grade, then class, on two lines over the full-width list. The class line shows the classes of the
 * chosen grade. `classOnly` (class score board) drops the wider levels: a grade then opens its first class.
 */
export function SchoolClassScope({ classOnly = false, onChange, school, value }: {
  classOnly?: boolean;
  onChange: (scope: ClassScope) => void;
  school: PartnerSchool;
  value: ClassScope;
}) {
  const withGrade = school.classes.filter((item) => item.grade);
  const flat = classOnly && school.classes.length <= ONE_LINE_CLASSES;
  const grades = flat ? [] : [...new Set([...(classOnly ? [] : school.grades), ...withGrade.map((item) => item.grade)])].sort((a, b) => a.localeCompare(b, "vi", { numeric: true }));
  const ungraded = flat ? school.classes : school.classes.filter((item) => !item.grade);
  const selectedClass = school.classes.find((item) => item.name === value.className && item.grade === value.grade);
  const tab = (flat ? "" : value.grade) || (selectedClass && grades.length ? UNGRADED : "");
  // A school without grades has one short list of classes, shown at once.
  const classes = tab === UNGRADED || !grades.length ? ungraded : withGrade.filter((item) => item.grade === tab);
  // A class opened from a link can sit beyond the edge of the phone's sideways-scrolling row.
  const selectedRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { selectedRef.current?.scrollIntoView?.({ block: "nearest", inline: "nearest" }); }, [selectedClass?.id]);
  const countOf = (items: SchoolClass[]) => items.reduce((sum, item) => sum + item.studentCount, 0);

  // On click, not on change: pressing the open grade again drops the chosen class.
  function pickTab(next: string) {
    if (next === "") onChange(WHOLE_SCHOOL);
    else if (next === UNGRADED) onChange({ className: ungraded[0]?.name ?? "", grade: "" });
    else onChange({ className: classOnly ? withGrade.find((item) => item.grade === next)?.name ?? "" : "", grade: next });
  }

  return (
    <Box sx={{ mb: 2 }}>
      {grades.length || !classOnly ? (
        <Tabs
          aria-label="Khối"
          scrollButtons={false}
          sx={{ borderBottom: `1px solid ${t.color.border}`, "& .MuiTabs-list": { gap: 2.5 }, "& .MuiTab-root": { minHeight: t.size.controlMd, minWidth: 0, px: 0 } }}
          value={tab}
          variant="scrollable"
        >
          {classOnly ? null : <Tab label="Toàn trường" onClick={() => pickTab("")} value="" />}
          {grades.map((grade) => <Tab key={grade} label={<span>Khối {grade}<Count>{countOf(withGrade.filter((item) => item.grade === grade))}</Count></span>} onClick={() => pickTab(grade)} value={grade} />)}
          {ungraded.length && grades.length ? <Tab label={<span>Chưa gán khối<Count>{countOf(ungraded)}</Count></span>} onClick={() => pickTab(UNGRADED)} value={UNGRADED} /> : null}
        </Tabs>
      ) : null}
      {classes.length && (tab || !grades.length) ? (
        <Box aria-label="Lớp" role="group" sx={{ display: "flex", flexWrap: { sm: "wrap" }, gap: 0.75, mt: 1.25, overflowX: "auto" }}>
          {classes.map((item) => {
            const on = item.id === selectedClass?.id;
            return (
              <ButtonBase
                aria-pressed={on}
                key={item.id}
                ref={on ? selectedRef : undefined}
                // Pressing the chosen class again widens the list back to its grade.
                onClick={() => onChange(on && !classOnly ? { className: "", grade: item.grade } : { className: item.name, grade: item.grade })}
                sx={{
                  bgcolor: on ? t.color.primarySofter : t.color.surfaceMuted,
                  borderRadius: `${t.radius.sm}px`,
                  color: on ? "primary.main" : "text.primary",
                  flexShrink: 0,
                  fontWeight: on ? "fontWeightMedium" : "fontWeightRegular",
                  minHeight: { xs: 44, sm: 32 },
                  px: 1.25,
                  typography: "body2",
                  "&:hover": { bgcolor: t.color.primarySofter },
                  "&:focus-visible": { boxShadow: t.shadow.focus },
                }}
              >
                {item.name}<Count>{item.studentCount}</Count>
              </ButtonBase>
            );
          })}
        </Box>
      ) : null}
    </Box>
  );
}
