import { useState } from "react";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import DesktopWindowsOutlinedIcon from "@mui/icons-material/DesktopWindowsOutlined";
import Box from "@mui/material/Box";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { AppTile, ExamPage, StateChip } from "./exam-parts";
import { ExamInfoDialog } from "./exam-info-dialog";
import { GiveExamDialog, type LmsClassOption } from "./give-exam-dialog";
import { foldSearchText } from "@/domain/formatters/search-text";
import { ErgButton, ErgIconButton } from "@/components/erg-mui/erg-actions";
import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { ErgEmptyState, ErgErrorState, ErgSkeleton } from "@/components/erg-mui/erg-feedback";
import { ErgSearchField } from "@/components/erg-mui/erg-form";
import { ErgDataTableShell, ErgTable } from "@/components/erg-mui/erg-table";
import { formatDateTimeVi } from "@/domain/formatters/format-date";
import { createOfficeExam, deleteOfficeExam, officeExamKeys, useOfficeExamsQuery } from "@/features/lms/office-exams/office-exam-api";
import { APP_META, type ExamDraftSummary, type OfficeApp } from "@/features/lms/office-exams/office-exam-types";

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
      <ErgDataTableShell scrollLabel="Danh sách đề thực hành Office">
        <ErgTable sx={{ minWidth: 860 }}>
          <TableHead>
            <TableRow>
              <TableCell>Đề</TableCell>
              <TableCell>Nội dung</TableCell>
              <TableCell>Trạng thái</TableCell>
              <TableCell>Đang giao cho</TableCell>
              <TableCell>Sửa lần cuối</TableCell>
              <TableCell align="right"><Box component="span" sx={{ clip: "rect(0 0 0 0)", position: "absolute" }}>Thao tác</Box></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {shown.map((exam) => (
              <TableRow hover key={exam.id}>
                <TableCell component="th" scope="row">
                  <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
                    <AppTile app={exam.app} />
                    <Box sx={{ minWidth: 0 }}>
                      <Link component="button" onClick={() => onOpen(exam.id)} sx={{ fontWeight: "fontWeightBold", textAlign: "left" }} type="button" underline="hover" variant="body2">{exam.title}</Link>
                      <Typography component="div" sx={{ color: "text.secondary" }} variant="caption">{exam.course} · {exam.minutes} phút · đạt {exam.passScore}/1000</Typography>
                    </Box>
                  </Stack>
                </TableCell>
                <TableCell>{exam.projectCount} project · {exam.taskCount} nhiệm vụ</TableCell>
                <TableCell>
                  <StateChip state={exam.state} />
                  {exam.publishedAt && !exam.publishedCurrent ? <Typography component="div" sx={{ color: "text.secondary", mt: 0.5 }} variant="caption">Lớp vẫn làm bản cũ, sửa đổi mới chưa giao</Typography> : null}
                </TableCell>
                <TableCell>{exam.classNames.join(", ") || "Chưa giao"}</TableCell>
                <TableCell>{formatDateTimeVi(exam.updatedAt)}</TableCell>
                <TableCell align="right">
                  <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", justifyContent: "flex-end" }}>
                    {exam.classNames.length > 0 ? <ErgButton onClick={() => onOpen(exam.id, "results")} size="small" variant="text">Kết quả</ErgButton> : null}
                    {exam.state === "ready" ? <ErgButton onClick={() => setGiving(exam)} size="small" variant="text">Giao</ErgButton> : null}
                    <ErgIconButton label={`Xoá ${exam.title}`} onClick={() => setDeleting(exam)} size="small"><DeleteOutlineRoundedIcon fontSize="small" /></ErgIconButton>
                  </Stack>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </ErgTable>
      </ErgDataTableShell>
    );
  }

  return (
    <ExamPage
      actions={<ErgButton onClick={() => setCreating(true)} startIcon={<AddIcon />}>Tạo đề</ErgButton>}
      description="Soạn đề Word, Excel, PowerPoint ngay trên web. Học sinh làm bài trên Office thật bằng app ERG Exam."
      title="Đề thực hành Office"
    >
      {exams.length > 0 ? (
        <Stack direction={{ md: "row" }} spacing={1.5} sx={{ justifyContent: "space-between" }}>
          <ToggleButtonGroup aria-label="Lọc theo ứng dụng" exclusive onChange={(_, value: OfficeApp | "all" | null) => value && setApp(value)} size="small" value={app}>
            <ToggleButton value="all">Tất cả ({exams.length})</ToggleButton>
            {APPS.map((item) => <ToggleButton key={item} value={item}>{APP_META[item].name} ({exams.filter((exam) => exam.app === item).length})</ToggleButton>)}
          </ToggleButtonGroup>
          <ErgSearchField onChange={(event) => setSearch(event.target.value)} placeholder="Tìm tên đề" slotProps={{ htmlInput: { "aria-label": "Tìm tên đề" } }} sx={{ maxWidth: { md: 280 } }} value={search} />
        </Stack>
      ) : null}
      {body}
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
