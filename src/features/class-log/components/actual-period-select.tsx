import { useMemo } from "react";

import { ErgSelect } from "@/components/erg-mui/erg-form";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import { selectSx } from "./class-log-toolbar";

type Props = { disabled?: boolean; lessons: readonly number[]; ppct: number; curriculumPeriodCount?: number | null; label: string; lagging: boolean; onChange: (lessons: number[]) => void };

// Without a KCT (curriculumPeriodCount null) there is no real limit, so the list runs to PPCT + 10.
const EXTRA_PERIODS = 10;

/** One or several KCT periods taught in the period; the list never empties (a period always has a lesson). */
export function ActualPeriodSelect({ disabled, lessons, ppct, curriculumPeriodCount, label, lagging, onChange }: Props) {
  const last = Math.max(...lessons);
  const options = useMemo(
    () => Array.from({ length: Math.max(last, curriculumPeriodCount ?? ppct + EXTRA_PERIODS) }, (_, i) => ({ value: i + 1, label: String(i + 1) })),
    [last, ppct, curriculumPeriodCount],
  );
  return (
    <ErgSelect
      disabled={disabled}
      onChange={(event) => {
        const picked = (event.target.value as unknown as number[]).map(Number);
        if (picked.length) onChange(picked);
      }}
      options={options}
      size="small"
      slotProps={{ htmlInput: { "aria-label": label }, select: { multiple: true, renderValue: (value) => [...(value as number[])].sort((a, b) => a - b).join(", ") } }}
      sx={{ ...selectSx, "& .MuiOutlinedInput-root": { ...selectSx["& .MuiOutlinedInput-root"], borderRadius: `${t.radius.sm}px`, height: 30, fontWeight: t.type.label.fontWeight }, "& .MuiOutlinedInput-root fieldset": lagging ? { borderColor: t.classLog.late.edge } : {}, width: "100%" }}
      value={lessons}
    />
  );
}
