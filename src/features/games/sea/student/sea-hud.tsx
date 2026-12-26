// What a player sees over the sea: score, clock, what to do now, the shells in hand and what just landed.
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { gamePanelSx } from "@/features/games/climb/ui/game-panel";
import { formatClock } from "@/features/games/hack/ui/hack-ui";
import { remainingMs, type RoomViewState } from "@/features/games/room-state";
import { LEVELS, levelOf, type SeaTool } from "@/features/games/sea/engine/sea-levels";
import { isDown, mineBoard, secondsLeft, shipsAfloat, type SeaRival, type SeaView } from "@/features/games/sea/engine/sea-view";
import { PetBubble } from "@/features/games/sea/student/pet-talk";
import { PetFace } from "@/features/games/sea/student/sea-pets";
import { SeaRivals } from "@/features/games/sea/student/sea-rivals";
import { SEA_NAME } from "@/features/games/sea/ui/sea-copy";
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
export function taskOf(view: SeaView, target: SeaRival): string {
  const others = view.rivals.length > 1 ? "các bạn khác" : target.name || "máy";
  if (view.phase === "PLACE") return view.ready ? "Đội tàu đã sẵn sàng" : "Xếp đội tàu của bạn";
  if (view.phase === "ASK") {
    if (view.right === null) return "Trả lời câu hỏi để nạp đạn";
    return view.right ? `Đúng rồi, có ${view.shells} quả đạn! Chờ ${others} trả lời…` : `Sai rồi, lượt này không có đạn. Chờ ${others} trả lời…`;
  }
  if (view.phase === "FIRE") {
    if (view.shells > 0) return view.rivals.length > 1 ? `Khai hoả! Đang ngắm biển của ${target.name}` : `Khai hoả! Chọn ô trên biển của ${others}`;
    return view.right ? "Hết đạn. Chờ các bạn khác bắn xong…" : "Đối thủ đang bắn, giữ vững nhé!";
  }
  return view.phase === "SHOW" ? (view.turnsLeft === 1 || view.rivals.some(isDown) || shipsAfloat(mineBoard(view)) === 0 ? "Sắp qua màn mới…" : "Chuẩn bị lượt mới…") : "Đang ra khơi…";
}

function Shells({ count }: { count: number }) {
  return (
    <Box role="img" aria-label={`Còn ${count} quả đạn`} sx={{ display: "flex", gap: 0.75 }}>
      {Array.from({ length: count }, (_, index) => <Box key={index} sx={{ width: 16, height: 26, borderRadius: "8px 8px 3px 3px", background: `linear-gradient(${GOLD}, hsl(28, 92%, 50%))`, border: "2px solid rgba(20,30,70,.8)" }} />)}
    </Box>
  );
}

const TOOLS = [
  { tool: "radar", name: "Radar 3×3", key: "Q", left: ({ radars }: SeaView) => radars },
  { tool: "big", name: "Đạn lớn 2×2", key: "E", left: ({ bigShells }: SeaView) => bigShells },
] as const;

/** What the level gives besides ordinary shells: pressed, the next click on the sea uses it. */
function Tools({ view, tool, onTool }: { view: SeaView; tool: SeaTool; onTool: (tool: SeaTool) => void }) {
  return TOOLS.filter(({ left }) => left(view) > 0).map(({ tool: one, name, key, left }) => (
    <ButtonBase key={one} aria-pressed={tool === one} aria-label={`${name}, còn ${left(view)}, phím ${key}`} onClick={() => onTool(tool === one ? "shell" : one)} sx={{ typography: "subtitle2", px: 1.5, py: 0.5, borderRadius: "999px", border: `2px solid ${GOLD}`, whiteSpace: "nowrap", ...(tool === one ? { bgcolor: GOLD, color: "rgba(20,30,70,1)" } : { color: GOLD }), "&.Mui-focusVisible": { outline: "3px solid white" } }}>
      {name} · {left(view)} <Box component="span" sx={{ ml: 0.75, opacity: 0.75 }}>[{key}]</Box>
    </ButtonBase>
  ));
}

const HINTS = { radar: "Bấm vào vùng muốn soi, không tốn đạn", big: "Bấm vào vùng muốn bắn, 4 ô một lúc" };

type SeaHudProps = { state: RoomViewState; view: SeaView; target: SeaRival; flat: boolean; /** One line about what just landed. */ note: string | null; talk: { mine: string | null; rival: { id: string; words: string } | null }; tool: SeaTool; onTool: (tool: SeaTool) => void; onChoose: (id: string) => void };

export function SeaHud({ state, view, target, flat, note, talk, tool, onTool, onChoose }: SeaHudProps) {
  const afloat = shipsAfloat(mineBoard(view));
  const armed = view.phase === "FIRE" && view.shells > 0;
  const many = view.rivals.length > 1;
  return (
    <>
      <Box sx={{ ...gamePanelSx, position: "absolute", left: 16, top: 16, px: 2, py: 1, minWidth: 190 }}>
        <Typography variant="caption" component="p">Màn {view.level}/{LEVELS.length} · {levelOf(view.level).name}{flat ? " · 2D" : ""}</Typography>
        <Typography variant="h4" component="p" aria-label={`${view.score} điểm`} sx={{ fontVariantNumeric: "tabular-nums" }}>{view.score} điểm</Typography>
        <Typography variant="caption" component="p">{view.phase === "PLACE" ? SEA_NAME : view.turnsLeft > 1 ? `Còn ${view.turnsLeft} lượt là qua màn` : view.turnsLeft === 1 ? "Lượt cuối của màn này" : "Trận cuối, chơi tới hết giờ"}</Typography>
      </Box>
      <Box sx={{ ...gamePanelSx, position: "absolute", right: GAME_EXIT_ROOM, top: 16, px: 2, py: 1, textAlign: "right" }}>
        <Clock state={state} />
        {state.leaderboard?.me && <Typography variant="caption" component="p">Hạng {state.leaderboard.me.rank} của lớp</Typography>}
      </Box>

      <Typography role="status" variant="subtitle1" component="p" sx={{ ...gamePanelSx, position: "absolute", left: "50%", top: 16, transform: "translateX(-50%)", display: "flex", alignItems: "center", gap: 1.5, px: 2.5, py: 0.75, maxWidth: "min(50vw, 820px)", ...(armed && { borderColor: GOLD }) }}>
        {taskOf(view, target)}
        {view.phase !== "" && <PhaseSeconds state={state} deadline={view.deadline} />}
      </Typography>

      {view.phase !== "PLACE" && (
        <Box sx={{ position: "absolute", left: 16, right: 16, bottom: 14, display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 1.5 }}>
          <Box component="section" aria-label="Đội tàu của bạn" sx={{ ...gamePanelSx, position: "relative", flex: "none", display: "flex", alignItems: "center", gap: 1, p: 1, pr: 1.75 }}>
            {talk.mine && <PetBubble words={talk.mine} />}
            <PetFace look={view.pet} size={54} />
            <Box>
              <Typography variant="body2" component="p">Tàu còn nổi <b>{afloat}/{view.sizes.length}</b></Typography>
              <Typography variant="caption" component="p">Chuỗi đúng {view.streak}</Typography>
            </Box>
          </Box>
          <Box sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 0.75 }}>
            {armed && (
              <Box sx={{ ...gamePanelSx, display: "flex", alignItems: "center", gap: 1.5, px: 2, py: 0.5 }}>
                <Shells count={view.shells} />
                <Typography variant="body2" component="span">{tool !== "shell" ? HINTS[tool] : many ? `Bấm ô để bắn · phím 1-${view.rivals.length} đổi đối thủ` : "Bấm vào ô để bắn · phím mũi tên chọn ô, Enter bắn"}</Typography>
                <Tools view={view} tool={tool} onTool={onTool} />
              </Box>
            )}
            {/* Read out by screen readers each time shells land. */}
            <Typography role="status" aria-live="polite" variant={many ? "body2" : "subtitle1"} component="p" sx={{ ...gamePanelSx, px: 2, py: 0.5, textAlign: "center", visibility: note ? "visible" : "hidden" }}>{note ?? "…"}</Typography>
          </Box>
          <SeaRivals view={view} target={target} talk={talk.rival} onChoose={onChoose} />
        </Box>
      )}
    </>
  );
}
