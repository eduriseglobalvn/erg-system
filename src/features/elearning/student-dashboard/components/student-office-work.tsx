import { useEffect, useState } from "react";
import OpenInNewRoundedIcon from "@mui/icons-material/OpenInNewRounded";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { openInErgExam, type OfficeWork } from "@/features/elearning/student-dashboard/api/office-work-api";
import { KindPill, Pill, boardCardSx, rowButtonSx } from "@/features/elearning/student-dashboard/components/student-assignment-parts";
import { dueChip } from "@/features/elearning/student-dashboard/utils/assignment-board";
import { officeBlocked, officeScore } from "@/features/elearning/student-dashboard/utils/office-work";
import { AppTile } from "@/features/lms/office-exams/components/exam-parts";
import { ERG_EXAM_DOWNLOAD_URL } from "@/features/lms/office-exams/erg-exam-app";
import { APP_META } from "@/features/lms/office-exams/office-exam-types";

const APP_SHOULD_OPEN_MS = 4_000;
const onWindows = () => /Windows NT/.test(navigator.userAgent);

type Portal = "elearning" | "lms";
type Call = { error: string; id: number; state: "calling" | "opened" | "late"; work: OfficeWork };

/** A browser never says whether the app is installed, only that this page lost focus. */
function useErgExam(portal: Portal) {
  const [call, setCall] = useState<Call | null>(null);
  const id = call?.id;
  useEffect(() => {
    if (id === undefined) return;
    const settle = (state: "opened" | "late") => setCall((now) => (now?.id === id && now.state !== "opened" ? { ...now, state } : now));
    const opened = () => settle("opened");
    const timer = setTimeout(() => settle("late"), APP_SHOULD_OPEN_MS);
    window.addEventListener("blur", opened);
    return () => { clearTimeout(timer); window.removeEventListener("blur", opened); };
  }, [id]);
  // Called from the press, not from an effect: a second call would cancel the code of the first.
  const open = (work: OfficeWork) => {
    const next = (id ?? 0) + 1;
    setCall({ error: "", id: next, state: "calling", work });
    openInErgExam(work.id, portal).catch((reason: unknown) => {
      const error = reason instanceof Error ? reason.message : "Không gọi được máy chủ ERG. Thử lại sau ít phút.";
      setCall((now) => (now?.id === next ? { ...now, error } : now));
    });
  };
  return { call, close: () => setCall(null), open };
}

const INSTALL_STEPS = [
  "Bấm «Tải ERG Exam», đợi tải xong rồi mở file ERG-Exam.msi.",
  "Bấm «Tiếp tục» cho đến khi báo cài xong. Nếu Windows hiện cảnh báo, gọi thầy cô xem giúp.",
  "Quay lại đây, bấm «Đã cài, mở app». Trình duyệt hỏi thì bấm cho phép.",
];

/** The app is tried first. Nothing opened: the student has to install it before the exam can start. */
function OpenAppDialog({ call: { error, state, work }, onAgain, onClose }: { call: Call; onAgain: () => void; onClose: () => void }) {
  const install = state === "late" && !error;
  return (
    <ErgDialog
      actions={
        <>
          <ErgButton onClick={onClose} variant="text">Đóng</ErgButton>
          <ErgButton onClick={onAgain} variant={install ? "outlined" : "contained"}>{install ? "Đã cài, mở app" : "Mở lại"}</ErgButton>
          {install ? <ErgButton component="a" href={ERG_EXAM_DOWNLOAD_URL}>Tải ERG Exam</ErgButton> : null}
        </>
      }
      description={work.title}
      onClose={onClose}
      open
      title={install ? "Cài ERG Exam để làm bài" : "Làm bài trong ERG Exam"}
    >
      {error ? <Alert severity="error">{error}</Alert> : install ? (
        <Stack spacing={1.5}>
          <Typography variant="body2">Máy này chưa mở được ERG Exam. Bài này chỉ làm được trong app, nên cần cài app trước.</Typography>
          <Stack component="ol" spacing={1} sx={{ listStyle: "decimal", m: 0, pl: 2.5 }}>
            {INSTALL_STEPS.map((step) => <Typography component="li" key={step} variant="body2">{step}</Typography>)}
          </Stack>
          <Typography color="textSecondary" variant="body2">Máy cần Windows 10 trở lên và có sẵn Word, Excel, PowerPoint.</Typography>
        </Stack>
      ) : (
        <Stack spacing={1.5}>
          <Alert severity="info">{state === "opened" ? "Làm bài trong app. Nộp xong, quay lại trang này để xem điểm." : "Đang mở ERG Exam. Nếu trình duyệt hỏi, hãy bấm cho phép."}</Alert>
          <Typography color="textSecondary" variant="body2">Chưa cài app? <Link href={ERG_EXAM_DOWNLOAD_URL}>Tải ERG Exam</Link></Typography>
        </Stack>
      )}
    </ErgDialog>
  );
}

function Row({ now, onOpen, work }: { now: number; onOpen: () => void; work: OfficeWork }) {
  const score = officeScore(work);
  const chip = score === null || work.retakeGranted ? dueChip({ dueAt: work.dueAt ?? undefined }, now) : null;
  const blocked = officeBlocked(work, now) ?? (onWindows() ? null : "Chỉ làm được trên máy tính Windows có cài Office");
  return (
    <Box component="li" sx={{ alignItems: "center", borderTop: 1, borderColor: "divider", columnGap: 2, display: "flex", flexWrap: "wrap", px: 2, py: 1.5, rowGap: 1 }}>
      <AppTile app={work.app} />
      <Box sx={{ flex: "1 1 220px", minWidth: 0 }}>
        <Typography variant="subtitle2">{work.title}</Typography>
        <Typography color="textSecondary" component="p" variant="caption">
          {[APP_META[work.app].name, `${work.taskCount} nhiệm vụ`, `Đạt từ ${work.passScore}/1000`, work.teacherName].filter(Boolean).join(" · ")}
        </Typography>
      </Box>
      <KindPill assignment={{ kind: work.kind === "testing" ? "TEST" : "PRACTICE" }} />
      {chip ? <Pill tone={chip.tone}>{chip.text}</Pill> : null}
      {score === null ? null : <Pill tone={score >= work.passScore ? "ok" : "error"}>{`${score}/1000 · ${score >= work.passScore ? "Đạt" : "Chưa đạt"}`}</Pill>}
      {blocked ? <Typography color="textSecondary" variant="body2">{blocked}</Typography> : (
        <ErgButton aria-label={`${score === null ? "Làm bài" : "Làm lại"}: ${work.title}`} onClick={onOpen} size="small" startIcon={<OpenInNewRoundedIcon />} sx={rowButtonSx} variant="outlined">
          {score === null ? "Làm bài" : "Làm lại"}
        </ErgButton>
      )}
    </Box>
  );
}

/** Practical Word, Excel and PowerPoint exams of one tab. */
export function StudentOfficeWork({ items, now, portal }: { items: OfficeWork[]; now: number; portal: Portal }) {
  const { call, close, open } = useErgExam(portal);
  if (!items.length) return null;
  return (
    <Box aria-label="Thực hành Office" component="section" sx={boardCardSx}>
      <Stack sx={{ px: 2, py: 1.5 }}>
        <Typography component="h2" variant="h6">Thực hành Office</Typography>
        <Typography color="textSecondary" variant="body2">Làm trên Word, Excel, PowerPoint thật bằng app ERG Exam, chỉ trên máy tính Windows.</Typography>
      </Stack>
      <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
        {items.map((work) => <Row key={work.id} now={now} onOpen={() => open(work)} work={work} />)}
      </Box>
      {call ? <OpenAppDialog call={call} onAgain={() => open(call.work)} onClose={close} /> : null}
    </Box>
  );
}
