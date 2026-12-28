import { useState } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgTextField } from "@/components/erg-mui/erg-form";
import { useCurriculumRows } from "@/features/class-log/attendance/attendance-query";
import { MobileBottomSheet } from "@/features/lms/mobile/components/mobile-bottom-sheet";
import { teacherPath } from "@/platform/workspaces/workspace-paths";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import { updateLessonLogEntry } from "../api/class-log-api";
import { unanswered } from "../api/queued-confirms";
import { classLogQueryKeys } from "../api/class-log-query-keys";
import { absenteesText, classLogText, lessonLogErrorText } from "../domain/class-log-copy";
import { keepEntryDraft } from "../hooks/lesson-log-drafts";
import { assignLessons, lessonsLabel, pickedLessons, whenText, type PeriodGroup } from "./lesson-report-mobile-model";

const FALLBACK_EXTRA = 10;

type Props = { group: PeriodGroup | null; onClose: () => void };

/** «Đổi»: pick the lesson(s) really taught from the framework (2.8-4); the title follows from the framework after saving. */
export function LessonReportPeriodSheet({ group, onClose }: Props) {
  return (
    <MobileBottomSheet onOpenChange={(open) => { if (!open) onClose(); }} open={Boolean(group)} title={group ? `Sổ đầu bài ${group.className}` : "Sổ đầu bài"}>
      {group ? <SheetBody group={group} key={group.key} onClose={onClose} /> : null}
    </MobileBottomSheet>
  );
}

function SheetBody({ group, onClose }: { group: PeriodGroup; onClose: () => void }) {
  const queryClient = useQueryClient();
  const first = group.periods[0]!;
  const count = group.periods.length;
  const [picked, setPicked] = useState(() => pickedLessons(group));
  // a slot always keeps at least one lesson, so the last one cannot be unticked
  const toggle = (lesson: number) => setPicked((now) => {
    const next = now.includes(lesson) ? now.filter((p) => p !== lesson) : [...now, lesson].sort((a, b) => a - b);
    return next.length ? next : now;
  });
  const [comment, setComment] = useState(first.comment ?? "");
  const curriculum = useCurriculumRows(first.classId, first.subjectName, first.subjectId);
  const rows = curriculum.data ?? [];
  const last = rows.length ? Math.max(...rows.map((r) => r.period)) : Math.max(first.ppctPeriod, first.actualPeriod) + FALLBACK_EXTRA;
  const options = rows.length ? rows.map((r) => ({ period: r.period, title: r.title })) : Array.from({ length: last }, (_, i) => ({ period: i + 1, title: "" }));
  const absent = group.periods.flatMap((p) => p.absentees);

  const save = useMutation({
    networkMode: "always",
    /** True when the network failed and the edits were kept on the device; the shell sends them later. */
    mutationFn: async () => {
      const lessons = assignLessons(picked, count);
      for (const [i, p] of group.periods.entries()) {
        try {
          await updateLessonLogEntry({ eventId: p.eventId, date: p.date, periodNo: p.periodNo, ...lessons[i]!, comment, expectedVersion: p.version });
        } catch (error) {
          if (!unanswered(error)) throw error;
          group.periods.slice(i).forEach((left, n) => keepEntryDraft(left, { ...lessons[i + n]!, comment }));
          return true;
        }
      }
      return false;
    },
    onSuccess: (kept) => { if (kept) toast.warning("Mất kết nối. Đã giữ trên máy, có mạng sẽ tự gửi."); void queryClient.invalidateQueries({ queryKey: classLogQueryKeys.all }); onClose(); },
    onError: (error) => { toast.error(lessonLogErrorText(error)); void queryClient.invalidateQueries({ queryKey: classLogQueryKeys.all }); },
  });

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, minHeight: 0 }}>
      <Box sx={{ alignItems: "center", display: "flex", gap: 1.25 }}>
        <Box sx={{ alignItems: "center", bgcolor: t.color.primarySofter, borderRadius: `${t.radius.control}px`, color: t.statusTint.info.color, display: "flex", fontWeight: t.type.label.fontWeight, height: 40, justifyContent: "center", width: 52 }}>{group.className}</Box>
        <Box sx={{ display: "flex", flexDirection: "column" }}>
          <Typography sx={{ fontWeight: t.type.label.fontWeight }}>{whenText(group)}</Typography>
          <Typography sx={{ color: t.color.textMuted, fontSize: t.type.label.fontSize }}>{rows.length ? `Đã dạy ${first.actualPeriod - 1} / ${last} tiết` : `PPCT tiết ${first.ppctPeriod}${count > 1 ? `–${first.ppctPeriod + count - 1}` : ""}`}</Typography>
        </Box>
      </Box>
      <Box role="listbox" aria-label="Khung chương trình" aria-multiselectable sx={{ border: `1px solid ${t.color.border}`, borderRadius: `${t.radius.card}px`, maxHeight: 280, overflowY: "auto" }}>
        <Typography sx={{ bgcolor: t.color.surfaceMuted, borderBottom: `1px solid ${t.color.border}`, color: t.color.textSecondary, fontSize: t.type.label.fontSize, fontWeight: t.type.label.fontWeight, px: 1.75, py: "10px" }}>{`Khung chương trình · ${first.subjectName} · chọn một hoặc nhiều bài`}</Typography>
        {options.map((o, i) => {
          const selected = picked.includes(o.period);
          const done = !selected && o.period < first.actualPeriod;
          return (
            <ButtonBase
              aria-selected={selected}
              key={o.period}
              onClick={() => toggle(o.period)}
              role="option"
              sx={{ alignItems: "center", bgcolor: selected ? t.color.primarySofter : "transparent", borderTop: i ? `1px solid ${t.color.divider}` : 0, display: "flex", fontSize: t.type.small.fontSize, gap: 1.5, justifyContent: "flex-start", minHeight: 44, px: 1.75, textAlign: "left", width: "100%" }}
            >
              <Box component="span" sx={{ color: selected ? t.color.primary : done ? t.color.textMuted : "text.primary", fontWeight: t.type.label.fontWeight, flex: "none", width: 28 }}>{o.period}</Box>
              <Box component="span" sx={{ color: selected ? t.statusTint.info.color : done ? t.color.textMuted : "text.primary", flex: 1, fontWeight: selected ? t.type.label.fontWeight : undefined }}>{o.title || classLogText.noLesson}</Box>
              <Box component="span" aria-hidden sx={{ alignItems: "center", bgcolor: selected ? t.color.primary : undefined, border: selected ? 0 : `1.5px solid ${t.color.border}`, borderRadius: `${t.radius.xs}px`, boxSizing: "border-box", color: t.color.surface, display: "inline-flex", flex: "none", fontWeight: "fontWeightBold", height: 22, justifyContent: "center", width: 22 }}>{selected ? "✓" : ""}</Box>
            </ButtonBase>
          );
        })}
      </Box>
      <Box sx={{ alignItems: "center", display: "flex", fontSize: t.type.small.fontSize, minHeight: 44 }}>
        <Box sx={{ flex: 1 }}>{`Vắng ${absent.length} · ${absenteesText(absent)}`}</Box>
        <Box component="a" href={teacherPath("/attendance")} sx={{ color: t.color.primary, fontWeight: t.type.label.fontWeight, py: 1.25, textDecoration: "none" }}>Điểm danh</Box>
      </Box>
      <ErgTextField aria-label="Ghi chú" onChange={(e) => setComment(e.target.value)} placeholder="Ghi chú (không bắt buộc)" value={comment} />
      <ErgButton loading={save.isPending} onClick={() => save.mutate()} sx={{ minHeight: 52 }} variant="contained">{`Lưu · ${lessonsLabel(picked)}`}</ErgButton>
    </Box>
  );
}
