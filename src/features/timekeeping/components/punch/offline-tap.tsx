import Typography from "@mui/material/Typography";
import { useState } from "react";
import { toast } from "sonner";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { formatTimeVi } from "@/domain/formatters/format-date";
import { rememberTap } from "../../api/lost-punches";
import type { PunchDirection } from "../../api/timekeeping-types";

/** Offline the punch itself cannot be made: this keeps the time of the tap, so the day can still be explained or corrected. */
export function OfflineTap({ direction }: { direction: PunchDirection }) {
  const [saved, setSaved] = useState("");
  const verb = direction === "OUT" ? "ra" : "vào";
  if (saved) {
    return <Typography role="status" sx={{ textAlign: "center" }} variant="body2">{`Đã ghi lại giờ bấm chấm ${verb} ${saved} trên máy. Có mạng, máy sẽ báo cho Phòng đào tạo. Bạn vẫn cần chấm công lại khi có mạng, hoặc gửi giải trình.`}</Typography>;
  }
  const keep = () => {
    if (rememberTap(direction, undefined, "Không có mạng lúc chấm công")) setSaved(formatTimeVi(new Date()));
    else toast.error("Máy không cho lưu. Hãy chụp màn hình và báo Phòng đào tạo.");
  };
  return <ErgButton onClick={keep} variant="outlined">{`Ghi lại giờ chấm ${verb}`}</ErgButton>;
}
