// The screens around a classroom game: waiting room, countdown, notices and the result. Each game gives its look.
import GroupsIcon from "@mui/icons-material/Groups";
import SportsEsportsIcon from "@mui/icons-material/SportsEsports";
import TimerIcon from "@mui/icons-material/Timer";
import Box from "@mui/material/Box";
import { keyframes } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import { useEffect, useState, type ReactNode } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { myTeam } from "@/features/games/climb/student/climb-run";
import { gamePanelSx } from "@/features/games/climb/ui/game-panel";
import { PRACTICE_HINT } from "@/features/games/game-seat";
import type { RoomEndedData, RoomSummary } from "@/features/games/game-types";
import type { RoomViewState } from "@/features/games/room-state";
import { MODES, type ClimbMode } from "@/features/games/teacher/host/host-room";
import { bigText, glassButtonSx, glassLine } from "@/features/games/teacher/host/host-styles";
import { useNow } from "@/features/games/use-now";

export type GameLook = {
  /** "Leo núi": in the labels and under the logo. */
  name: string;
  logo: string;
  /** CSS background of the art behind the cards. */
  backdrop: string;
  rules: readonly { icon: ReactNode; text: string }[];
  /** The player's character: beside the result, and on the waiting screen where it may offer a choice. */
  hero?: ReactNode;
  /** A game with one way to play of its own names it here; otherwise the room's mode is read as the climbing games do. */
  mode?: { name: string; hint: string; group: string };
  /** What the score counts; the climbing games count meters. */
  score?: { mine: string; unit: string; top: string };
  /** For a game whose stage is fixed above the page: notices go over it. */
  overlayZ?: number;
};

const METERS = { mine: "Bạn leo được", unit: "m", top: "leo cao nhất" };
const TOP = 5;
const REVIEW = 3;
const GOLD = "hsl(44, 100%, 62%)";
/** Gold, silver, bronze. */
const MEDALS = [GOLD, "hsl(214, 26%, 82%)", "hsl(26, 74%, 62%)"] as const;
/** Height of each podium step, first place in the middle. */
const STEPS = [88, 60, 44] as const;

const float = keyframes`50% { transform: translateY(-6px); }`;
const rise = keyframes`from { opacity: 0; transform: translateY(14px) scale(.98); }`;
const pop = keyframes`from { opacity: 0; transform: scale(1.5); }`;
const blink = keyframes`0%, 80%, 100% { opacity: .25; } 40% { opacity: 1; }`;
const fade = keyframes`from { opacity: 0; }`;
const grow = keyframes`from { transform: scaleY(0); }`;
const still = { "@media (prefers-reduced-motion: reduce)": { animation: "none" } } as const;

const cardSx = {
  ...gamePanelSx,
  borderRadius: "28px",
  background: "linear-gradient(160deg, rgba(56,84,150,.86), rgba(20,30,70,.9))",
  backdropFilter: "blur(14px) saturate(1.2)",
  WebkitBackdropFilter: "blur(14px) saturate(1.2)",
  boxShadow: "0 2px 0 rgba(255,255,255,.12), 0 10px 0 rgba(10,16,40,.28), 0 34px 70px rgba(10,16,40,.55), inset 0 2px 0 rgba(255,255,255,.34), inset 0 -3px 0 rgba(10,16,40,.3)",
  backgroundImage: "linear-gradient(180deg, rgba(255,255,255,.14), rgba(255,255,255,0) 22%), linear-gradient(160deg, rgba(56,84,150,.86), rgba(20,30,70,.9))",
  width: "min(820px, 100%)",
  p: { xs: 2, md: 3.5 },
  display: "flex",
  flexDirection: "column",
  gap: 2,
  animation: `${rise} 420ms cubic-bezier(.2,.9,.3,1.15) both`,
  ...still,
} as const;
const chipSx = { display: "inline-flex", alignItems: "center", gap: 0.75, px: 1.5, py: 0.5, borderRadius: "999px", border: glassLine, bgcolor: "rgba(255,255,255,.14)", typography: "subtitle2", whiteSpace: "nowrap" } as const;
const oneLine = { minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } as const;

function Backdrop({ look, label, children }: { look: GameLook; label: string; children: ReactNode }) {
  return (
    <Box component="main" aria-label={label} sx={{ position: "absolute", inset: 0, overflowY: "auto", color: "common.white", display: "grid", placeItems: "center", p: 2, animation: `${fade} 280ms ease-out`, ...still, background: `radial-gradient(ellipse at 50% 45%, rgba(10,16,40,0) 35%, rgba(10,16,40,.6)), ${look.backdrop}` }}>
      {children}
    </Box>
  );
}

/** `onStart` only in a teacher's trial match: there the player starts it. */
export function GameLobby({ look, state, room, onLeave, onStart }: { look: GameLook; state: RoomViewState; room: RoomSummary | undefined; onLeave: () => void; onStart?: () => void }) {
  const mode = look.mode ?? MODES[state.settings?.mode as ClimbMode] ?? MODES.SOLO;
  const team = myTeam(state.teams, state.me?.playerId);
  return (
    <Backdrop look={look} label={`Phòng chờ ${look.name}`}>
      <Box sx={cardSx}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 2.5 }}>
          <Box component="img" src={look.logo} alt={look.name} sx={{ height: { xs: 88, md: 124 }, filter: "drop-shadow(0 8px 14px rgba(10,16,40,.45))", animation: `${float} 3.6s ease-in-out infinite`, ...still }} />
          <Box sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 0.75 }}>
            <Typography variant="h2" component="h1" sx={oneLine}>Chào {state.me?.displayName}</Typography>
            <Typography variant="body1" sx={{ ...oneLine, opacity: 0.85 }}>{[room?.className, room?.quizTitle].filter(Boolean).join(" · ")}</Typography>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mt: 0.5 }}>
              <Box sx={chipSx}><SportsEsportsIcon fontSize="small" />{mode.name}</Box>
              {state.settings && <Box sx={chipSx}><TimerIcon fontSize="small" />{state.settings.minutes} phút</Box>}
              <Box sx={chipSx}><GroupsIcon fontSize="small" />{state.lobby?.count ?? 0} bạn đã vào</Box>
            </Box>
          </Box>
          {look.hero && <Box sx={{ flex: "none" }}>{look.hero}</Box>}
        </Box>
        <Box>
          <Typography variant="body1">{mode.hint}</Typography>
          {team && <Typography variant="subtitle1" component="p" sx={{ mt: 0.5, color: GOLD }}>{mode.group} {team.no}: {team.members.map(({ displayName }) => displayName).join(", ")}</Typography>}
        </Box>
        <Box>
          <Typography variant="overline" component="h2" sx={{ opacity: 0.75 }}>Cách chơi</Typography>
          <Box component="ul" sx={{ m: 0, mt: 0.5, p: 0, listStyle: "none", display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 1.25 }}>
            {look.rules.map(({ icon, text }, index) => (
              <Box component="li" key={text} sx={{ display: "flex", alignItems: "center", gap: 1.5, p: 1.25, borderRadius: "16px", border: glassLine, bgcolor: "rgba(255,255,255,.08)", typography: "body2", "&:last-child:nth-of-type(odd)": { gridColumn: "1 / -1" }, boxShadow: "inset 0 1px 0 rgba(255,255,255,.18), 0 4px 10px rgba(10,16,40,.22)", transition: "transform .18s ease-out, background-color .18s ease-out", "&:hover": { transform: "translateY(-2px)", bgcolor: "rgba(255,255,255,.13)" }, animation: `${rise} 380ms ${120 + index * 70}ms ease-out both`, ...still }}>
                <Box aria-hidden sx={{ flex: "none", width: 44, height: 44, borderRadius: "14px", display: "grid", placeItems: "center", color: "rgba(20,30,70,1)", background: `linear-gradient(160deg, hsl(48, 100%, 74%), ${GOLD})`, boxShadow: "inset 0 2px 0 rgba(255,255,255,.6), inset 0 -3px 0 rgba(120,70,0,.28), 0 3px 6px rgba(10,16,40,.3)" }}>{icon}</Box>
                {text}
              </Box>
            ))}
          </Box>
        </Box>
        <Box sx={{ display: "flex", flexWrap: { xs: "wrap", sm: "nowrap" }, alignItems: "center", gap: 2, borderTop: glassLine, pt: 2 }}>
          <Typography role="status" variant="subtitle1" component="p" sx={{ flex: { xs: onStart ? "1 0 100%" : 1, sm: 1 }, display: "flex", alignItems: "center", gap: 1 }}>
            {onStart ? PRACTICE_HINT : "Chờ thầy cô bấm bắt đầu"}
            <Box component="span" aria-hidden sx={{ display: onStart ? "none" : "inline-flex", gap: 0.5 }}>
              {[0, 1, 2].map((dot) => <Box component="span" key={dot} sx={{ width: 7, height: 7, borderRadius: "50%", bgcolor: GOLD, animation: `${blink} 1.4s ${dot * 0.2}s infinite`, ...still }} />)}
            </Box>
          </Typography>
          <ErgButton variant="outlined" onClick={onLeave} sx={glassButtonSx}>Rời phòng</ErgButton>
          {onStart && <ErgButton onClick={onStart}>Bắt đầu chơi thử</ErgButton>}
        </Box>
      </Box>
    </Backdrop>
  );
}

export function GameCountdown({ look, state }: { look: GameLook; state: RoomViewState }) {
  const left = (state.countdownStartsAt ?? 0) - (useNow(100) + state.clockOffsetMs);
  const count = Math.max(1, Math.ceil(left / 1000));
  return (
    <Backdrop look={look} label="Sắp bắt đầu">
      <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
        <Box sx={{ ...gamePanelSx, width: "min(46vh, 340px)", aspectRatio: "1", borderRadius: "50%", border: `6px solid ${GOLD}`, display: "grid", placeItems: "center", boxShadow: "0 24px 60px rgba(10,16,40,.5), inset 0 2px 0 rgba(255,255,255,.3)" }}>
          {/* A new element each second: the number pops in. */}
          <Typography key={count} role="status" component="p" variant="h1" sx={{ fontSize: bigText.countdown, lineHeight: 1, textShadow: "0 6px 0 rgba(10,16,40,.35)", animation: `${pop} 360ms ease-out`, ...still }}>{count}</Typography>
        </Box>
        <Typography variant="h3" component="p" sx={{ ...chipSx, typography: "h3", px: 3, py: 1 }}>Sẵn sàng nhé!</Typography>
      </Box>
    </Backdrop>
  );
}

export type NoticeAction = { label: string; onClick: () => void };

/** One thing to say over the game or its backdrop, with a button and at most one quieter button beside it. */
export function GameNotice({ look, backdrop, title, text, action, secondaryAction }: { look: GameLook; backdrop: boolean; title: string; text: string; action?: NoticeAction; secondaryAction?: NoticeAction }) {
  const card = (
    <Box role="status" sx={{ ...cardSx, width: "auto", minWidth: "min(380px, 100%)", textAlign: "center", alignItems: "center", px: { xs: 3, md: 6 } }}>
      <Typography variant="h2" component="h1">{title}</Typography>
      <Typography variant="body1" sx={{ opacity: 0.9 }}>{text}</Typography>
      {action && (
        <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 1.5, mt: 0.5 }}>
          <ErgButton onClick={action.onClick}>{action.label}</ErgButton>
          {secondaryAction && <ErgButton variant="outlined" onClick={secondaryAction.onClick} sx={glassButtonSx}>{secondaryAction.label}</ErgButton>}
        </Box>
      )}
    </Box>
  );
  if (backdrop) return <Backdrop look={look} label={title}>{card}</Backdrop>;
  return <Box sx={{ position: "absolute", inset: 0, zIndex: look.overlayZ, display: "grid", placeItems: "center", p: 2, bgcolor: "rgba(12,20,44,.6)", backdropFilter: "blur(4px)", color: "common.white" }}>{card}</Box>;
}

export function GameResult({ look, ended, onLeave }: { look: GameLook; ended: RoomEndedData; onLeave: () => void }) {
  const { final, me } = ended;
  const top = final.slice(0, TOP);
  const mine = (playerId: string) => playerId === me?.playerId;
  const score = useCountUp(me?.score ?? 0);
  const words = look.score ?? METERS;
  return (
    <Backdrop look={look} label={`Kết quả ${look.name}`}>
      <Box sx={cardSx}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 2.5 }}>
          <Box sx={{ flex: "none", animation: `${float} 2.8s ease-in-out infinite`, ...still }}>{look.hero}</Box>
          <Box sx={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 1 }}>
            <Typography variant="h1" component="h1" sx={{ "& b": { color: GOLD } }}>{me ? <>{words.mine} <Box component="b" sx={{ fontVariantNumeric: "tabular-nums" }}>{score} {words.unit}</Box></> : "Trò chơi đã kết thúc"}</Typography>
            {me && (
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                <Box sx={chipSx}>Hạng {me.rank} / {final.length}</Box>
                <Box sx={chipSx}>Đúng {me.correctCount}/{me.answeredCount} câu</Box>
              </Box>
            )}
          </Box>
        </Box>
        <Box sx={{ borderTop: glassLine, pt: 2 }}>
          <Typography variant="overline" component="h2" sx={{ opacity: 0.75 }}>Top {top.length} {words.top}</Typography>
          <Box component="ol" sx={{ m: 0, mt: 1, p: 0, listStyle: "none", display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", alignItems: "end", gap: 1.5 }}>
            {top.slice(0, MEDALS.length).map(({ playerId, displayName, score }, place) => (
              // First place stands in the middle.
              <Box component="li" key={playerId} sx={{ order: place === 0 ? 2 : place === 1 ? 1 : 3, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 0.5, textAlign: "center" }}>
                <Typography variant="subtitle1" component="span" sx={{ ...oneLine, maxWidth: "100%", ...(mine(playerId) && { color: GOLD }) }}>{displayName}</Typography>
                <Typography variant="body2" component="span" sx={{ fontVariantNumeric: "tabular-nums", opacity: 0.9 }}>{score ?? 0} {words.unit}</Typography>
                <Box sx={{ width: "100%", height: STEPS[place], borderRadius: "14px 14px 6px 6px", display: "grid", placeItems: "center", color: "rgba(20,30,70,1)", background: `linear-gradient(${MEDALS[place]}, rgba(255,255,255,.2))`, border: mine(playerId) ? `3px solid ${GOLD}` : glassLine, boxShadow: "inset 0 3px 0 rgba(255,255,255,.6), inset 0 -8px 0 rgba(10,16,40,.2), 0 10px 18px rgba(10,16,40,.35)", typography: "h2", transformOrigin: "50% 100%", animation: `${grow} 520ms ${(2 - place) * 180}ms cubic-bezier(.2,.9,.3,1.2) both`, ...still }}>{place + 1}</Box>
              </Box>
            ))}
          </Box>
          {top.length > MEDALS.length && (
            <Box component="ol" start={MEDALS.length + 1} sx={{ m: 0, mt: 1, p: 0, listStyle: "none" }}>
              {top.slice(MEDALS.length).map(({ playerId, displayName, score, rank }) => (
                <Box component="li" key={playerId} sx={{ display: "flex", gap: 1.5, px: 1.5, py: 0.5, borderRadius: "10px", typography: "subtitle1", ...(mine(playerId) && { bgcolor: "rgba(255,255,255,.16)", color: GOLD }) }}>
                  <span>{rank}</span>
                  <Box component="span" sx={{ ...oneLine, flex: 1 }}>{displayName}</Box>
                  <Box component="span" sx={{ fontVariantNumeric: "tabular-nums" }}>{score ?? 0} {words.unit}</Box>
                </Box>
              ))}
            </Box>
          )}
        </Box>
        {me && me.weakQuestions.length > 0 && (
          <Box sx={{ borderTop: glassLine, pt: 2 }}>
            <Typography variant="overline" component="h2" sx={{ opacity: 0.75 }}>Câu cần xem lại</Typography>
            <Box component="ul" sx={{ m: 0, mt: 0.5, p: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 0.75, typography: "body2" }}>
              {me.weakQuestions.slice(0, REVIEW).map(({ questionId, title, index }) => (
                <Box component="li" key={questionId} sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
                  <Box component="span" sx={{ ...chipSx, typography: "caption", py: 0.25 }}>Câu {index + 1}</Box>
                  <Box component="span" sx={oneLine}>{title}</Box>
                </Box>
              ))}
            </Box>
          </Box>
        )}
        <ErgButton onClick={onLeave} sx={{ alignSelf: "flex-end" }}>Về trang trò chơi</ErgButton>
      </Box>
    </Backdrop>
  );
}

/** Counts from zero up to `target` once; straight to it when the system asks for less motion. */
function useCountUp(target: number, ms = 1100) {
  const [calm] = useState(() => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (calm) return undefined;
    const from = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const part = Math.min(1, (now - from) / ms);
      // Fast at first, settling at the end.
      setShown(Math.round(target * (1 - (1 - part) ** 3)));
      if (part < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [calm, target, ms]);
  return calm ? target : shown;
}
