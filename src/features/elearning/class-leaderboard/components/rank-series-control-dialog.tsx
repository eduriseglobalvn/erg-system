import Typography from "@mui/material/Typography";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgTextField } from "@/components/erg-mui/erg-form";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { controlRankSeries } from "@/features/elearning/class-leaderboard/api/class-leaderboard-api";
import { ApiClientError } from "@/lib/api-client/errors";
import type { GraphQlPortal } from "@/lib/graphql-client";

export type SeriesControl = { action: "CANCEL" | "WIN"; studentId: string; name: string; wins: number; losses: number };

const COPY = {
  CANCEL: { title: "Huỷ chuỗi thăng hạng", done: "Đã huỷ chuỗi thăng hạng.", hint: "Chuỗi kết thúc như một chuỗi thua: học sinh về nửa thanh XP." },
  WIN: { title: "Tính một trận thắng", done: "Đã tính một trận thắng cho chuỗi.", hint: "Chuỗi được cộng một trận thắng; trận thắng thứ hai sẽ lên bậc." },
} as const;

/** The server answers 409 "The series changed to W-L; reload" when the series moved since the screen loaded. */
const isConflict = (error: unknown) => error instanceof ApiClientError && (error.status === 409 || /series changed/i.test(error.message));

/** Teacher: end a student's promotion series or count one win by hand, with a required reason only teachers see. */
export function RankSeriesControlDialog({ portal, classId, control, onClose }: { portal: GraphQlPortal; classId: string; control: SeriesControl | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [reason, setReason] = useState("");
  const copy = control ? COPY[control.action] : COPY.CANCEL;
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["class-leaderboard", portal] });
  const close = () => { setReason(""); onClose(); };
  const send = useMutation({
    meta: { silent: true },
    mutationFn: () => controlRankSeries(portal, { classId, studentId: control?.studentId ?? "", action: control?.action ?? "CANCEL", reason: reason.trim(), expectedWins: control?.wins ?? 0, expectedLosses: control?.losses ?? 0 }),
    onError: async (error) => {
      if (isConflict(error)) { toast.error("Chuỗi vừa thay đổi, đã tải lại"); await refresh(); close(); } else toast.error(error instanceof Error ? error.message : "Không thực hiện được. Thử lại sau.");
    },
    onSuccess: async () => { toast.success(copy.done); await refresh(); close(); },
  });
  return (
    <ErgDialog
      maxWidth="xs"
      onClose={send.isPending ? () => undefined : close}
      open={Boolean(control)}
      title={control ? `${copy.title} · ${control.name}` : ""}
      actions={(
        <>
          <ErgButton variant="text" disabled={send.isPending} onClick={close}>Đóng</ErgButton>
          <ErgButton color={control?.action === "CANCEL" ? "error" : "primary"} loading={send.isPending} disabled={!reason.trim()} onClick={() => send.mutate()}>{copy.title}</ErgButton>
        </>
      )}
    >
      {control ? (
        <>
          <Typography variant="body2" sx={{ color: "text.secondary", mb: 1.5 }}>{`Chuỗi hiện tại ${control.wins}–${control.losses}. ${copy.hint}`}</Typography>
          <ErgTextField label="Lý do (bắt buộc)" multiline minRows={2} value={reason} onChange={(event) => setReason(event.target.value)} helperText="Chỉ giáo viên thấy lý do" disabled={send.isPending} />
        </>
      ) : null}
    </ErgDialog>
  );
}
