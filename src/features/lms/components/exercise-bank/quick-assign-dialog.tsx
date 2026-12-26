import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import SendIcon from "@mui/icons-material/Send";
import InputAdornment from "@mui/material/InputAdornment";
import { toast } from "sonner";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgSelect, ErgTextField } from "@/components/erg-mui/erg-form";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { useCreateLmsAssignmentMutation } from "@/features/lms/api/lms-assignment-command-query";
import { createAssignFormNonce, createAssignmentIdempotencyKey } from "@/features/lms/components/assign-homework-recipient";
import { type AssignmentKind, DURATION_HINT, packageAssignmentKind } from "@/features/lms/components/assignment-kind";
import { AssignmentKindField } from "@/features/lms/components/assignment-kind-field";
import { loadLmsDashboardBootstrap } from "@/features/lms/infrastructure/lms-dashboard-api";
import { hasApiBase } from "@/lib/api-client";
import { getDefaultTenantId } from "@/lib/graphql-client";
import { queryKeys } from "@/lib/query-keys";
import { QUERY_POLICIES } from "@/lib/query-policy";
import { useAuthSession } from "@/platform/auth/hooks/use-auth-session";
import { getPersistedJsonValue, setPersistedJsonValue } from "@/stores/persisted-store";
import { defaultQuickAssignDueInput, dueInputToIso, isPastDue } from "./quick-assign-defaults";
import type { Exercise } from "./exercise-bank-model";

const LAST_CLASS_KEY = "erg:quick-assign:last-class:v1";

/** Chọn bài (đã chọn) -> chọn lớp (gợi ý lớp giao gần nhất) -> Giao; hạn mặc định +7 ngày, thời gian làm để trống = không giới hạn. */
export function QuickAssignDialog({
  currentClassId,
  exercise,
  onClose,
  onDone,
}: {
  /** Lớp đang chọn ở thanh lớp: được chọn sẵn trước lớp giao gần nhất. */
  currentClassId?: string;
  exercise: Exercise;
  onClose: () => void;
  onDone: (exerciseTitle: string) => void;
}) {
  const apiBacked = hasApiBase();
  const { account, session } = useAuthSession("lms");
  const bootstrap = useQuery({
    queryKey: queryKeys.lmsTeacherShell.bootstrap(session?.tenantId?.trim() || getDefaultTenantId(), account?.id),
    queryFn: ({ signal }) => loadLmsDashboardBootstrap(signal),
    enabled: apiBacked,
    staleTime: QUERY_POLICIES.reference.staleTime,
    gcTime: QUERY_POLICIES.reference.gcTime,
    refetchOnWindowFocus: false,
  });
  const classes = useMemo(() => bootstrap.data?.classes ?? [], [bootstrap.data?.classes]);
  const lastClassId = useMemo(() => getPersistedJsonValue<string>(LAST_CLASS_KEY, ""), []);
  const [pickedClassId, setPickedClassId] = useState("");
  const preferredClassId = [currentClassId, lastClassId].find((id) => id && classes.some((c) => c.id === id));
  const classId = pickedClassId || preferredClassId || (classes[0]?.id ?? "");
  const [due, setDue] = useState(() => defaultQuickAssignDueInput());
  const [minutes, setMinutes] = useState("");
  const [kind, setKind] = useState<AssignmentKind>(() => packageAssignmentKind([exercise.type === "exam" ? "test" : "train"]));
  // A second quick-assign of the same exercise must be a new assignment, not a replay of the first one.
  const [formNonce, setFormNonce] = useState(createAssignFormNonce);
  const mutation = useCreateLmsAssignmentMutation({ offline: {} });
  const parsedMinutes = minutes.trim() === "" ? 0 : Number(minutes);
  const minutesValid = kind === "training" || (Number.isInteger(parsedMinutes) && parsedMinutes >= 0 && parsedMinutes <= 240);
  const dueAt = dueInputToIso(due);
  const duePast = isPastDue(dueAt);
  const canSubmit = Boolean((classId || !apiBacked) && dueAt) && !duePast && minutesValid && !mutation.isPending;

  async function submit() {
    if (!canSubmit || !dueAt) return;
    const startAt = new Date().toISOString();
    try {
      if (apiBacked) {
        await mutation.mutateAsync({
          classId,
          dueAt,
          idempotencyKey: createAssignmentIdempotencyKey({
            dueAt,
            formNonce,
            quizIds: [exercise.id],
            recipient: { classId, recipientMode: "class" },
            startAt: due,
            title: exercise.title,
          }),
          kind,
          // null = không giới hạn thời gian làm; chỉ bài Kiểm tra mới có giới hạn.
          maxDurationMinutes: kind === "testing" && parsedMinutes > 0 ? parsedMinutes : null,
          quizIds: [exercise.id],
          recipientMode: "class",
          startAt,
          teacherNote: exercise.subject,
        });
      }
      // The dialog may stay mounted after a success: the next submit is a new assignment.
      setFormNonce(createAssignFormNonce());
      setPersistedJsonValue(LAST_CLASS_KEY, classId);
      onDone(exercise.title);
    } catch {
      toast.error("Không thể giao bài. Vui lòng thử lại.");
    }
  }

  return (
    <ErgDialog
      actions={
        <>
          <ErgButton onClick={onClose} variant="text">Hủy</ErgButton>
          <ErgButton disabled={!canSubmit} leadingIcon={<SendIcon />} loading={mutation.isPending} onClick={submit} variant="contained">
            Giao bài
          </ErgButton>
        </>
      }
      description={exercise.title}
      onClose={onClose}
      open
      title="Giao nhanh"
    >
      <ErgSelect
        label="Lớp nhận bài"
        onChange={(event) => setPickedClassId(String(event.target.value))}
        options={classes.map((c) => ({ label: c.className, value: c.id }))}
        sx={{ mb: 2, mt: 1 }}
        value={classId}
      />
      <ErgTextField
        error={duePast}
        helperText={duePast ? "Hạn nộp đã qua. Hãy chọn ngày hôm nay hoặc sau đó." : undefined}
        label="Hạn nộp (23:59)"
        onChange={(event) => setDue(event.target.value)}
        slotProps={{ inputLabel: { shrink: true } }}
        sx={{ mb: 2 }}
        type="date"
        value={due}
      />
      <AssignmentKindField kind={kind} onChange={setKind} />
      {kind === "testing" ? (
      <ErgTextField
        error={!minutesValid}
        helperText={!minutesValid ? "Nhập số phút từ 1 đến 240." : parsedMinutes > 0 ? "Hết giờ thì bài tự nộp." : DURATION_HINT}
        label="Thời gian làm bài (phút)"
        onChange={(event) => setMinutes(event.target.value)}
        slotProps={{
          htmlInput: { max: 240, min: 0 },
          input: { endAdornment: <InputAdornment position="end">phút</InputAdornment> },
        }}
        type="number"
        sx={{ mt: 2 }}
        value={minutes}
      />
      ) : null}
    </ErgDialog>
  );
}
