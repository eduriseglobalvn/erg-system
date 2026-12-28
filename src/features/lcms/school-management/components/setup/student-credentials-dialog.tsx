import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import FileDownloadRoundedIcon from "@mui/icons-material/FileDownloadRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { useState } from "react";
import {
  credentialsSheetColumns,
  downloadCredentialsWorkbook,
  type CredentialRow,
} from "@/features/lcms/school-management/utils/student-account-credentials";

export type StudentCredentialsResult = {
  /** Accounts that now exist, with the password handed out. */
  rows: CredentialRow[];
  /** One entry per imported row, in import order (null = no new account), for pasting back into the sheet. */
  sheetOrder: Array<{ username: string; password: string } | null>;
  /** Imported rows that already had an account (kept as is). */
  skipped: number;
};

/** Shown after an import; the same list can be downloaded again from the school's students page. */
export function StudentCredentialsDialog({ onClose, result }: { onClose: () => void; result: StudentCredentialsResult }) {
  const [copied, setCopied] = useState(false);

  async function copyForSheet() {
    await navigator.clipboard.writeText(credentialsSheetColumns(result.sheetOrder));
    setCopied(true);
  }

  return (
    <Dialog fullWidth maxWidth="md" onClose={onClose} open>
      <DialogTitle>Đã tạo {result.rows.length} tài khoản học sinh</DialogTitle>
      <DialogContent dividers>
        <Typography color="text.secondary" sx={{ mb: 1.5 }} variant="body2">
          Mọi tài khoản mới dùng chung mật khẩu mặc định. Danh sách này tải lại được bất cứ lúc nào ở trang Người học
          (nút "Tải danh sách tài khoản"); học sinh đã đổi mật khẩu thì giáo viên bấm "Cấp lại mật khẩu" để đưa về mặc
          định. Tải file Excel hoặc sao chép hai cột tên đăng nhập / mật khẩu (đúng thứ tự dòng đã nhập) để dán vào Google
          Sheets.
          {result.skipped > 0 ? ` ${result.skipped} học sinh đã có tài khoản từ trước nên giữ nguyên.` : ""}
        </Typography>
        <Box sx={{ maxHeight: 360, overflow: "auto" }}>
          <Table size="small" stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell>Họ và tên</TableCell>
                <TableCell>Lớp</TableCell>
                <TableCell>Tên đăng nhập</TableCell>
                <TableCell>Mật khẩu</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {result.rows.map((row) => (
                <TableRow key={row.username}>
                  <TableCell>{row.fullName}</TableCell>
                  <TableCell>{row.className}</TableCell>
                  <TableCell>{row.username}</TableCell>
                  <TableCell>{row.password}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} variant="text">Đóng</Button>
        <Button onClick={() => void copyForSheet()} startIcon={<ContentCopyRoundedIcon />} variant="outlined">
          {copied ? "Đã sao chép" : "Sao chép cho Google Sheets"}
        </Button>
        <Button onClick={() => void downloadCredentialsWorkbook(result.rows)} startIcon={<FileDownloadRoundedIcon />} variant="contained">
          Tải file Excel
        </Button>
      </DialogActions>
    </Dialog>
  );
}
