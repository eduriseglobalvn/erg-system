// Everything a student sees around the cliff: waiting, countdown, paused, offline and the result.
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { myTeam } from "@/features/games/climb/student/climb-run";
import { gamePanelSx } from "@/features/games/climb/ui/game-panel";
import type { RoomEndedData, RoomSummary } from "@/features/games/game-types";
import type { RoomViewState } from "@/features/games/room-state";
import logoUrl from "@/features/games/assets/logos/swing.webp";
import duskUrl from "@/features/games/swing/assets/dusk.webp";
import { MODES, type ClimbMode } from "@/features/games/teacher/host/host-room";
import { bigText, glassButtonSx, glassLine } from "@/features/games/teacher/host/host-styles";
import { useNow } from "@/features/games/use-now";

const TOP = 5;
const REVIEW = 3;

function Backdrop({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Box component="main" aria-label={label} sx={{ position: "absolute", inset: 0, overflowY: "auto", color: "common.white", display: "grid", placeItems: "center", p: 2, background: `url(${duskUrl}) 50% 50% / cover` }}>
      {children}
    </Box>
  );
}

const cardSx = { ...gamePanelSx, width: "min(720px, 100%)", p: { xs: 2, md: 3 }, display: "flex", flexDirection: "column", gap: 1.5 } as const;

const RULES = [
  "Kéo chuột (hoặc đặt ngón tay) lên mỏm đá để bám, thả ra để văng người lên.",
  "Bám chắc rồi mới với tay kia: bấm liên tục sẽ trượt tay và rơi.",
  "Trả lời đúng càng nhiều, cú nhảy đầu càng cao.",
  "Rơi mất 1 tim. Hết 3 tim thì trả lời 3 câu để leo tiếp từ chỗ cũ.",
  "Vách đá không có đỉnh: leo càng cao càng khó, ai cao nhất thắng.",
];

export function SwingLobby({ state, room, onLeave }: { state: RoomViewState; room: RoomSummary | undefined; onLeave: () => void }) {
  const mode = MODES[state.settings?.mode as ClimbMode] ?? MODES.SOLO;
  const team = myTeam(state.teams, state.me?.playerId);
  return (
    <Backdrop label="Phòng chờ Vượt vách">
      <Box sx={cardSx}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
          <Box component="img" src={logoUrl} alt="Vượt vách" sx={{ height: 96 }} />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="h3" component="h1">Chào {state.me?.displayName}</Typography>
            <Typography variant="body2" noWrap>{[room?.className, room?.quizTitle].filter(Boolean).join(" · ")}</Typography>
          </Box>
        </Box>
        <Box sx={{ borderTop: glassLine, pt: 1.5 }}>
          <Typography variant="subtitle1" component="h2">{mode.name}{state.settings ? ` · ${state.settings.minutes} phút` : ""}</Typography>
          <Typography variant="body2">{mode.hint}</Typography>
          {team && <Typography variant="body1" sx={{ mt: 1 }}>{mode.group} {team.no}: {team.members.map(({ displayName }) => displayName).join(", ")}</Typography>}
        </Box>
        <Box component="ul" sx={{ m: 0, pl: 2.5, typography: "body2" }}>{RULES.map((rule) => <li key={rule}>{rule}</li>)}</Box>
        <Box sx={{ display: "flex", alignItems: "center", gap: 2, borderTop: glassLine, pt: 1.5 }}>
          <Typography role="status" variant="body1" sx={{ flex: 1 }}>Chờ thầy cô bấm bắt đầu · {state.lobby?.count ?? 0} bạn đã vào</Typography>
          <ErgButton variant="outlined" onClick={onLeave} sx={glassButtonSx}>Rời phòng</ErgButton>
        </Box>
      </Box>
    </Backdrop>
  );
}

export function SwingCountdown({ state }: { state: RoomViewState }) {
  const left = (state.countdownStartsAt ?? 0) - (useNow(100) + state.clockOffsetMs);
  return (
    <Backdrop label="Sắp bắt đầu">
      <Typography role="status" component="p" variant="h1" sx={{ ...gamePanelSx, px: 8, py: 4, fontSize: bigText.countdown, lineHeight: 1 }}>{Math.max(1, Math.ceil(left / 1000))}</Typography>
    </Backdrop>
  );
}

/** One thing to say over the cliff or the backdrop, with at most one button. */
export function SwingNotice({ backdrop, title, text, action }: { backdrop?: boolean; title: string; text: string; action?: { label: string; onClick: () => void } }) {
  const card = (
    <Box role="status" sx={{ ...cardSx, width: "auto", textAlign: "center", alignItems: "center", px: 5 }}>
      <Typography variant="h3" component="h1">{title}</Typography>
      <Typography variant="body1">{text}</Typography>
      {action && <ErgButton onClick={action.onClick}>{action.label}</ErgButton>}
    </Box>
  );
  return backdrop ? <Backdrop label={title}>{card}</Backdrop> : <Box sx={{ position: "absolute", inset: 0, zIndex: 100002, display: "grid", placeItems: "center", p: 2, bgcolor: "rgba(12,20,44,.6)", color: "common.white" }}>{card}</Box>;
}

export function SwingResult({ ended, onLeave }: { ended: RoomEndedData; onLeave: () => void }) {
  const { final, me } = ended;
  return (
    <Backdrop label="Kết quả Vượt vách">
      <Box sx={cardSx}>
        <Box>
          <Typography variant="h2" component="h1">{me ? `Bạn leo được ${me.score ?? 0} m` : "Trò chơi đã kết thúc"}</Typography>
          {me && <Typography variant="body1">Hạng {me.rank} / {final.length} · đúng {me.correctCount}/{me.answeredCount} câu</Typography>}
        </Box>
        <Box sx={{ borderTop: glassLine, pt: 1.5 }}>
          <Typography variant="h4" component="h2">Top {Math.min(TOP, final.length)} leo cao nhất</Typography>
          <Box component="ol" sx={{ m: 0, p: 0, listStyle: "none" }}>
            {final.slice(0, TOP).map(({ playerId, displayName, score, rank }) => (
              <Box component="li" key={playerId} sx={{ display: "flex", gap: 1.5, px: 1, py: 0.5, borderRadius: "8px", typography: "subtitle1", bgcolor: playerId === me?.playerId ? "rgba(255,255,255,.16)" : undefined }}>
                <span>{rank}</span>
                <Box component="span" sx={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{displayName}</Box>
                <span>{score ?? 0} m</span>
              </Box>
            ))}
          </Box>
        </Box>
        {me && me.weakQuestions.length > 0 && (
          <Box sx={{ borderTop: glassLine, pt: 1.5 }}>
            <Typography variant="h4" component="h2">Câu cần xem lại</Typography>
            <Box component="ul" sx={{ m: 0, pl: 2.5, typography: "body2" }}>{me.weakQuestions.slice(0, REVIEW).map(({ questionId, title }) => <li key={questionId}>{title}</li>)}</Box>
          </Box>
        )}
        <ErgButton onClick={onLeave} sx={{ alignSelf: "flex-end" }}>Về trang trò chơi</ErgButton>
      </Box>
    </Backdrop>
  );
}
