import ButtonBase from "@mui/material/ButtonBase";
import Box from "@mui/material/Box";
import Tooltip from "@mui/material/Tooltip";

import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import type { ClassLogPeriod } from "../api/class-log-api";
import { classLogText } from "../domain/class-log-copy";

const SHOWN = 3;

/** Absent and late students of a period: all of them up to three, else the first three and a popup, so the row never grows. */
export function AbsenceCell({ absentees, lateStudents }: Pick<ClassLogPeriod, "absentees" | "lateStudents">) {
  const groups = [
    { title: "Phép", mark: "P", names: absentees.filter((a) => a.excused).map((a) => a.shortName) },
    { title: "Không phép", mark: "K", names: absentees.filter((a) => !a.excused).map((a) => a.shortName) },
    { title: "Đi trễ", mark: "trễ", names: lateStudents.map((s) => s.shortName) },
  ].filter((g) => g.names.length);
  const all = groups.flatMap((g) => g.names.map((name) => `${name} (${g.mark})`));
  if (all.length <= SHOWN) return <>{all.join(", ") || classLogText.noAbsent}</>;
  return (
    <Tooltip
      describeChild
      enterTouchDelay={0}
      leaveTouchDelay={10_000}
      placement="bottom-start"
      slotProps={{ tooltip: { sx: { ...t.type.small, bgcolor: "background.paper", border: `1px solid ${t.color.border}`, borderRadius: `${t.radius.card}px`, boxShadow: t.shadow.float, color: "text.primary", maxWidth: 320, "& strong": { fontWeight: t.type.label.fontWeight }, px: 1.75, py: 1.5 } } }}
      title={
        <>
          <Box component="strong">{`Vắng ${absentees.length} · Đi trễ ${lateStudents.length}`}</Box>
          {groups.map((g) => <Box key={g.title} sx={{ mt: 0.5 }}><strong>{`${g.title} (${g.names.length}): `}</strong>{g.names.join(", ")}</Box>)}
        </>
      }
    >
      <ButtonBase sx={{ display: "inline", font: "inherit", textAlign: "left" }}>
        {`${all.slice(0, SHOWN).join(", ")} `}
        <Box component="span" sx={{ color: t.color.primary, whiteSpace: "nowrap" }}>{`… +${all.length - SHOWN} em`}</Box>
      </ButtonBase>
    </Tooltip>
  );
}
