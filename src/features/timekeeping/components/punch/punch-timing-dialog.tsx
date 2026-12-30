import DialogActions from "@mui/material/DialogActions";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgDialog } from "@/components/erg-mui";
import { formatDateVi, viDateToInput } from "@/domain/formatters/format-date";
import { useTimekeepingDay } from "../../api/timekeeping-query";
import { useTimingExplanation } from "../../api/timekeeping-request-query";
import type { PunchResult } from "../../api/timekeeping-types";
import { timingText } from "../requests/request-model";
import { hhmm } from "./punch-format";

/**
 * Opens over the punch result when this punch was a late arrival or an early leave. The minutes come from the day the
 * server worked out, so the school's tolerance applies and a punch within it opens nothing.
 */
export function PunchTimingDialog({ onExplain, result }: { onExplain: (date: string) => void; result: PunchResult }) {
  const [closed, setClosed] = useState(false);
  const punch = result.punch;
  const date = punch?.serverTime ? viDateToInput(formatDateVi(punch.serverTime)) : "";
  const { data: day } = useTimekeepingDay(date || undefined);
  const explained = useTimingExplanation(date || undefined);
  const out = punch?.direction === "OUT";
  const open = explained.openMinutes(day);
  const text = timingText(out ? { late: 0, early: open.early } : { late: open.late, early: 0 });
  if (closed || explained.loading || !date || !text) return null;
  const close = () => setClosed(true);
  const shiftTime = hhmm(out ? day?.shift?.end : day?.shift?.start);
  return (
    <ErgDialog
      actions={(
        <DialogActions>
          <ErgButton onClick={close} variant="text">Để sau</ErgButton>
          <ErgButton onClick={() => onExplain(date)} variant="contained">Giải trình</ErgButton>
        </DialogActions>
      )}
      onClose={close}
      open
      title={text}
    >
      <Typography variant="body2">
        {`${shiftTime ? `Giờ ${out ? "ra" : "vào"} ca là ${shiftTime}, b` : "B"}ạn chấm ${out ? "ra" : "vào"} lúc ${hhmm(punch?.serverTime)}. Lượt chấm đã được ghi nhận. Nếu có lý do, hãy gửi giải trình để quản lý duyệt; được duyệt thì không bị trừ số phút này.`}
      </Typography>
    </ErgDialog>
  );
}
