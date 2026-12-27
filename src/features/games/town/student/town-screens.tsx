// Everything a student sees around the board: waiting, countdown, paused, offline and the result.
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import logoUrl from "@/features/games/assets/logos/town.webp";
import { myTeam } from "@/features/games/climb/student/climb-run";
import { gamePanelSx } from "@/features/games/climb/ui/game-panel";
import { PRACTICE_HINT } from "@/features/games/game-seat";
import type { RoomEndedData, RoomSummary } from "@/features/games/game-types";
import type { RoomViewState } from "@/features/games/room-state";
import { bigText, glassButtonSx, glassLine } from "@/features/games/teacher/host/host-styles";
import backdropUrl from "@/features/games/town/assets/backdrop.webp";
import { TOWN_MODES, TOWN_NAME, TOWN_RULES } from "@/features/games/town/ui/town-copy";
import { useNow } from "@/features/games/use-now";

const TOP = 5;
const REVIEW = 3;

function Backdrop({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Box component="main" aria-label={label} sx={{ position: "absolute", inset: 0, overflowY: "auto", color: "common.white", display: "grid", placeItems: "center", p: 2, background: `url(${backdropUrl}) 50% 50% / cover` }}>
      {children}
    </Box>
  );
}

const cardSx = { ...gamePanelSx, width: "min(720px, 100%)", p: { xs: 2, md: 3 }, display: "flex", flexDirection: "column", gap: 1.5 } as const;

export function TownLobby({ state, room, onLeave, onStart }: { state: RoomViewState; room: RoomSummary | undefined; onLeave: () => void; onStart?: () => void }) {
  const mode = TOWN_MODES.TEAM;
  const team = myTeam(state.teams, state.me?.playerId);
  return (
    <Backdrop label={`Phòng chờ ${TOWN_NAME}`}>
      <Box sx={cardSx}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
          <Box component="img" src={logoUrl} alt={TOWN_NAME} sx={{ height: 96, borderRadius: "12px" }} />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="h3" component="h1">Chào {state.me?.displayName}</Typography>
            <Typography variant="body2" noWrap>{[room?.className, room?.quizTitle].filter(Boolean).join(" · ")}</Typography>
          </Box>
        </Box>
        <Box sx={{ borderTop: glassLine, pt: 1.5 }}>
          <Typography variant="subtitle1" component="h2">{mode.name}{state.settings ? ` · ${state.settings.minutes} phút` : ""}</Typography>
          <Typography variant="body2">{mode.hint}</Typography>
          {team && <Typography variant="body1" sx={{ mt: 1 }}>Bàn {team.no}: {team.members.map(({ displayName }) => displayName).join(", ")}</Typography>}
        </Box>
        <Box component="ul" sx={{ m: 0, pl: 2.5, typography: "body2" }}>{TOWN_RULES.map((rule) => <li key={rule}>{rule}</li>)}</Box>
        <Box sx={{ display: "flex", flexWrap: { xs: "wrap", sm: "nowrap" }, alignItems: "center", gap: 2, borderTop: glassLine, pt: 1.5 }}>
          <Typography role="status" variant="body1" sx={{ flex: { xs: onStart ? "1 0 100%" : 1, sm: 1 } }}>{onStart ? PRACTICE_HINT : `Chờ thầy cô bấm bắt đầu · ${state.lobby?.count ?? 0} bạn đã vào`}</Typography>
          <ErgButton variant="outlined" onClick={onLeave} sx={glassButtonSx}>Rời phòng</ErgButton>
          {onStart && <ErgButton onClick={onStart}>Bắt đầu chơi thử</ErgButton>}
        </Box>
      </Box>
    </Backdrop>
  );
}

export function TownCountdown({ state }: { state: RoomViewState }) {
  const left = (state.countdownStartsAt ?? 0) - (useNow(100) + state.clockOffsetMs);
  return (
    <Backdrop label="Sắp bắt đầu">
      <Typography role="status" component="p" variant="h1" sx={{ ...gamePanelSx, px: 8, py: 4, fontSize: bigText.countdown, lineHeight: 1 }}>{Math.max(1, Math.ceil(left / 1000))}</Typography>
    </Backdrop>
  );
}

type NoticeAction = { label: string; onClick: () => void };

/** One thing to say over the board or the backdrop, with a button and at most one quieter button beside it. */
export function TownNotice({ backdrop, title, text, action, secondaryAction }: { backdrop?: boolean; title: string; text: string; action?: NoticeAction; secondaryAction?: NoticeAction }) {
  const card = (
    <Box role="status" sx={{ ...cardSx, width: "auto", textAlign: "center", alignItems: "center", px: 5 }}>
      <Typography variant="h3" component="h1">{title}</Typography>
      <Typography variant="body1">{text}</Typography>
      {action && (
        <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 1.5 }}>
          <ErgButton onClick={action.onClick}>{action.label}</ErgButton>
          {secondaryAction && <ErgButton variant="outlined" onClick={secondaryAction.onClick} sx={glassButtonSx}>{secondaryAction.label}</ErgButton>}
        </Box>
      )}
    </Box>
  );
  return backdrop ? <Backdrop label={title}>{card}</Backdrop> : <Box sx={{ position: "absolute", inset: 0, zIndex: 100002, display: "grid", placeItems: "center", p: 2, bgcolor: "rgba(12,20,44,.6)", color: "common.white" }}>{card}</Box>;
}

export function TownResult({ ended, onLeave }: { ended: RoomEndedData; onLeave: () => void }) {
  const { final, me } = ended;
  return (
    <Backdrop label={`Kết quả ${TOWN_NAME}`}>
      <Box sx={cardSx}>
        <Box>
          <Typography variant="h2" component="h1">{me ? `Bạn có ${(me.score ?? 0).toLocaleString("vi-VN")} xu` : "Trò chơi đã kết thúc"}</Typography>
          {me && <Typography variant="body1">Hạng {me.rank} / {final.length} · đúng {me.correctCount}/{me.answeredCount} câu</Typography>}
        </Box>
        <Box sx={{ borderTop: glassLine, pt: 1.5 }}>
          <Typography variant="h4" component="h2">Top {Math.min(TOP, final.length)} giàu nhất</Typography>
          <Box component="ol" sx={{ m: 0, p: 0, listStyle: "none" }}>
            {final.slice(0, TOP).map(({ playerId, displayName, score, rank }) => (
              <Box component="li" key={playerId} sx={{ display: "flex", gap: 1.5, px: 1, py: 0.5, borderRadius: "8px", typography: "subtitle1", bgcolor: playerId === me?.playerId ? "rgba(255,255,255,.16)" : undefined }}>
                <span>{rank}</span>
                <Box component="span" sx={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{displayName}</Box>
                <span>{(score ?? 0).toLocaleString("vi-VN")} xu</span>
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
