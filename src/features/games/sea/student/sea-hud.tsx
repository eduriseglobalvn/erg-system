// What a player sees over the sea: score, clock, what to do now, the shells in hand and what just landed.
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { gamePanelSx } from "@/features/games/climb/ui/game-panel";
import { formatClock } from "@/features/games/hack/ui/hack-ui";
import { remainingMs, type RoomViewState } from "@/features/games/room-state";
import { FLEET_SHIPS, secondsLeft, shipsAfloat, type SeaView } from "@/features/games/sea/engine/sea-view";
import { SEA_NAME } from "@/features/games/sea/ui/sea-copy";
import { glassLine } from "@/features/games/teacher/host/host-styles";
import { GAME_EXIT_ROOM } from "@/features/games/ui/game-exit";
import { useNow } from "@/features/games/use-now";

/** The clock turns orange for the last seconds. */
const HURRY_MS = 30_000;
const GOLD = "hsl(46, 100%, 62%)";
/** Not `warning.light`: in this theme that is a 12% tint, unreadable on the dark panels. */
const HURRY = "hsl(28, 100%, 64%)";

function Clock({ state }: { state: RoomViewState }) {
  const left = remainingMs(state, useNow(250));
  return <Typography role="timer" aria-label="Thời gian còn lại" variant="h4" component="p" sx={{ fontVariantNumeric: "tabular-nums", color: left < HURRY_MS ? HURRY : undefined }}>{formatClock(left)}</Typography>;
}

/** Seconds until the phase is over, on the room's game clock; it stands still while the room is paused. */
export function PhaseSeconds({ state, deadline }: { state: RoomViewState; deadline: number }) {
  const now = useNow(250);
  if (state.phase !== "RUNNING") return null;
  const left = secondsLeft(deadline, now + state.clockOffsetMs - state.clockZero);
  return <Box component="span" aria-label={`Còn ${left} giây`} sx={{ flex: "none", minWidth: "2.6em", px: 1, borderRadius: "999px", textAlign: "center", fontVariantNumeric: "tabular-nums", color: "rgba(20,30,70,1)", bgcolor: left <= 5 ? HURRY : GOLD }}>{left}s</Box>;
}

/** What the player should do, or wait for, right now. */
export function taskOf(view: SeaView): string {
  const rival = view.target.name || "máy";
  if (view.phase === "ASK") {
    if (view.right === null) return "Trả lời câu hỏi để nạp đạn";
    return view.right ? `Đúng rồi, có ${view.shells} quả đạn! Chờ ${rival} trả lời…` : `Sai rồi, lượt này không có đạn. Chờ ${rival} trả lời…`;
  }
  if (view.phase === "FIRE") {
    if (view.shells > 0) return `Khai hoả! Chọn ô trên biển của ${rival}`;
    return view.right ? "Hết đạn. Chờ các bạn khác bắn xong…" : "Đối thủ đang bắn, giữ vững nhé!";
  }
  return view.phase === "SHOW" ? "Chuẩn bị lượt mới…" : "Đang xếp đội tàu…";
}

function Shells({ count }: { count: number }) {
  return (
    <Box role="img" aria-label={`Còn ${count} quả đạn`} sx={{ display: "flex", gap: 0.75 }}>
      {Array.from({ length: count }, (_, index) => <Box key={index} sx={{ width: 16, height: 26, borderRadius: "8px 8px 3px 3px", background: `linear-gradient(${GOLD}, hsl(28, 92%, 50%))`, border: "2px solid rgba(20,30,70,.8)" }} />)}
    </Box>
  );
}

type SeaHudProps = { state: RoomViewState; view: SeaView; flat: boolean; /** One line about what just landed. */ note: string | null };

export function SeaHud({ state, view, flat, note }: SeaHudProps) {
  const afloat = shipsAfloat(view.mine);
  const armed = view.phase === "FIRE" && view.shells > 0;
  return (
    <>
      <Box sx={{ ...gamePanelSx, position: "absolute", left: 16, top: 16, px: 2, py: 1.25, minWidth: 190 }}>
        <Typography variant="caption" component="p">{SEA_NAME}{flat ? " · bản 2D" : ""} · lượt {view.turn}</Typography>
        <Typography variant="h4" component="p" aria-label={`${view.score} điểm`} sx={{ fontVariantNumeric: "tabular-nums" }}>{view.score} điểm</Typography>
        <Typography variant="caption" component="p">Chuỗi đúng {view.streak}{view.streak >= 2 ? " · đúng tiếp được 3 quả đạn" : ""}</Typography>
      </Box>
      <Box sx={{ ...gamePanelSx, position: "absolute", right: GAME_EXIT_ROOM, top: 16, px: 2, py: 1, textAlign: "right" }}>
        <Clock state={state} />
        {state.leaderboard?.me && <Typography variant="caption" component="p">Hạng {state.leaderboard.me.rank} của lớp</Typography>}
      </Box>

      <Typography role="status" variant="subtitle1" component="p" sx={{ ...gamePanelSx, position: "absolute", left: "50%", top: 16, transform: "translateX(-50%)", display: "flex", alignItems: "center", gap: 1.5, px: 2.5, py: 0.75, maxWidth: "min(56vw, 820px)", ...(armed && { borderColor: GOLD }) }}>
        {taskOf(view)}
        {view.phase !== "" && <PhaseSeconds state={state} deadline={view.deadline} />}
      </Typography>

      <Box component="section" aria-label="Tình hình hai đội tàu" sx={{ ...gamePanelSx, position: "absolute", left: 16, bottom: 16, px: 1.75, py: 1, minWidth: 230 }}>
        <Typography variant="body2" component="p">Tàu của bạn còn nổi: <b>{afloat}/{FLEET_SHIPS}</b></Typography>
        <Typography variant="body2" component="p" sx={{ borderTop: glassLine, mt: 0.5, pt: 0.5 }}>Tàu {view.target.name || "máy"} đã chìm: <b>{view.target.sunk.length}/{FLEET_SHIPS}</b>{view.target.online ? "" : " · đang vắng"}</Typography>
        {view.hunter && view.hunter !== view.target.name && <Typography variant="caption" component="p">Người bắn bạn: {view.hunter}</Typography>}
      </Box>

      <Box sx={{ position: "absolute", left: "50%", bottom: 16, transform: "translateX(-50%)", display: "flex", flexDirection: "column", alignItems: "center", gap: 0.75, maxWidth: "min(52vw, 760px)" }}>
        {armed && (
          <Box sx={{ ...gamePanelSx, display: "flex", alignItems: "center", gap: 1.5, px: 2, py: 0.75 }}>
            <Shells count={view.shells} />
            <Typography variant="body2" component="span">Bấm vào ô để bắn · phím mũi tên chọn ô, Enter bắn</Typography>
          </Box>
        )}
        {/* Read out by screen readers each time shells land. */}
        <Typography role="status" aria-live="polite" variant="subtitle1" component="p" sx={{ ...gamePanelSx, px: 2.5, py: 0.5, textAlign: "center", visibility: note ? "visible" : "hidden" }}>{note ?? "…"}</Typography>
      </Box>
    </>
  );
}
