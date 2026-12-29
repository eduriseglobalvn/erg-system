import { useForm, useStore } from "@tanstack/react-form";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useEffect, useRef, useState } from "react";

import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { todayInput } from "@/domain/formatters/format-date";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";
import { useExplanationContext, useTimingExplanation } from "../../api/timekeeping-request-query";
import { useTimekeepingDay } from "../../api/timekeeping-query";
import type { RequestView } from "../../api/timekeeping-types";
import { CardRow, IconTile, PunchCard } from "../punch/punch-card";
import { hhmm, longDate } from "../punch/punch-format";
import { ApproverChoice } from "./approver-choice";
import { ChipChoice } from "./chip-choice";
import { ApproverList } from "./leave-preview-summary";
import { REASON_LABEL, explainsTiming, timingText } from "./request-model";
import { RequestField } from "./request-field";
import { RequestFormFrame } from "./request-form-frame";
import { hasErrors, validateExplanation, type ExplanationFormValues, type ExplanationReason } from "./request-form-schema";
import { useRequestSubmit } from "./use-request-submit";
import { useRequestsNav } from "./use-requests-nav";

const REASON_OPTIONS = (Object.keys(REASON_LABEL) as ExplanationReason[]).map((value) => ({ value, label: REASON_LABEL[value] }));
const MISSING_CHIP = { IN: "Thiếu giờ vào", OUT: "Thiếu giờ ra" } as const;

/** Green tile with the punch time, red "Không có" when that punch is missing. */
function PunchTile({ label, time }: { label: string; time: string }) {
  const tint = ergEnterpriseTokens.statusTint[time ? "success" : "error"];
  return (
    <Box sx={{ bgcolor: tint.bg, borderRadius: `${ergEnterpriseTokens.radius.control}px`, color: tint.color, px: 1.5, py: 1.25 }}>
      <Typography component="div" variant="caption">{label}</Typography>
      <Typography component="div" sx={{ fontVariantNumeric: "tabular-nums" }} variant="subtitle2">{time || "Không có"}</Typography>
    </Box>
  );
}

/**
 * G09: explanation of a missing punch, or of a late arrival / early leave (then only a reason in words is asked).
 * `date` comes from `?date=` (link from G04/G05). The proposed OUT starts at the server's suggestion; the proposed IN only at a tap the phone recorded, never at the shift start.
 */
export function ExplanationForm({ date, initial }: { date?: string; initial?: RequestView }) {
  const nav = useRequestsNav();
  const submit = useRequestSubmit(initial);
  const form = useForm({
    defaultValues: {
      date: initial?.workDate ?? date ?? todayInput(),
      reason: initial?.explanationReason ?? "FORGOT",
      proposedIn: hhmm(initial?.proposedIn),
      proposedOut: hhmm(initial?.proposedOut),
      note: initial?.note ?? "",
    } as ExplanationFormValues,
  });
  const values = useStore(form.store, (state) => state.values);
  const context = useExplanationContext(values.date || undefined);
  const ctx = context.data;
  const day = useTimekeepingDay(values.date || undefined).data;
  const edited = useRef(Boolean(initial?.proposedOut));

  // Fill the suggested OUT until the teacher chooses a time herself.
  const suggestedOut = hhmm(ctx?.suggestedOut);
  useEffect(() => {
    if (suggestedOut && !edited.current) form.setFieldValue("proposedOut", suggestedOut);
  }, [form, suggestedOut]);

  const attemptedIn = hhmm(ctx?.attemptedIn);
  const editedIn = useRef(Boolean(initial?.proposedIn));
  useEffect(() => {
    if (attemptedIn && !editedIn.current) form.setFieldValue("proposedIn", attemptedIn);
  }, [attemptedIn, form]);

  const editingPending = initial?.status === "PENDING";
  const missingIn = day ? day.missing === "IN" : Boolean(initial?.proposedIn);
  const timing = day?.status ? day.status === "LATE_EARLY" : Boolean(initial && explainsTiming(initial));
  const explained = useTimingExplanation(values.date || undefined);
  const minutes = editingPending ? { late: day?.lateMinutes ?? 0, early: day?.earlyMinutes ?? 0 } : explained.openMinutes(day);
  const approvers = ctx?.approvers ?? [];
  const [picked, setPicked] = useState(() => initial?.steps?.find((s) => s.status === "WAITING")?.approverId);
  const approver = (approvers.find((a) => a.userId === picked) ?? approvers[0])?.userId;
  const errors = validateExplanation(values, timing ? "TIMING" : missingIn ? "IN" : "OUT");
  const shown = submit.attempted ? errors : {};
  const remaining = timing ? undefined : ctx?.remaining; // a late day uses up none of the month's explanations
  const send = () =>
    void submit.run(
      hasErrors(errors)
        ? null
        : {
            type: "EXPLANATION",
            workDate: values.date,
            ...(timing ? {} : { explanationReason: values.reason, ...(missingIn ? { proposedIn: values.proposedIn } : { proposedOut: values.proposedOut }) }),
            note: values.note.trim() || undefined,
          },
      true,
      { approver },
    );

  return (
    <RequestFormFrame
      editingPending={editingPending}
      error={submit.error}
      onBack={() => nav.toList()}
      onSubmit={send}
      pending={submit.pending}
      submitDisabled={Boolean(values.date) && context.isPending}
      submitLabel="Gửi giải trình"
      title="Giải trình chấm công"
      badge={remaining === undefined ? null : (
        <ErgStatusChip aria-label={`Còn ${remaining} lượt giải trình`} dot={false} label={`Còn ${remaining} lượt`} sx={{ mr: 1 }} tone={remaining === 0 ? "error" : "neutral"} />
      )}
    >
      <Box sx={{ display: "grid", gap: 2 }}>
        {values.date ? (
          <PunchCard sx={{ display: "grid", gap: 1.5 }}>
            <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1, justifyContent: "space-between" }}>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="subtitle2">{longDate(values.date)}</Typography>
                {day?.shift ? <Typography color="text.secondary" variant="caption">{`${day.shift.name ?? "Ca"} ${hhmm(day.shift.start)} – ${hhmm(day.shift.end)}`}</Typography> : null}
              </Box>
              {day?.missing ? <ErgStatusChip label={MISSING_CHIP[day.missing]} tone="error" /> : null}
              {timing && timingText(minutes) ? <ErgStatusChip label={timingText(minutes)} tone="warning" /> : null}
            </Box>
            {day ? (
              <Box sx={{ display: "grid", gap: 1, gridTemplateColumns: "1fr 1fr" }}>
                <PunchTile label="Vào ca" time={hhmm(day.in?.punch?.serverTime)} />
                <PunchTile label="Ra ca" time={hhmm(day.out?.punch?.serverTime)} />
              </Box>
            ) : null}
          </PunchCard>
        ) : null}
        <form.Field name="date">
          {(field) => <RequestField error={shown.date} label="Ngày giải trình" onChange={field.handleChange} type="date" value={field.state.value} />}
        </form.Field>
        {timing ? null : (
          <form.Field name="reason">
            {(field) => <ChipChoice checkmark label="Lý do thiếu" onChange={field.handleChange} options={REASON_OPTIONS} value={field.state.value} />}
          </form.Field>
        )}
        {timing ? null : missingIn ? (
          <form.Field name="proposedIn">
            {(field) => (
              <RequestField
                error={shown.proposedIn}
                helper={attemptedIn ? `Máy ghi nhận bạn bấm «Chấm vào» lúc ${attemptedIn} nhưng chưa tới được máy chủ` : "Nhập giờ bạn thật sự có mặt; người duyệt sẽ xem lại"}
                label="Giờ vào đề nghị"
                onChange={(next) => {
                  editedIn.current = true;
                  field.handleChange(next);
                }}
                type="time"
                value={field.state.value}
              />
            )}
          </form.Field>
        ) : <form.Field name="proposedOut">
          {(field) => (
            <Box>
              <RequestField
                error={shown.proposedOut}
                helper="Gợi ý lấy giờ muộn hơn giữa giờ ra ca và giờ kết thúc tiết cuối trong lịch dạy"
                label="Giờ ra đề nghị"
                onChange={(next) => {
                  edited.current = true;
                  field.handleChange(next);
                }}
                type="time"
                value={field.state.value}
              />
              {suggestedOut && field.state.value === suggestedOut ? <ErgStatusChip dot={false} label="Gợi ý" sx={{ mt: 0.75 }} tone="info" /> : null}
            </Box>
          )}
        </form.Field>}
        <Box sx={{ display: "grid", gap: 0.75 }}>
          <Typography color="text.secondary" component="h2" variant="subtitle2">Minh chứng</Typography>
          <PunchCard component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
            {ctx?.evidence?.length ? (
              ctx.evidence.map((item, index) => (
                <CardRow component="li" icon={<IconTile small tone="success"><MenuBookIcon /></IconTile>} key={`${item.ref}-${index}`} trailing={<CheckCircleIcon aria-hidden color="success" />}>
                  <Typography variant="subtitle2">{item.label}</Typography>
                  <Typography color="text.secondary" variant="caption">Tự đính kèm</Typography>
                </CardRow>
              ))
            ) : (
              <CardRow component="li">
                <Typography color="text.secondary" variant="body2">Lịch dạy ngày đó (tự đính kèm)</Typography>
              </CardRow>
            )}
          </PunchCard>
        </Box>
        <form.Field name="note">
          {(field) => <RequestField error={shown.note} helper={timing ? "Được duyệt thì không bị trừ số phút này" : undefined} label={timing ? "Lý do" : "Ghi chú"} multiline onChange={field.handleChange} value={field.state.value} />}
        </form.Field>
        {approver ? <ApproverChoice approvers={approvers} onChange={setPicked} value={approver} /> : <ApproverList />}
      </Box>
    </RequestFormFrame>
  );
}
