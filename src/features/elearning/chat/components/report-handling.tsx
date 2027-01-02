import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Radio from "@mui/material/Radio";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { toast } from "sonner";

import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { formatDateTimeVi, formatDateVi } from "@/domain/formatters/format-date";
import type { GraphQlPortal } from "@/lib/graphql-client";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import { chatKeys, handleReport, type ChatReportDetail } from "../api/chat-api";
import { refreshQuery } from "../realtime/refresh-query";
import { offenceLabel, offenceTone, sanctionLabel } from "./admin-report-person";
import { ChatChoice } from "./chat-choice";

const DAYS = [1, 3, 7];
const CHOICES = [
  { action: "DISMISS", label: "Không vi phạm", text: "Đóng báo cáo, không báo cho ai.", button: "Đóng báo cáo" },
  { action: "REMIND", label: "Nhắc nhở", text: "Ẩn tin, gửi lời nhắc cho học sinh.", button: "Nhắc nhở học sinh" },
  { action: "LOCK", label: "Khoá chat có thời hạn", text: "Ẩn tin, học sinh không nhắn được trong phòng lớp và nhóm.", button: "Khoá chat" },
  { action: "LOCK_OPEN", label: "Khoá đến khi mở lại", text: "Ẩn tin. Dùng khi tái phạm nhiều lần.", button: "Khoá đến khi mở lại" },
];

/** Who wrote the reported message, what was done about them before, and what to do now. The suggestion is only picked first. */
export function ReportHandling({ portal, detail, onHandled }: { portal: GraphQlPortal; detail: ChatReportDetail; onHandled: () => void }) {
  const { report, history, actions, homeroomName, suggested, suggestedDays } = detail;
  const queryClient = useQueryClient();
  const [action, setAction] = useState(suggested);
  const [days, setDays] = useState(suggestedDays ?? 1);
  const [note, setNote] = useState("");
  const told = action !== "DISMISS";
  const handle = useMutation({
    meta: { silent: true },
    mutationFn: () => handleReport(portal, { reportId: report.id, action, ...(action === "LOCK" ? { days } : {}), ...(told && note.trim() ? { note: note.trim() } : {}) }),
    onSuccess: () => {
      toast.success(told ? "Đã xử lý và báo cho học sinh." : "Đã đóng báo cáo.");
      onHandled();
    },
    onError: (error) => toast.error(error.message.includes("CHAT_REPORT_HANDLED") ? "Tin này đã có người khác xử lý." : "Chưa xử lý được. Vui lòng thử lại."),
    onSettled: () => {
      refreshQuery(queryClient, chatKeys.reports);
      refreshQuery(queryClient, ["chat", "sanctions"]);
    },
  });
  const sender = report.sender;
  const about = [sender?.classLabel, sender?.schoolName, homeroomName && `Chủ nhiệm: ${homeroomName}`].filter(Boolean).join(" · ");
  const choices = CHOICES.filter((choice) => actions.includes(choice.action));
  const picked = CHOICES.find((choice) => choice.action === action);

  return (
    <Box component="section" aria-label="Xử lý" sx={{ display: "flex", flexDirection: "column", gap: 1.25, p: 2 }}>
      <Box sx={{ alignItems: "flex-start", display: "flex", gap: 1 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography component="h3" sx={{ overflowWrap: "anywhere" }} variant="subtitle1">{sender ? sender.displayName || "Chưa có tên" : "Tài khoản đã xoá"}</Typography>
          {about ? <Typography color="text.secondary" sx={{ overflowWrap: "anywhere" }} variant="body2">{about}</Typography> : null}
        </Box>
        {report.offenceNo ? <ErgStatusChip dot={false} label={offenceLabel(report.offenceNo)} tone={offenceTone(report.offenceNo)} /> : null}
      </Box>
      {history.length ? (
        <Box component="ul" aria-label="Các lần trước" sx={{ bgcolor: t.color.surfaceMuted, borderRadius: `${t.radius.control}px`, listStyle: "none", m: 0, maxHeight: 132, overflowY: "auto", px: 1.5, py: 1 }}>
          {history.map((item) => (
            <Typography component="li" key={item.id} sx={{ overflowWrap: "anywhere" }} variant="body2">
              {`${formatDateVi(item.createdAt)}: ${sanctionLabel(item)} · ${item.reason} (${item.createdByName} xử lý${item.liftedAt ? ", đã mở lại" : ""})`}
            </Typography>
          ))}
        </Box>
      ) : null}
      {report.resolvedAt ? <ErgStatusChip label={`Đã xử lý ${formatDateTimeVi(report.resolvedAt)}`} sx={{ alignSelf: "flex-start" }} tone="success" /> : (
        <>
          <Box aria-label="Cách xử lý" role="radiogroup" sx={{ display: "grid", gap: 1 }}>
            {choices.map((choice) => (
              <ChatChoice
                control={<Radio checked={action === choice.action} name="chat-report-action" onChange={() => setAction(choice.action)} size="small" value={choice.action} />}
                key={choice.action} label={choice.label} on={action === choice.action} suggested={suggested === choice.action && choices.length > 1} text={choice.text}
              >
                {choice.action === "LOCK" && action === "LOCK" ? (
                  <Box aria-label="Số ngày khoá" role="group" sx={{ display: "flex", flexWrap: "wrap", gap: 1, pb: 1.25, pl: 5.25, pr: 1.5 }}>
                    {DAYS.map((value) => (
                      <Chip aria-pressed={days === value} color={days === value ? "primary" : "default"} key={value} label={`${value} ngày`} onClick={() => setDays(value)} variant={days === value ? "filled" : "outlined"} />
                    ))}
                  </Box>
                ) : null}
              </ChatChoice>
            ))}
          </Box>
          {choices.length === 1 && sender?.classLabel ? <Typography color="text.secondary" variant="caption">Chỉ giáo viên chủ nhiệm và quản trị đào tạo nhắc nhở hoặc khoá chat được học sinh.</Typography> : null}
          {told ? <TextField fullWidth label="Lời nhắn cho học sinh (không bắt buộc)" multiline onChange={(event) => setNote(event.target.value)} size="small" slotProps={{ htmlInput: { maxLength: 500 } }} value={note} /> : null}
          <Button disabled={handle.isPending} onClick={() => handle.mutate()} variant="contained">{action === "LOCK" ? `Khoá chat ${days} ngày` : picked?.button}</Button>
          {told ? <Typography color="text.secondary" variant="caption">{portal === "lms" ? "Học sinh nhận thông báo, không thấy ai đã báo cáo." : "Học sinh và giáo viên chủ nhiệm đều nhận thông báo."}</Typography> : null}
        </>
      )}
    </Box>
  );
}
