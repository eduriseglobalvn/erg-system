import { useForm, useStore } from "@tanstack/react-form";
import Box from "@mui/material/Box";
import { useState } from "react";

import { todayInput } from "@/domain/formatters/format-date";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useLeavePreview } from "../../api/timekeeping-request-query";
import type { RequestCommand, RequestView } from "../../api/timekeeping-types";
import { ChipChoice } from "./chip-choice";
import { LeaveFormFile } from "./leave-form-file";
import { AffectedPeriods, ApproverList, LeaveBalanceLine } from "./leave-preview-summary";
import { LEAVE_KIND_LABEL, PART_LABEL, requestErrorText } from "./request-model";
import { RequestField } from "./request-field";
import { RequestFormFrame } from "./request-form-frame";
import { hasErrors, validateLeave, type DayPart, type LeaveFormValues, type LeaveKindValue } from "./request-form-schema";
import { useRequestSubmit } from "./use-request-submit";
import { useRequestsNav } from "./use-requests-nav";

const KIND_OPTIONS = (Object.keys(LEAVE_KIND_LABEL) as LeaveKindValue[]).map((value) => ({ value, label: LEAVE_KIND_LABEL[value] }));
const PART_OPTIONS = (Object.keys(PART_LABEL) as DayPart[]).map((value) => ({ value, label: PART_LABEL[value] }));

const toCommand = (v: LeaveFormValues): RequestCommand => ({
  type: "LEAVE",
  leaveKind: v.kind,
  fromDate: v.from,
  toDate: v.to,
  part: v.part,
  note: v.reason.trim(),
});

const FORM_REQUIRED = "Tải lên đơn xin nghỉ phép đã điền (file Word) trước khi gửi";

/**
 * G08: leave request. Days and balance come from preview-leave (debounced 300 ms); the form is also used to edit (`initial`).
 * Sending needs the filled-in Word form; a draft may be saved without it.
 */
export function LeaveRequestForm({ date, initial }: { date?: string; initial?: RequestView }) {
  const nav = useRequestsNav();
  const submit = useRequestSubmit(initial);
  const today = todayInput();
  const form = useForm({
    defaultValues: {
      kind: initial?.leaveKind ?? "ANNUAL",
      from: initial?.fromDate ?? date ?? today,
      to: initial?.toDate ?? date ?? today,
      part: initial?.part ?? "FULL",
      reason: initial?.note ?? "",
    } as LeaveFormValues,
  });
  const values = useStore(form.store, (state) => state.values);
  const errors = validateLeave(values);
  const shown = submit.attempted ? errors : {};
  const [formFile, setFormFile] = useState<{ file: File | null; error: string | null }>({ file: null, error: null });
  // Editing a pending request makes a new draft, which has no form yet: only a draft keeps its stored one.
  const storedForm = initial?.status === "DRAFT" ? initial.formFileName : undefined;
  const [sendAttempted, setSendAttempted] = useState(false);
  const formMissing = !formFile.file && !storedForm;

  const settled = useDebouncedValue(values, 300);
  const previewable = settled.from && settled.to >= settled.from && (settled.part === "FULL" || settled.from === settled.to);
  const preview = useLeavePreview(previewable ? { from: settled.from, to: settled.to, kind: settled.kind, part: settled.part } : null);

  const send = (sendIt: boolean) => {
    if (sendIt) setSendAttempted(true);
    const blocked = hasErrors(errors) || (sendIt && formMissing);
    void submit.run(blocked ? null : toCommand(values), sendIt, { form: formFile.file });
  };
  const single = (part: DayPart, from: string) => {
    form.setFieldValue("part", part);
    if (part !== "FULL") form.setFieldValue("to", from);
  };

  return (
    <RequestFormFrame
      editingPending={initial?.status === "PENDING"}
      error={submit.error}
      onBack={() => nav.toPicker()}
      onSaveDraft={() => send(false)}
      onSubmit={() => send(true)}
      pending={submit.pending}
      submitLabel="Gửi đơn"
      title="Đơn xin nghỉ phép"
    >
      <Box sx={{ display: "grid", gap: 2 }}>
        <form.Field name="kind">
          {(field) => <ChipChoice checkmark label="Loại nghỉ" onChange={field.handleChange} options={KIND_OPTIONS} value={field.state.value} />}
        </form.Field>
        <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: "1fr 1fr" }}>
          <form.Field name="from">
            {(field) => (
              <RequestField
                error={shown.from}
                label="Từ ngày"
                onChange={(next) => {
                  field.handleChange(next);
                  if (values.part !== "FULL") form.setFieldValue("to", next);
                }}
                type="date"
                value={field.state.value}
              />
            )}
          </form.Field>
          <form.Field name="to">
            {(field) => <RequestField disabled={values.part !== "FULL"} error={shown.to} label="Đến ngày" onChange={field.handleChange} type="date" value={field.state.value} />}
          </form.Field>
        </Box>
        <form.Field name="part">
          {(field) => <ChipChoice hideLabel label="Thời gian nghỉ" onChange={(part) => single(part, values.from)} options={PART_OPTIONS} segmented value={field.state.value} />}
        </form.Field>
        <LeaveBalanceLine
          annual={values.kind === "ANNUAL"}
          error={preview.error ? requestErrorText(preview.error) : null}
          loading={preview.isFetching}
          preview={preview.data}
        />
        <AffectedPeriods periods={preview.data?.affectedPeriods} />
        <form.Field name="reason">
          {(field) => (
            <RequestField error={shown.reason} helper="Lý do chỉ người duyệt nhìn thấy" label="Lý do" multiline onChange={field.handleChange} value={field.state.value} />
          )}
        </form.Field>
        <LeaveFormFile
          error={formFile.error ?? (sendAttempted && formMissing ? FORM_REQUIRED : undefined)}
          file={formFile.file}
          onChange={(file, error) => setFormFile((current) => ({ file: file ?? current.file, error }))}
          storedName={storedForm}
        />
        <ApproverList approvers={preview.data?.approvers} />
      </Box>
    </RequestFormFrame>
  );
}
