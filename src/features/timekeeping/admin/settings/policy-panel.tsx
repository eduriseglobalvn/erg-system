import { useState, type WheelEvent } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { toast } from "sonner";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgTextField } from "@/components/erg-mui/erg-form";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";
import { useCompanySettings, useSaveCompanySettings } from "../../api/timekeeping-config-query";
import { timekeepingErrorCode, type CompanyPolicy, type CompanySettings } from "../../api/timekeeping-types";
import { requestErrorText } from "../../components/requests/request-model";
import { policySummaryLines } from "./policy-summary";
import { formToCompanyCommand, OPENS_BEFORE, policyToForm, POLICY_NUMBERS, REMINDERS, schoolExample, SCHOOL_NUMBERS, shiftTimes, validatePolicy, type PolicyForm } from "./policy-model";
import { SaveBar, UnsavedGuard } from "./unsaved-changes";

/** A wheel over a focused number input would change its value while the page is being scrolled. */
const blurOnWheel = (event: WheelEvent<HTMLInputElement>) => event.currentTarget.blur();

function Heading({ children }: { children: string }) {
  return <Typography component="h3" sx={{ gridColumn: "1 / -1" }} variant="subtitle2">{children}</Typography>;
}

/** The company policy: punch window, late tolerance, explanations, annual leave, lock day. */
export function PolicyPanel({ settings }: { settings: CompanySettings }) {
  const server = settings.policy ?? {};
  const shifts = (settings.shifts ?? []).filter((shift) => shift.active);
  const { refetch } = useCompanySettings();
  const save = useSaveCompanySettings();
  const [base, setBase] = useState<CompanyPolicy>(server);
  const [draft, setDraft] = useState<PolicyForm>(() => policyToForm(server));
  const dirty = JSON.stringify(draft) !== JSON.stringify(policyToForm(base));
  const adopt = (policy: CompanyPolicy) => { setBase(policy); setDraft(policyToForm(policy)); };
  // Follow the server only while nothing is typed: a draft keeps the version it came from, so a 409 can catch a newer one.
  if (!dirty && server.updatedAt !== base.updatedAt) adopt(server);

  const savedForm = policyToForm(base);
  const errors = validatePolicy(draft, shifts, savedForm);
  const invalid = Object.keys(errors).length > 0;
  const stale = timekeepingErrorCode(save.error) === "STALE_SETTINGS";
  const set = (patch: Partial<PolicyForm>) => setDraft((value) => ({ ...value, ...patch }));
  const submit = () =>
    save.mutate(formToCompanyCommand(draft, base.updatedAt, savedForm), {
      onSuccess: (saved) => { adopt(saved.policy ?? {}); toast.success("Đã lưu chính sách"); },
    });
  // A failed refetch still carries the old data: keep what was typed and the message.
  const reload = () => void refetch().then((result) => { if (!result.isError && result.data?.policy) { adopt(result.data.policy); save.reset(); } });
  const numbers = (fields: typeof POLICY_NUMBERS) =>
    fields.map(({ key, label, max, min, unit }) => (
      <ErgTextField
        disabled={save.isPending}
        error={Boolean(errors[key])}
        helperText={errors[key] ?? (unit ? `Đơn vị: ${unit}` : `${min}–${max}`)}
        key={key}
        label={label}
        onChange={(event) => set({ [key]: event.target.value === "" ? Number.NaN : Number(event.target.value) })}
        slotProps={{ htmlInput: { inputMode: "numeric", max, min, onWheel: blurOnWheel } }}
        type="number"
        value={Number.isNaN(draft[key]) ? "" : draft[key]}
      />
    ));

  return (
    <Box sx={{ display: "grid", gap: 2 }}>
      <SaveBar dirty={dirty} invalid={invalid} onCancel={() => { setDraft(policyToForm(base)); save.reset(); }} onSave={submit} pending={save.isPending} />
      {save.isError ? (
        <Alert action={stale ? <ErgButton color="inherit" onClick={reload} variant="text">Tải lại</ErgButton> : undefined} severity="error">
          {requestErrorText(save.error)}
          {stale ? <Box>Tải lại sẽ bỏ các số bạn vừa nhập.</Box> : null}
        </Alert>
      ) : null}
      <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { xs: "1fr", md: "3fr 2fr" } }}>
        <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, alignContent: "start" }}>
          <Heading>Giờ chấm công</Heading>
          {numbers([OPENS_BEFORE])}
          <ErgTextField
            disabled={save.isPending}
            error={Boolean(errors.outClosesAt)}
            helperText={errors.outClosesAt ?? "Giờ:phút, muộn nhất 24:00"}
            label="Đóng chấm ra lúc"
            onChange={(event) => set({ outClosesAt: event.target.value })}
            placeholder="24:00"
            value={draft.outClosesAt}
          />
          {numbers(REMINDERS)}
          {"schoolInOpensBeforeMin" in draft ? (
            <>
              <Heading>Chấm tại trường</Heading>
              {numbers(SCHOOL_NUMBERS)}
              {SCHOOL_NUMBERS.some(({ key }) => errors[key]) ? null : <Typography color="text.secondary" sx={{ gridColumn: "1 / -1" }} variant="body2">{schoolExample(draft)}</Typography>}
            </>
          ) : null}
          <Heading>Đi muộn, giải trình, phép, chốt công</Heading>
          {numbers(POLICY_NUMBERS)}
        </Box>
        <Box sx={{ alignContent: "start", display: "grid", gap: 2 }}>
          <Box sx={{ border: 1, borderColor: "divider", borderRadius: `${ergEnterpriseTokens.radius.card}px`, p: 2 }}>
            <Typography component="h3" variant="subtitle2">Giờ theo từng ca</Typography>
            {shifts.length === 0 ? <Typography color="text.secondary" variant="body2">Chưa có ca nào đang áp dụng.</Typography> : shifts.map((shift) => {
              const times = shiftTimes(shift, draft);
              return (
                <Box key={shift.id} sx={{ mt: 1 }}>
                  <Typography variant="subtitle2">{shift.name}</Typography>
                  <Typography color="text.secondary" variant="body2">{`Mở chấm vào ${times.inOpens} · đóng chấm ra ${times.outCloses}`}</Typography>
                  <Typography color="text.secondary" variant="body2">{`nhắc vào ${times.inRemind} · nhắc ra ${times.outRemind}`}</Typography>
                </Box>
              );
            })}
          </Box>
          <Box sx={{ border: 1, borderColor: "divider", borderRadius: `${ergEnterpriseTokens.radius.card}px`, p: 2 }}>
            <Typography component="h3" variant="subtitle2">Tóm tắt chính sách đang áp dụng</Typography>
            <Box component="ul" sx={{ m: 0, mt: 1, pl: 2.5 }}>
              {policySummaryLines(server).map((line) => <Typography component="li" key={line} variant="body2">{line}</Typography>)}
            </Box>
          </Box>
        </Box>
      </Box>
      <UnsavedGuard dirty={dirty} keepsSameRoute />
    </Box>
  );
}
