import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useContext, useState } from "react";
import { toast } from "sonner";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgSelect, ErgTextField } from "@/components/erg-mui/erg-form";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { compareStudentNames } from "@/domain/school/student-name-order";
import { classLeaderboardKeys, loadClassRanks, loadLeaderboardClasses, loadStudentRankHistory } from "@/features/elearning/class-leaderboard/api/class-leaderboard-api";
import { createSupportTicket, supportTicketKeys, type SupportTicketKind } from "@/features/elearning/support-tickets/api/support-tickets-api";
import { TICKET_KINDS } from "@/features/elearning/support-tickets/components/support-ticket-list";
import { LmsTeacherShellContext } from "@/features/lms/components/lms-teacher-shell-context";

const NONE = { label: "Không chọn", value: "" };

/** A teacher's question or report; class, student and assignment are optional and not asked for a "how to" question. */
export function SupportTicketCreateDialog({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const [kind, setKind] = useState<SupportTicketKind>("HOW_TO");
  const [classId, setClassId] = useState("");
  const [studentId, setStudentId] = useState("");
  const [assignmentId, setAssignmentId] = useState("");
  const [body, setBody] = useState("");
  const about = kind !== "HOW_TO";
  const shell = useContext(LmsTeacherShellContext);
  const schoolId = shell?.selectedSchoolId ?? "";
  const allClasses = useQuery({ enabled: about, queryKey: classLeaderboardKeys.classes("lms", schoolId), queryFn: ({ signal }) => loadLeaderboardClasses("lms", signal) });
  const inSchool = schoolId && shell ? new Set(shell.classes.filter((item) => item.schoolId === schoolId).map((item) => item.id)) : null;
  const classes = (allClasses.data ?? []).filter((item) => !inSchool || inSchool.has(item.id));
  // Two classes of one school share a name only across school years.
  const classLabel = (item: (typeof classes)[number]) => (classes.filter((other) => other.name === item.name).length > 1
    ? [item.name, item.grade && `Khối ${item.grade}`, item.academicYear].filter(Boolean).join(" · ")
    : item.name || item.id);
  const members = useQuery({ enabled: about && Boolean(classId), queryKey: classLeaderboardKeys.ranks("lms", classId), queryFn: ({ signal }) => loadClassRanks("lms", classId, signal) });
  const history = useQuery({ enabled: about && Boolean(studentId), queryKey: classLeaderboardKeys.history("lms", classId, studentId), queryFn: ({ signal }) => loadStudentRankHistory("lms", classId, studentId, signal) });
  const students = [...(members.data ?? [])].sort((a, b) => compareStudentNames(a.name ?? "", b.name ?? ""));
  // A self-practice row keeps an attempt id in assignmentId, so only assigned work can be picked.
  const assignments = new Map((history.data?.changes ?? []).flatMap((item) => (item.assignmentId && item.kind !== "PRACTICE" ? [[item.assignmentId, item.assignmentTitle ?? item.assignmentId] as const] : [])));
  const send = useMutation({
    mutationFn: () => createSupportTicket({
      assignmentId: (about && assignmentId) || null, body: body.trim(), classId: (about && classId) || null, kind, studentId: (about && studentId) || null,
    }),
    onSuccess: async () => {
      toast.success("Đã gửi. Câu trả lời sẽ có ở đây và trong thông báo.");
      await queryClient.invalidateQueries({ queryKey: supportTicketKeys.list("lms") });
      onClose();
    },
  });
  return (
    <ErgDialog
      open
      title="Hỏi hệ thống"
      description="Quản trị, Vận hành và Phòng đào tạo sẽ nhận được và trả lời."
      onClose={send.isPending ? undefined : onClose}
      actions={(
        <>
          <Button disabled={send.isPending} onClick={onClose} variant="text">Huỷ</Button>
          <ErgButton disabled={!body.trim()} loading={send.isPending} onClick={() => send.mutate()}>Gửi</ErgButton>
        </>
      )}
    >
      <Stack spacing={2} sx={{ mt: 1 }}>
        <ErgSelect label="Cần hỗ trợ về" onChange={(event) => setKind(event.target.value as SupportTicketKind)} options={(["HOW_TO", "XP", "BUG"] as const).map((value) => ({ label: TICKET_KINDS[value], value }))} size="small" value={kind} />
        {about ? (
          <>
            <ErgSelect label="Lớp" onChange={(event) => { setClassId(String(event.target.value)); setStudentId(""); setAssignmentId(""); }} options={[NONE, ...classes.map((item) => ({ label: classLabel(item), value: item.id }))]} size="small" value={classId} />
            <ErgSelect disabled={!classId} label="Học sinh" onChange={(event) => { setStudentId(String(event.target.value)); setAssignmentId(""); }} options={[NONE, ...students.map((item) => ({ label: item.name ?? "", value: item.studentId }))]} size="small" value={studentId} />
            <ErgSelect disabled={!studentId} helperText="Chỉ có bài đã cộng hoặc trừ XP. Bài khác thì ghi tên trong nội dung." label="Bài" onChange={(event) => setAssignmentId(String(event.target.value))} options={[NONE, ...[...assignments].map(([value, label]) => ({ label, value }))]} size="small" value={assignmentId} />
          </>
        ) : null}
        <ErgTextField label="Nội dung" maxRows={10} minRows={4} multiline onChange={(event) => setBody(event.target.value)} placeholder={kind === "XP" ? "Học sinh đáng ra được bao nhiêu XP, vì sao?" : undefined} slotProps={{ htmlInput: { maxLength: 4000 } }} value={body} />
      </Stack>
    </ErgDialog>
  );
}
