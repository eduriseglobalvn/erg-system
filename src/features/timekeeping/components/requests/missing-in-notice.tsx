import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { ErgButton } from "@/components/erg-mui/erg-actions";

type MissingInNoticeProps = { onPick: (type: "leave" | "business") => void };

/** A missing IN can never be explained (server: MISSING_IN_NOT_EXPLAINABLE); these are the two requests that do fit the day. */
export function MissingInNotice({ onPick }: MissingInNoticeProps) {
  return (
    <Box sx={{ display: "grid", gap: 1, justifyItems: "start" }}>
      <Typography variant="body2">Ngày thiếu giờ vào không giải trình được. Hãy gửi đơn nghỉ phép hoặc đơn công tác cho ngày này.</Typography>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
        <ErgButton onClick={() => onPick("leave")} size="small" variant="outlined">Đơn nghỉ phép</ErgButton>
        <ErgButton onClick={() => onPick("business")} size="small" variant="outlined">Đơn công tác</ErgButton>
      </Box>
    </Box>
  );
}
