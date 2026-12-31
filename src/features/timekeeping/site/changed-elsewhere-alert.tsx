import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";

/** Someone saved the school or its place meanwhile. What was typed stays until the new data is asked for. */
export function ChangedElsewhereAlert({ onReload }: { onReload: () => void }) {
  return <Alert action={<Button onClick={onReload} variant="text">Tải dữ liệu mới</Button>} severity="warning">Thông tin trường (có thể là vị trí) vừa được đổi ở nơi khác. Tải dữ liệu mới rồi sửa lại; những gì bạn đang gõ sẽ được thay.</Alert>;
}
