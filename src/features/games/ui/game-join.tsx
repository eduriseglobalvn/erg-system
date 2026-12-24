// The student's games page, before any game is chosen: it belongs to no game, so it wears the LMS look, not a game's.
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { BackToWorkspaceBar } from "@/app/pages/shared/back-to-workspace-bar";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgTextField } from "@/components/erg-mui/erg-form";

const CODE_LENGTH = 4;

export type GameJoinProps = {
  studentName?: string | null;
  /** The room a teacher has open for this student's class; null while there is none. */
  openRoom?: { game: string; logo?: string; quizTitle: string; onEnter: () => void } | null;
  busy?: boolean;
  /** Message of the last refused code; stays on the page. */
  error?: string | null;
  homeHref: string;
  onSubmit: (code: string) => void;
};

export function GameJoin({ studentName, openRoom, busy, error, homeHref, onSubmit }: GameJoinProps) {
  const [code, setCode] = useState("");
  const ready = code.length === CODE_LENGTH;
  const submit = () => { if (ready && !busy) onSubmit(code); };

  return (
    <Box component="main" sx={{ minHeight: "100dvh", display: "flex", flexDirection: "column", bgcolor: "background.default" }}>
      <BackToWorkspaceBar href={homeHref} />
      <Box sx={{ flex: 1, display: "grid", placeItems: "center", p: 2 }}>
        <Paper variant="outlined" sx={{ width: "100%", maxWidth: 520, p: 3, display: "grid", gap: 2 }}>
          <Box>
            <Typography variant="h5" component="h1">Trò chơi trên lớp</Typography>
            <Typography variant="body2" color="text.secondary">
              {studentName ? `Chào ${studentName}. ` : ""}Trò chơi chỉ mở khi thầy cô mở phòng cho lớp em.
            </Typography>
          </Box>
  
          {openRoom ? (
            <Box role="status" sx={{ border: 1, borderColor: "primary.main", borderRadius: 1.5, p: 2, display: "grid", gap: 1.5 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                {openRoom.logo ? <Box component="img" src={openRoom.logo} alt="" sx={{ height: 64, flexShrink: 0 }} /> : null}
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="caption" color="text.secondary" component="p">Thầy cô đang mở phòng</Typography>
                  <Typography variant="subtitle1" component="p">{openRoom.game}</Typography>
                  <Typography variant="body2" color="text.secondary" noWrap>{openRoom.quizTitle}</Typography>
                </Box>
              </Box>
              <ErgButton size="large" fullWidth onClick={openRoom.onEnter}>Vào chơi ngay</ErgButton>
            </Box>
          ) : (
            <Typography role="status" variant="body2" color="text.secondary" sx={{ border: 1, borderColor: "divider", borderRadius: 1.5, p: 2 }}>
              Chưa có phòng nào đang mở cho lớp em. Khi thầy cô mở phòng, nút vào chơi sẽ hiện ở đây.
            </Typography>
          )}
  
          <Divider><Typography variant="caption" color="text.secondary">hoặc nhập mã phòng</Typography></Divider>
          <Box sx={{ display: "flex", gap: 1.5, alignItems: "flex-start" }}>
            <ErgTextField
              label="Mã phòng (4 số)"
              value={code}
              error={Boolean(error)}
              helperText={error ?? "Mã thầy cô chiếu trên bảng."}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, CODE_LENGTH))}
              onKeyDown={(event) => { if (event.key === "Enter") submit(); }}
              slotProps={{ htmlInput: { inputMode: "numeric", pattern: "[0-9]*", autoComplete: "one-time-code", maxLength: CODE_LENGTH } }}
            />
            <ErgButton variant={openRoom ? "outlined" : "contained"} size="large" disabled={!ready} loading={busy} onClick={submit} sx={{ flexShrink: 0 }}>Vào phòng</ErgButton>
          </Box>
        </Paper>
      </Box>
    </Box>
  );
}
