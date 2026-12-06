import AddRoundedIcon from "@mui/icons-material/AddRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import CloudDownloadRoundedIcon from "@mui/icons-material/CloudDownloadRounded";
import FileDownloadRoundedIcon from "@mui/icons-material/FileDownloadRounded";
import FileUploadRoundedIcon from "@mui/icons-material/FileUploadRounded";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControlLabel from "@mui/material/FormControlLabel";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useRef, useState, type ChangeEvent } from "react";
import { fetchGoogleSheetCsv, fetchGoogleSheetTabs, parseGoogleSheetUrl } from "@/features/lcms/imports/google-sheets-csv-adapter";
import { buildClassImportPreview, type ClassImportPreviewRow } from "@/features/lcms/school-management/components/class-import-utils";
import { extractClassesFromSchoolSheets, isSchoolRosterMatrix } from "@/features/lcms/school-management/utils/vietnamese-school-sheet-parser";
import { ClassStudentsViewerDialog } from "@/features/lcms/school-management/components/class-students-viewer-dialog";
import { PreviewSkeleton, PreviewTable } from "@/features/lcms/school-management/components/class-import-preview-table";
import type { SchoolClass, StudentImportRow } from "@/features/lcms/school-management/types/school-management-types";

type ClassRow = Omit<SchoolClass, "id" | "homeroomTeacher">;

export function ClassImportDialog({
  classLabel,
  existingClassNames,
  grades,
  onClose,
  onImport,
  usesGrades,
}: {
  classLabel: string;
  existingClassNames: string[];
  grades: string[];
  onClose: () => void;
  onImport: (classes: ClassRow[], students?: StudentImportRow[]) => void | Promise<void>;
  usesGrades: boolean;
}) {
  const [source, setSource] = useState(0);
  const [url, setUrl] = useState("");
  const [manual, setManual] = useState<ClassRow>({ grade: grades[0] ?? "", name: "", studentCount: 0 });
  const [preview, setPreview] = useState<ClassImportPreviewRow[]>([]);
  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(new Set());
  const [autoImportStudents, setAutoImportStudents] = useState(true);
  const [viewingClass, setViewingClass] = useState<ClassImportPreviewRow | null>(null);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [message, setMessage] = useState("");
  const [sourceName, setSourceName] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const validRows = preview.filter((row) => row.valid);
  const invalidCount = preview.length - validRows.length;
  const detectedGrades = Array.from(new Set(validRows.map((row) => row.grade).filter(Boolean)));
  const totalDetectedStudents = validRows.reduce((sum, r) => sum + (r.students?.length ?? 0), 0);

  function makePreview(matrix: Array<Array<string | number>>, name: string) {
    const rows = buildClassImportPreview(matrix, { existingClassNames, grades, usesGrades });
    setPreview(rows);
    setSourceName(name);
    // Select all valid rows by default
    const validIdxs = new Set(
      rows
        .map((r, idx) => (r.valid ? idx : -1))
        .filter((idx) => idx >= 0)
    );
    setSelectedIndices(validIdxs);
    if (!rows.length) {
      setMessage("Không tìm thấy dòng dữ liệu lớp hợp lệ trong nguồn này.");
    } else if (isSchoolRosterMatrix(matrix)) {
      setMessage(`Đã phát hiện sổ điểm danh/học sinh và tự động trích xuất ${rows.length} lớp từ dữ liệu.`);
    } else {
      setMessage(`Đã đọc ${rows.length} lớp từ ${name}. Kiểm tra preview trước khi xác nhận.`);
    }
  }

  /** The roster layout the reader understands: one row per student; classes and their sizes come from the Lớp column. */
  async function downloadTemplate() {
    const XLSX = await import("xlsx");
    const workbook = XLSX.utils.book_new();
    const rows = [
      ["STT", "Họ và tên", "Ngày sinh", "Lớp", "Mã HS"],
      [1, "Nguyễn Văn An", "05/09/2015", "6A1", ""],
      [2, "Trần Thị Bình", "12/01/2015", "6A1", ""],
      [3, "Lê Minh Châu", "23/04/2014", "7A1", ""],
    ];
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(rows), "Danh sách");
    XLSX.writeFile(workbook, "mau-nhap-lop-hoc-sinh.xlsx");
  }

  async function readExcel(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setLoading(true); setMessage(""); setPreview([]); setSelectedIndices(new Set());
    try {
      const XLSX = await import("xlsx");
      const workbook = XLSX.read(await file.arrayBuffer(), { type: "array", raw: /.csv$/i.test(file.name) });
      const sheetNames = workbook.SheetNames;
      if (sheetNames.length > 1) {
        const sheets = sheetNames.map((name) => ({
          name,
          matrix: XLSX.utils.sheet_to_json<Array<string | number>>(workbook.Sheets[name], { header: 1, defval: "" }),
        }));
        if (sheets.some((s) => isSchoolRosterMatrix(s.matrix))) {
          const previewRows = extractClassesFromSchoolSheets(sheets, {
            existingClassNames,
            grades,
            usesGrades,
          });
          setPreview(previewRows);
          const validIdxs = new Set(
            previewRows
              .map((r, idx) => (r.valid ? idx : -1))
              .filter((idx) => idx >= 0)
          );
          setSelectedIndices(validIdxs);
          setSourceName(file.name);
          setMessage(`Đã phát hiện sổ điểm danh và tự động trích xuất ${previewRows.length} lớp từ ${sheetNames.length} sheet.`);
          return;
        }
      }
      const sheet = workbook.Sheets[sheetNames[0]];
      const matrix = XLSX.utils.sheet_to_json<Array<string | number>>(sheet, { header: 1, defval: "" });
      makePreview(matrix, file.name);
    } catch { setMessage("Không đọc được file lớp. Vui lòng kiểm tra định dạng .xlsx, .xls hoặc .csv."); }
    finally { setLoading(false); }
  }

  async function readSheet() {
    setLoading(true); setMessage(""); setPreview([]); setSelectedIndices(new Set());
    try {
      const parsed = parseGoogleSheetUrl(url);
      const tabs = await fetchGoogleSheetTabs(parsed.spreadsheetId).catch(() => []);
      if (tabs.length > 1) {
        const sheets = await Promise.all(
          tabs.slice(0, 30).map(async (tab) => ({
            name: tab.name,
            matrix: await fetchGoogleSheetCsv(url, { sheetName: tab.name }).catch(() => []),
          }))
        );
        const validSheets = sheets.filter((s) => s.matrix.length > 0);
        if (validSheets.some((s) => isSchoolRosterMatrix(s.matrix))) {
          const previewRows = extractClassesFromSchoolSheets(validSheets, {
            existingClassNames,
            grades,
            usesGrades,
          });
          setPreview(previewRows);
          const validIdxs = new Set(
            previewRows
              .map((r, idx) => (r.valid ? idx : -1))
              .filter((idx) => idx >= 0)
          );
          if (validIdxs.size === 0 && previewRows.length > 0) {
            previewRows.forEach((r, idx) => {
              if (r.students && r.students.length > 0) validIdxs.add(idx);
            });
            setMessage(`Đã nhận diện ${previewRows.length} lớp (tất cả đã có sẵn trong trường). Hệ thống đã chọn sẵn tất cả để bạn nạp danh sách ${previewRows.reduce((acc, r) => acc + (r.students?.length || 0), 0)} học sinh vào các lớp tương ứng.`);
          } else {
            setMessage(`Đã phát hiện sổ điểm danh và tự động trích xuất ${previewRows.length} lớp từ ${validSheets.length} tab lớp (${tabs.map((t) => t.name).slice(0, 4).join(", ")}...). Các lớp đã có sẵn có thể được tick chọn để nạp thêm học sinh.`);
          }
          setSelectedIndices(validIdxs);
          setSourceName("Google Sheets");
          return;
        }
      }

      const matrix = await fetchGoogleSheetCsv(url);
      makePreview(matrix, "Google Sheets");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Không đọc được Google Sheets. Kiểm tra quyền chia sẻ bằng liên kết."); }
    finally { setLoading(false); }
  }

  function handleToggleRow(index: number) {
    setSelectedIndices((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }

  function handleSelectAllValid() {
    const next = new Set<number>();
    preview.forEach((row, idx) => {
      if (row.valid || row.issues.every((i) => i === "Lớp đã tồn tại trong trường")) next.add(idx);
    });
    setSelectedIndices(next);
  }

  function handleSelectAllToImportStudents() {
    const next = new Set<number>();
    preview.forEach((row, idx) => {
      if ((row.students && row.students.length > 0) || row.valid) next.add(idx);
    });
    setSelectedIndices(next);
  }

  function handleDeselectAll() {
    setSelectedIndices(new Set());
  }

  function handleUpdateClassStudents(classRowName: string, updatedStudents: StudentImportRow[]) {
    setPreview((prev) =>
      prev.map((r) =>
        r.name === classRowName
          ? { ...r, students: updatedStudents, studentCount: updatedStudents.length }
          : r
      )
    );
    setViewingClass(null);
  }

  function handleToggleAll() {
    if (selectedIndices.size === preview.length) {
      setSelectedIndices(new Set());
    } else {
      setSelectedIndices(new Set(preview.map((_, idx) => idx)));
    }
  }

  // Selected valid rows (classes to create in backend)
  const selectedRows = preview.filter((_, idx) => selectedIndices.has(idx));
  const selectedValidClasses = source === 0
    ? [manual]
    : selectedRows.filter((r) => r.valid).map(({ grade, name, studentCount }) => ({ grade, name, studentCount }));

  // Students to import (can include students of existing classes if the user keeps that class selected!)
  const selectedStudents = (autoImportStudents && totalDetectedStudents > 0)
    ? selectedRows
        .filter((r) => r.valid || r.issues.every((i) => i === "Lớp đã tồn tại trong trường"))
        .flatMap((r) => r.students ?? [])
    : [];

  const manualValid = Boolean(manual.name.trim() && (!usesGrades || manual.grade.trim()));
  const canConfirm = source === 0
    ? manualValid
    : (selectedValidClasses.length > 0 || (autoImportStudents && selectedStudents.length > 0));
  // confirmCount derived directly from selectedValidClasses.length

  async function confirm() {
    setImporting(true);
    setMessage("");
    try {
      await Promise.resolve(onImport(selectedValidClasses, selectedStudents));
      onClose();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Có lỗi xảy ra khi lưu dữ liệu. Vui lòng thử lại.");
    } finally {
      setImporting(false);
    }
  }

  return (
    <>
      <Dialog fullWidth maxWidth="lg" onClose={importing ? undefined : onClose} open slotProps={{ paper: { sx: { maxHeight: "90dvh" } } }}>
        <DialogTitle>Tạo {classLabel.toLowerCase()}<Typography color="text.secondary" variant="body2">Dữ liệu chỉ được ghi vào trường sau khi bạn xem preview và xác nhận.</Typography></DialogTitle>
        <Box sx={{ borderBottom: "1px solid", borderColor: "divider", px: 3 }}><Tabs onChange={(_, value) => { setSource(value); setMessage(""); setPreview([]); }} value={source} variant="scrollable"><Tab icon={<AddRoundedIcon />} iconPosition="start" label="Tạo tay" /><Tab icon={<FileUploadRoundedIcon />} iconPosition="start" label="Từ Excel" /><Tab icon={<CloudDownloadRoundedIcon />} iconPosition="start" label="Google Sheets" /></Tabs></Box>
        <DialogContent sx={{ display: "grid", gap: 2, minHeight: 260, overflow: "auto", pt: 3 }}>
          {source === 0 ? <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" } }}><TextField label={`Tên ${classLabel.toLowerCase()}`} required value={manual.name} onChange={(event) => setManual({ ...manual, name: event.target.value })} />{usesGrades ? <TextField label="Khối" required select value={manual.grade} onChange={(event) => setManual({ ...manual, grade: event.target.value })}>{grades.map((grade) => <MenuItem key={grade} value={grade}>Khối {grade}</MenuItem>)}</TextField> : null}<TextField label="Sĩ số dự kiến" type="number" value={manual.studentCount} onChange={(event) => setManual({ ...manual, studentCount: Number(event.target.value) || 0 })} /></Box> : null}
          {source === 1 ? <Paper sx={{ bgcolor: "background.default", borderStyle: "dashed", p: 3, textAlign: "center" }} variant="outlined"><input ref={fileRef} accept=".xlsx,.xls,.csv" hidden onChange={readExcel} type="file" /><FileUploadRoundedIcon color="primary" /><Typography sx={{ fontWeight: 600, mt: 1 }}>Danh sách học sinh: STT, Họ và tên, Ngày sinh, Lớp (Mã HS nếu có)</Typography><Typography color="text.secondary" variant="body2">Lớp và sĩ số được lấy từ cột Lớp. Chỉ tạo lớp: file gồm {usesGrades ? "Tên lớp, Khối, Sĩ số" : "Tên lớp, Sĩ số"}. Để trống Mã HS thì hệ thống tự cấp.</Typography><Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, justifyContent: "center", mt: 2 }}><Button disabled={loading} onClick={() => fileRef.current?.click()} variant="outlined">Chọn file lớp</Button><Button onClick={() => void downloadTemplate()} startIcon={<FileDownloadRoundedIcon />} variant="text">Tải file mẫu</Button></Box></Paper> : null}
          {source === 2 ? <Box sx={{ alignItems: { xs: "stretch", sm: "center" }, display: "flex", flexDirection: { xs: "column", sm: "row" }, gap: 1.5 }}><TextField fullWidth label="Đường dẫn Google Sheets" value={url} onChange={(event) => setUrl(event.target.value)} /><Button disabled={loading || !url.trim()} onClick={readSheet} sx={{ minWidth: 150 }} variant="contained">Đọc dữ liệu</Button></Box> : null}
          {loading ? <PreviewSkeleton /> : null}
          {!loading && message ? (
            <Alert severity={message.toLowerCase().includes("lỗi") || message.toLowerCase().includes("không thể") ? "error" : invalidCount ? "warning" : "success"}>
              {message}
            </Alert>
          ) : null}
          {!loading && source !== 0 && totalDetectedStudents > 0 ? (
            <Paper
              sx={{
                alignItems: { xs: "flex-start", sm: "center" },
                bgcolor: "primary.50",
                border: "1px solid",
                borderColor: "primary.200",
                borderRadius: 2,
                display: "flex",
                flexDirection: { xs: "column", sm: "row" },
                gap: 1.5,
                justifyContent: "space-between",
                p: 1.5,
              }}
              variant="outlined"
            >
              <FormControlLabel
                control={
                  <Checkbox
                    checked={autoImportStudents}
                    color="primary"
                    onChange={(event) => setAutoImportStudents(event.target.checked)}
                  />
                }
                label={
                  <Box>
                    <Typography sx={{ color: "primary.900", fontSize: 13, fontWeight: 600 }}>
                      Đồng thời nạp luôn danh sách {selectedStudents.length} học sinh vào các lớp đã chọn
                    </Typography>
                    <Typography color="text.secondary" variant="caption">
                      Hệ thống tự động liên kết học sinh vào đúng từng lớp, bạn không cần phải tải lên lại ở Bước 3.
                    </Typography>
                  </Box>
                }
              />
              <Chip
                color="primary"
                icon={<CheckCircleRoundedIcon />}
                label={`${selectedStudents.length} học sinh đã chọn`}
                size="small"
                sx={{ fontWeight: 600 }}
              />
            </Paper>
          ) : null}
          {!loading && source !== 0 && preview.length ? (
            <PreviewTable
              detectedGrades={detectedGrades}
              invalidCount={invalidCount}
              onDeselectAll={handleDeselectAll}
              onSelectAllToImportStudents={handleSelectAllToImportStudents}
              onSelectAllValid={handleSelectAllValid}
              onToggleAll={handleToggleAll}
              onToggleRow={handleToggleRow}
              onViewStudents={(row) => setViewingClass(row)}
              rows={preview}
              selectedIndices={selectedIndices}
              sourceName={sourceName}
              usesGrades={usesGrades}
            />
          ) : null}
        </DialogContent>
        <DialogActions sx={{ borderTop: "1px solid", borderColor: "divider", justifyContent: "space-between", px: 3, py: 2 }}>
          <Typography color={canConfirm ? "text.primary" : "text.secondary"} variant="body2" sx={{ fontWeight: 600 }}>
            {source === 0
              ? "Tạo một lớp thủ công"
              : canConfirm
              ? selectedValidClasses.length > 0
                ? `Đã chọn ${selectedValidClasses.length} lớp mới & ${selectedStudents.length} học sinh${invalidCount > 0 ? ` (Bỏ qua ${preview.length - selectedRows.length} lớp không chọn)` : ""}`
                : `Đã chọn nạp ${selectedStudents.length} học sinh vào ${selectedRows.length} lớp đã có trong trường`
              : "Vui lòng chọn ít nhất 1 lớp hoặc học sinh để thực hiện"}
          </Typography>
          <Box sx={{ display: "flex", gap: 1 }}>
            <Button variant="contained" disabled={importing} onClick={onClose}>Hủy</Button>
            <Button
              disabled={!canConfirm || importing}
              onClick={confirm}
              startIcon={importing ? <CircularProgress color="inherit" size={16} /> : <CheckCircleRoundedIcon />}
              variant="contained"
            >
              {importing
                ? "Đang lưu..."
                : selectedValidClasses.length > 0 && selectedStudents.length > 0
                ? `Xác nhận tạo ${selectedValidClasses.length} lớp & nạp ${selectedStudents.length} học sinh`
                : selectedValidClasses.length > 0
                ? `Xác nhận tạo ${selectedValidClasses.length} lớp`
                : selectedStudents.length > 0
                ? `Xác nhận nạp ${selectedStudents.length} học sinh vào ${selectedRows.length} lớp`
                : "Xác nhận lưu"}
            </Button>
          </Box>
        </DialogActions>
      </Dialog>
      {viewingClass ? (
        <ClassStudentsViewerDialog
          classRow={viewingClass}
          onClose={() => setViewingClass(null)}
          onSaveSelection={(updated) => handleUpdateClassStudents(viewingClass.name, updated)}
        />
      ) : null}
    </>
  );
}
