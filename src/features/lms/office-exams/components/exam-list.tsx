import { useState } from "react";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import DesktopWindowsOutlinedIcon from "@mui/icons-material/DesktopWindowsOutlined";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { AppTile, ExamPage, StateChip } from "./exam-parts";
import { ExamInfoDialog } from "./exam-info-dialog";
import { GiveExamDialog, type LmsClassOption } from "./give-exam-dialog";
import { foldSearchText } from "@/domain/formatters/search-text";
import { ErgButton, ErgIconButton } from "@/components/erg-mui/erg-actions";
import { ErgBar, ErgCard, ergCardRowSx, ErgIconTile } from "@/components/erg-mui/erg-card-parts";
import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { ErgEmptyState, ErgErrorState, ErgSkeleton } from "@/components/erg-mui/erg-feedback";
import { ErgSearchField } from "@/components/erg-mui/erg-form";
import { ergChipTabsSx } from "@/components/erg-mui/erg-tabs";
import { formatDateTimeVi } from "@/domain/formatters/format-date";
import { createOfficeExam, deleteOfficeExam, officeExamKeys, useExamAssignmentsQuery, useOfficeExamsQuery } from "@/features/lms/office-exams/office-exam-api";
import { ERG_EXAM_DOWNLOAD_URL } from "@/features/lms/office-exams/erg-exam-app";
import { APP_META, type ExamAssignment, type ExamDraftSummary, type OfficeApp } from "@/features/lms/office-exams/office-exam-types";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const APPS = Object.keys(APP_META) as OfficeApp[];

export function ExamList({ classes, onOpen, selectedClassId }: { classes: LmsClassOption[]; onOpen: (examId: string, view?: "results") => void; selectedClassId?: string }) {
  const client = useQueryClient();
  const query = useOfficeExamsQuery();
  const [app, setApp] = useState<OfficeApp | "all">("all");
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const [giving, setGiving] = useState<ExamDraftSummary | null>(null);
  const [deleting, setDeleting] = useState<ExamDraftSummary | null>(null);
  const remove = useMutation({
    mutationFn: (exam: ExamDraftSummary) => deleteOfficeExam(exam.id),
    onSuccess: (_, exam) => {
      setDeleting(null);
      toast.success(`Đã xoá “${exam.title}”`);
      return client.invalidateQueries({ queryKey: officeExamKeys.list() });
    },
  });
  const given = useExamAssignmentsQuery().data ?? [];
  const exams = query.data ?? [];
  const needle = foldSearchText(search);
  const shown = exams.filter((exam) => (app === "all" || exam.app === app) && foldSearchText(exam.title).includes(needle));

  let body;
  if (query.isPending) body = <Stack spacing={1}>{[0, 1, 2, 3].map((row) => <ErgSkeleton height={56} key={row} variant="rounded" />)}</Stack>;
  else if (query.isError) {
    body = <ErgErrorState action={<ErgButton onClick={() => void query.refetch()} variant="outlined">Thử lại</ErgButton>} description="Kiểm tra mạng rồi thử lại." title="Chưa tải được danh sách đề" />;
  } else if (exams.length === 0) {
    body = <ErgEmptyState description="Tạo đề, tải file gốc và file đáp án lên, rồi chạy thử bằng ERG Exam trước khi giao cho lớp." icon={<DesktopWindowsOutlinedIcon />} title="Chưa có đề nào" />;
  } else if (shown.length === 0) {
    body = <ErgEmptyState description="Thử từ khoá khác hoặc chọn Tất cả." title="Không có đề phù hợp" />;
  } else {
    body = (
      <ErgCard aria-label="Danh sách đề thực hành Office" component="ul" flush sx={{ listStyle: "none", m: 0 }}>
        {shown.map((exam) => (
          <ExamRow assignments={given.filter((item) => item.examId === exam.examId)} exam={exam} key={exam.id} onDelete={() => setDeleting(exam)} onGive={() => setGiving(exam)} onOpen={(view) => onOpen(exam.id, view)} />
        ))}
      </ErgCard>
    );
  }
  const resultsOf = (assignment: ExamAssignment) => exams.find((exam) => exam.examId === assignment.examId)?.id;

  return (
    <ExamPage
      actions={<ErgButton onClick={() => setCreating(true)} startIcon={<AddIcon />}>Tạo đề</ErgButton>}
      description="Soạn đề Word, Excel, PowerPoint ngay trên web. Học sinh làm bài trên Office thật bằng app ERG Exam."
      title="Đề thực hành Office"
    >
      {exams.length > 0 ? (
        <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1.25, justifyContent: "space-between" }}>
          <Tabs aria-label="Lọc theo ứng dụng" onChange={(_, value: OfficeApp | "all") => setApp(value)} scrollButtons={false} sx={{ ...ergChipTabsSx, maxWidth: "100%" }} value={app} variant="scrollable">
            <Tab label={`Tất cả · ${exams.length}`} value="all" />
            {APPS.map((item) => <Tab key={item} label={`${APP_META[item].name} · ${exams.filter((exam) => exam.app === item).length}`} value={item} />)}
          </Tabs>
          <ErgSearchField onChange={(event) => setSearch(event.target.value)} placeholder="Tìm tên đề" slotProps={{ htmlInput: { "aria-label": "Tìm tên đề" } }} sx={{ flex: { md: "0 1 280px", xs: "1 1 100%" } }} value={search} />
        </Box>
      ) : null}
      <Box sx={{ alignItems: "start", display: "grid", gap: 2, gridTemplateColumns: { lg: "minmax(0, 1fr) 320px", xs: "minmax(0, 1fr)" } }}>
        <Box sx={{ minWidth: 0 }}>{body}</Box>
        <Box sx={{ display: "grid", gap: 2, minWidth: 0 }}>
          <ErgCard>
            <Box sx={{ alignItems: "center", display: "flex", gap: 1.5 }}>
              <ErgIconTile tone="info"><DesktopWindowsOutlinedIcon /></ErgIconTile>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="subtitle1">App ERG Exam</Typography>
                <Typography color="text.secondary" component="p" variant="caption">Cần cài trên máy Windows của phòng máy để học sinh làm bài.</Typography>
              </Box>
            </Box>
            <ErgButton fullWidth href={ERG_EXAM_DOWNLOAD_URL} startIcon={<DownloadRoundedIcon />} sx={{ mt: 1.5 }} variant="outlined">Tải app</ErgButton>
          </ErgCard>
          {given.length ? (
            <ErgCard flush title="Lớp đang làm">
              {given.slice(0, 6).map((item) => {
                const id = resultsOf(item);
                return (
                  <ButtonBase disabled={!id} key={item.id} onClick={() => id && onOpen(id, "results")} sx={{ ...ergCardRowSx, textAlign: "left", width: "100%", "&:hover": { bgcolor: "action.hover" } }}>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography noWrap variant="subtitle2">{item.title}</Typography>
                      <Typography color="text.secondary" component="p" noWrap variant="caption">{item.className} · {item.passedCount} em đạt</Typography>
                    </Box>
                    <Typography sx={{ fontVariantNumeric: "tabular-nums" }} variant="subtitle2">{item.submittedCount}/{item.studentCount}</Typography>
                  </ButtonBase>
                );
              })}
            </ErgCard>
          ) : null}
        </Box>
      </Box>
      {creating ? <ExamInfoDialog onClose={() => setCreating(false)} onSubmit={async (info) => onOpen((await createOfficeExam(info)).id)} /> : null}
      {giving ? <GiveExamDialog classes={classes} exam={giving} onClose={() => setGiving(null)} selectedClassId={selectedClassId} /> : null}
      <ErgConfirmDialog
        confirmLabel="Xoá đề"
        description={deleting?.classNames.length ? `Lớp ${deleting.classNames.join(", ")} vẫn làm được bài đã giao, nhưng bạn sẽ không sửa được đề nữa.` : "File gốc, file đáp án và điều kiện chấm của đề bị xoá hẳn, không khôi phục được."}
        destructive
        loading={remove.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => deleting && remove.mutate(deleting)}
        open={Boolean(deleting)}
        title={`Xoá “${deleting?.title ?? ""}”?`}
      />
    </ExamPage>
  );
}

/** One exam: app, size, where it is given and how many handed in; the main button is the next thing to do with it. */
function ExamRow({ assignments, exam, onDelete, onGive, onOpen }: { assignments: ExamAssignment[]; exam: ExamDraftSummary; onDelete: () => void; onGive: () => void; onOpen: (view?: "results") => void }) {
  const given = exam.classNames.length > 0;
  const students = assignments.reduce((sum, item) => sum + item.studentCount, 0);
  const submitted = assignments.reduce((sum, item) => sum + item.submittedCount, 0);
  return (
    <Box component="li" sx={{ ...ergCardRowSx, columnGap: 2, flexWrap: { md: "nowrap", xs: "wrap" }, "&:first-of-type": { borderTop: 0 } }}>
      <AppTile app={exam.app} size={40} />
      <Box sx={{ flex: "1 1 0", minWidth: 0 }}>
        <Link component="button" onClick={() => onOpen()} sx={{ color: "text.primary", textAlign: "left" }} type="button" underline="hover" variant="subtitle1">{exam.title}</Link>
        <Typography color="text.secondary" component="p" sx={t.type.small}>{`${APP_META[exam.app].name} · ${exam.projectCount} project · ${exam.taskCount} nhiệm vụ · ${exam.minutes} phút · đạt ${exam.passScore}/1000`}</Typography>
        <Typography color="text.secondary" component="p" variant="caption">{[exam.course, `sửa ${formatDateTimeVi(exam.updatedAt)}`].filter(Boolean).join(" · ")}</Typography>
        {exam.publishedAt && !exam.publishedCurrent ? <Typography component="p" sx={{ color: t.statusTint.warning.color }} variant="caption">Lớp vẫn làm bản cũ, sửa đổi mới chưa giao</Typography> : null}
      </Box>
      <Box sx={{ flex: { md: "0 0 168px", xs: "1 1 100%" }, minWidth: 0 }}>
        {given && students ? (
          <>
            <Box sx={{ display: "flex", gap: 1, justifyContent: "space-between", mb: 0.5 }}>
              <Typography color="text.secondary" noWrap variant="caption">{exam.classNames.join(", ")}</Typography>
              <Typography sx={{ flexShrink: 0, fontVariantNumeric: "tabular-nums" }} variant="caption">{submitted}/{students} đã nộp</Typography>
            </Box>
            <ErgBar percent={(submitted / students) * 100} />
          </>
        ) : given ? <Typography color="text.secondary" variant="caption">{exam.classNames.join(", ")}</Typography> : <StateChip state={exam.state} />}
      </Box>
      <Box sx={{ alignItems: "center", display: "flex", gap: 0.75, justifyContent: "flex-end", ml: "auto" }}>
        {given ? <ErgButton onClick={() => onOpen("results")} size="small" variant="outlined">Kết quả</ErgButton> : null}
        {exam.state === "ready" ? <ErgButton onClick={onGive} size="small" variant={given ? "text" : "outlined"}>Giao</ErgButton> : given ? null : <ErgButton onClick={() => onOpen()} size="small" variant="outlined">Soạn tiếp</ErgButton>}
        <ErgIconButton label={`Xoá ${exam.title}`} onClick={onDelete} size="small"><DeleteOutlineRoundedIcon fontSize="small" /></ErgIconButton>
      </Box>
    </Box>
  );
}
