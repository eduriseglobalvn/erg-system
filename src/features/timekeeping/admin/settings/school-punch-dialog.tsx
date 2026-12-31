import { useForm, useStore } from "@tanstack/react-form";
import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import dayjs from "dayjs";
import "dayjs/locale/vi";
import { useState } from "react";
import { toast } from "sonner";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgSkeleton } from "@/components/erg-mui/erg-feedback";
import { ErgSelect } from "@/components/erg-mui/erg-form";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { todayInput } from "@/domain/formatters/format-date";
import { matchesStudentName } from "@/domain/school/student-name-order";
import { useSaveSchoolAssignment, useSchoolCandidates, useSchoolPeriodOptions } from "../../api/school-punch-query";
import type { SchoolAssignment, SchoolSlot } from "../../api/timekeeping-types";
import { requestErrorText } from "../../components/requests/request-model";
import type { SchoolOption } from "../school-filter";
import { fromPicker, toPicker } from "../days-off/add-holiday-form";
import { MISSING_SLOT, slotText, validateAssignment, type AssignmentForm } from "./school-punch-model";

type Props = { assignment?: SchoolAssignment; schoolId: string; schools: readonly SchoolOption[]; onClose: () => void; /** Closes this and opens the school's sites tab. */ onAddSite: (schoolId: string) => void };

function Problem({ text }: { text: string }) {
  return text ? <Typography color="error" role="alert" variant="caption">{text}</Typography> : null;
}

function Retry({ onClick }: { onClick: () => unknown }) {
  return <ErgButton onClick={() => void onClick()} sx={{ justifySelf: "start" }} variant="text">Tải lại</ErgButton>;
}

/** School first, then one of its own teachers, then their weekly lessons. An edit keeps who and where. */
export function SchoolPunchDialog({ assignment, onAddSite, onClose, schoolId, schools }: Props) {
  const today = todayInput();
  const started = Boolean(assignment && assignment.from <= today);
  const form = useForm({
    defaultValues: {
      userId: assignment?.userId ?? "",
      schoolId: assignment?.schoolId ?? schoolId,
      slotIds: assignment?.slots.map((slot) => slot.slotId) ?? [],
      from: assignment?.from ?? today,
      to: assignment?.to ?? "",
    } satisfies AssignmentForm,
  });
  const values = useStore(form.store, (state) => state.values);
  const [attempted, setAttempted] = useState(false);
  // Kept so a chosen lesson can still be named after the new dates leave it out.
  const [picked, setPicked] = useState<readonly SchoolSlot[]>([]);
  const candidates = useSchoolCandidates(assignment ? "" : values.schoolId);
  const options = useSchoolPeriodOptions(values.userId, values.schoolId, values.from);
  const save = useSaveSchoolAssignment();

  const offered = options.data?.slots ?? [];
  // Saved lessons not offered any more may stay: the server takes the ids a started assignment already holds
  // (two periods published as one block since), and a lesson that left the timetable.
  const lost = (assignment?.slots ?? []).filter((slot) => (started || slot.missing) && !offered.some((o) => o.slotId === slot.slotId));
  const slots = [...offered, ...lost];
  // Never send a lesson that is not on screen (the dates moved the list).
  const slotIds = options.data ? values.slotIds.filter((id) => slots.some((slot) => slot.slotId === id)) : values.slotIds;
  const noSite = options.data?.hasSite === false;
  const dropped = [...(assignment?.slots ?? []), ...picked]
    .filter((slot, i, all) => values.slotIds.includes(slot.slotId) && !slotIds.includes(slot.slotId) && all.findIndex((s) => s.slotId === slot.slotId) === i);
  // A started assignment keeps today as it is: new lessons begin tomorrow (the server splits it).
  const lessonsChange = started && [...slotIds].sort().join() !== (assignment?.slots ?? []).map((slot) => slot.slotId).sort().join();
  const problems = validateAssignment({ ...values, slotIds }, { today, started, lessonsChange });
  const person = assignment
    ? { userId: assignment.userId, userName: assignment.userName }
    : candidates.data?.find((c) => c.userId === values.userId) ?? null;

  const personError = candidates.isError ? requestErrorText(candidates.error) : attempted ? problems.userId : "";
  const dateError = attempted ? problems.dates : "";
  const fromIsWrong = !values.from || (!started && values.from < today);
  const dateField = (wrong: boolean) => ({ size: "small" as const, /* `false` would switch off the picker's own red state */ error: (wrong && Boolean(dateError)) || undefined, helperText: wrong ? dateError : "" });

  const submit = () => {
    setAttempted(true);
    if (noSite || Object.values(problems).some(Boolean)) return;
    save.mutate(
      { id: assignment?.id, body: { ...values, slotIds } },
      { onSuccess: () => { toast.success("Đã lưu lượt gán"); onClose(); } },
    );
  };
  const toggle = (slot: SchoolSlot) => {
    const id = slot.slotId;
    setPicked((list) => [...list, slot]);
    form.setFieldValue("slotIds", values.slotIds.includes(id) ? values.slotIds.filter((v) => v !== id) : [...values.slotIds, id]);
  };
  // The lessons belong to the person: another person starts from none.
  const pickUser = (id: string) => {
    form.setFieldValue("userId", id);
    form.setFieldValue("slotIds", []);
    // Lesson ids are not unique across people: never name the previous person's lesson.
    setPicked([]);
  };
  const pickSchool = (next: string) => {
    form.setFieldValue("schoolId", next);
    pickUser("");
  };

  return (
    <ErgDialog
      actions={
        <>
          <ErgButton onClick={onClose} variant="text">Huỷ</ErgButton>
          <ErgButton disabled={noSite} loading={save.isPending} onClick={submit} variant="contained">Lưu lượt gán</ErgButton>
        </>
      }
      onClose={onClose}
      open
      title={assignment ? "Sửa lượt chấm tại trường" : "Gán chấm tại trường"}
    >
      <LocalizationProvider adapterLocale="vi" dateAdapter={AdapterDayjs}>
        <Box sx={{ display: "grid", gap: 2, pt: 1 }}>
          <Typography color="text.secondary" variant="body2">Người này vẫn chấm công ngày như thường, và chấm thêm một lần vào/ra tại trường.</Typography>
          <ErgSelect disabled={Boolean(assignment)} label="Trường" onChange={(event) => pickSchool(event.target.value)} options={schools.map((s) => ({ label: s.name, value: s.id }))} size="small" value={values.schoolId} />
          <Box>
            <Autocomplete
              disabled={Boolean(assignment)}
              filterOptions={(list, state) => list.filter((c) => matchesStudentName(c.userName, state.inputValue))}
              getOptionKey={(c) => c.userId}
              getOptionLabel={(c) => c.userName}
              isOptionEqualToValue={(a, b) => a.userId === b.userId}
              loading={candidates.isFetching}
              loadingText="Đang tải…"
              noOptionsText="Không tìm thấy giáo viên đang dạy ở trường này."
              onChange={(_, next) => pickUser(next?.userId ?? "")}
              options={candidates.data ?? []}
              renderInput={(params) => <TextField {...params} error={Boolean(personError)} helperText={personError} label="Chọn người" size="small" />}
              value={person}
            />
            {candidates.isError ? <Retry onClick={candidates.refetch} /> : null}
          </Box>
          <Box aria-labelledby="school-punch-slots" role="group">
            <Typography id="school-punch-slots" variant="subtitle2">Tiết hằng tuần</Typography>
            {!values.userId ? (
              <Typography color="text.secondary" variant="body2">Chọn người để xem các tiết.</Typography>
            ) : options.isError ? (
              <Box sx={{ display: "grid" }}>
                <Problem text={requestErrorText(options.error)} />
                <Retry onClick={options.refetch} />
              </Box>
            ) : !options.data ? (
              <ErgSkeleton height={72} />
            ) : noSite ? (
              <Box sx={{ display: "grid" }}>
                <Problem text="Trường này chưa có địa điểm chấm công." />
                <ErgButton onClick={() => onAddSite(values.schoolId)} sx={{ justifySelf: "start" }} variant="text">Thêm địa điểm</ErgButton>
              </Box>
            ) : slots.length === 0 ? (
              <Typography color="text.secondary" variant="body2">Người này chưa có tiết dạy đã công bố ở trường này từ ngày đã chọn.</Typography>
            ) : (
              <Box sx={{ display: "grid" }}>
                {slots.map((slot) => (
                  <FormControlLabel
                    control={<Checkbox checked={values.slotIds.includes(slot.slotId)} onChange={() => toggle(slot)} />}
                    key={slot.slotId}
                    label={slot.missing && lost.includes(slot) ? `${slotText(slot)} (${MISSING_SLOT})` : slotText(slot)}
                  />
                ))}
              </Box>
            )}
            {attempted && values.userId ? <Problem text={problems.slotIds} /> : null}
            {dropped.length ? <Typography color="warning.main" component="p" role="status" variant="caption">{`Không có trong lịch từ ngày đã chọn nên sẽ không được lưu: ${dropped.map(slotText).join("; ")}`}</Typography> : null}
            {lessonsChange ? <Typography color="text.secondary" role="status" variant="caption">Đổi tiết áp dụng từ ngày mai. Hôm nay vẫn theo các tiết cũ.</Typography> : null}
          </Box>
          <Box>
            <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" } }}>
              <DatePicker disabled={started} format="DD/MM/YYYY" label="Từ ngày" minDate={started ? undefined : dayjs(today)} onChange={(value) => form.setFieldValue("from", fromPicker(value))} slotProps={{ textField: dateField(fromIsWrong) }} value={toPicker(values.from)} />
              <DatePicker format="DD/MM/YYYY" label="Đến ngày" minDate={toPicker(values.from) ?? undefined} onChange={(value) => form.setFieldValue("to", fromPicker(value))} slotProps={{ textField: dateField(!fromIsWrong) }} value={toPicker(values.to)} />
            </Box>
          </Box>
          {save.isError ? <Typography color="error" role="alert" variant="body2">{requestErrorText(save.error)}</Typography> : null}
        </Box>
      </LocalizationProvider>
    </ErgDialog>
  );
}
