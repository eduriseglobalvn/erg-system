import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";

import type { ClassStats, HackAttack, LeaderboardData, RoomStatus } from "@/features/games/game-types";
import { AttackMap } from "@/features/games/hack/ui/attack-map";
import { hk } from "@/features/games/hack/hack-tokens";
import { formatClock, formatNumber, HackScreen, Panel, toHandle } from "@/features/games/hack/ui/hack-ui";
import { HostBar } from "@/features/games/teacher/host-bar";
import { useNow } from "@/features/games/use-now";
import { prefersReducedMotion } from "@/lib/platform";

const c = hk.color;
const WORST_SHOWN = 2;
const FEED_SHOWN = 4;
const BOARD_ROWS = 8;

type LiveViewProps = {
  roomCode: string;
  teacherLabel: string;
  phase: RoomStatus;
  getRemainingMs: () => number;
  /** ms until the first question while COUNTDOWN. */
  getCountdownMs: () => number;
  leaderboard: LeaderboardData | null;
  /** The latest attacks, drawn on the map. */
  attacks: (HackAttack & { seq: number })[];
  feed: { at: string; text: string; tone: string }[];
  /** Game clock of a feed line (mm:ss left), or null. */
  feedClock: (at: string) => string | null;
  stats: ClassStats | null;
  /** room.rules.allowHack: the "vụ tấn công thành công" tile only exists when attacks are on. */
  allowHack: boolean;
  busy: boolean;
  onPause: () => void;
  onResume: () => void;
  onEnd: () => void;
};

const feedTone = (tone: string) => (tone === "block" ? c.cyan : tone === "hack" ? c.pink : c.yellow);

function Clock({ getRemainingMs, paused }: { getRemainingMs: () => number; paused: boolean }) {
  useNow(250);
  return <Box sx={{ padding: "8px 24px", fontSize: hk.fs[34], fontWeight: hk.font.weightBold, color: paused ? c.yellow : c.white }}>{formatClock(getRemainingMs())}</Box>;
}

function Countdown({ getCountdownMs }: { getCountdownMs: () => number }) {
  useNow(250);
  return <Box sx={{ alignSelf: "center", padding: "0 18px", color: c.yellow }}>BẮT ĐẦU SAU {Math.max(0, Math.ceil(getCountdownMs() / 1000))}</Box>;
}

function BarRow({ rank, name, total, max, first }: { rank: number; name: string; total: number; max: number; first: boolean }) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: "10px", fontSize: hk.fs[16], fontWeight: hk.font.weightBold, color: first ? c.yellow : c.text }}>
      <Box sx={{ width: "24px" }}>{String(rank).padStart(2, "0")}</Box>
      <Box sx={{ width: "132px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</Box>
      <Box sx={{ flex: 1, height: "14px" }} aria-hidden="true">
        <Box sx={{ width: `${max > 0 ? (total * 100) / max : 0}%`, height: "100%", bgcolor: first ? c.yellow : c.green, transition: "width 400ms ease-out", "@media (prefers-reduced-motion: reduce)": { transition: "none" } }} />
      </Box>
      <Box sx={{ width: "64px", textAlign: "right" }}>{formatNumber(total)}</Box>
    </Box>
  );
}

function ControlButton({ children, onClick, disabled, color }: { children: string; onClick: () => void; disabled?: boolean; color?: string }) {
  return (
    <ButtonBase type="button" onClick={onClick} disabled={disabled} sx={{ padding: "0 18px", borderLeft: `1px solid ${c.border}`, color: color ?? c.text, fontFamily: "inherit", fontSize: hk.fs[14], fontWeight: hk.font.weightBold, "&.Mui-focusVisible": { outline: `2px solid ${c.white}`, outlineOffset: "-2px" } }}>
      {children}
    </ButtonBase>
  );
}

function Stat({ value, label, color }: { value: string; label: string; color: string }) {
  return (
    <Box>
      <Box sx={{ fontSize: hk.fs[26], fontWeight: hk.font.weightBold, color }}>{value}</Box>
      <Box sx={{ color: c.dim, fontSize: hk.fs[12] }}>{label}</Box>
    </Box>
  );
}

/** GV 3 · Màn chiếu: the attack map and the live board, for COUNTDOWN, RUNNING, PAUSED and ENDING. */
export function LiveView({ roomCode, teacherLabel, phase, getRemainingMs, getCountdownMs, leaderboard, attacks, feed, feedClock, stats, allowHack, busy, onPause, onResume, onEnd }: LiveViewProps) {
  const top = (leaderboard?.top ?? []).slice(0, BOARD_ROWS);
  const max = Math.max(0, ...top.map((entry) => entry.total));
  const worst = (stats?.perQuestion ?? []).filter((q) => q.wrongPlayers > 0).sort((a, b) => b.wrongPlayers - a.wrongPlayers).slice(0, WORST_SHOWN);
  const paused = phase === "PAUSED";
  const online = stats?.playersOnline ?? 0;

  return (
    <HackScreen phone={false} label="Màn chiếu giáo viên">
      <HostBar cells={[`${teacherLabel} · PHÒNG ${roomCode}`, `${online} MÁY ĐANG CHẠY`, stats ? `TỈ LỆ ĐÚNG CẢ LỚP ${Math.round(stats.accuracy * 100)}%` : "CHƯA CÓ LƯỢT TRẢ LỜI"]}>
        {phase === "COUNTDOWN" ? <Countdown getCountdownMs={getCountdownMs} /> : null}
        {phase === "RUNNING" || paused ? <ControlButton disabled={busy} onClick={paused ? onResume : onPause}>{paused ? "TIẾP TỤC" : "TẠM DỪNG"}</ControlButton> : null}
        {phase === "ENDING" ? null : <ControlButton disabled={busy} onClick={onEnd} color={c.pink}>[X] KẾT THÚC SỚM</ControlButton>}
        <Clock getRemainingMs={getRemainingMs} paused={paused} />
      </HostBar>
      <Box sx={{ position: "relative", flex: 1, display: "flex", gap: "20px", padding: "20px 24px 24px", minHeight: 0 }}>
        <Panel sx={{ flex: 1, display: "flex", flexDirection: "column", gap: "10px", padding: "16px 20px", minWidth: 0, minHeight: 0 }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", color: c.dim, fontSize: hk.fs[12], fontWeight: hk.font.weightBold }}>
            <span>BẢN ĐỒ TẤN CÔNG · PHIÊN GIẢ LẬP</span>
            <span><Box component="span" sx={{ color: c.red }}>━ đang tấn công</Box>{"  "}<Box component="span" sx={{ color: c.yellow }}>━ lấy được dữ liệu</Box>{"  "}<Box component="span" sx={{ color: c.cyan }}>━ bị chặn</Box></span>
          </Box>
          <Box sx={{ flex: 1, minHeight: 0 }}>
            <AttackMap machines={leaderboard?.hack ?? []} attacks={attacks} calm={prefersReducedMotion()} />
          </Box>
          <Box role="log" aria-label="Tin trên mạng" sx={{ borderTop: `1px solid ${c.border}`, paddingTop: "10px", fontSize: hk.fs[14], lineHeight: 1.8, minHeight: `${FEED_SHOWN * 1.8}em` }}>
            {feed.slice(0, FEED_SHOWN).map((item, index) => (
              <Box key={`${item.at}-${index}`} sx={{ color: feedTone(item.tone) }}>{feedClock(item.at) ?? ""} {item.text}</Box>
            ))}
          </Box>
        </Panel>
        <Box sx={{ width: "430px", display: "flex", flexDirection: "column", gap: "16px", flexShrink: 0, minHeight: 0 }}>
          <Panel sx={{ flex: 1, display: "flex", flexDirection: "column", gap: "10px", padding: "16px 20px", minHeight: 0, overflow: "hidden" }}>
            <Box sx={{ color: c.dim, fontSize: hk.fs[12], fontWeight: hk.font.weightBold }}>BẢNG XẾP HẠNG TRỰC TIẾP · DỮ LIỆU (MB)</Box>
            {leaderboard?.teams?.map((team, index) => (
              <Box key={team.no} sx={{ display: "flex", justifyContent: "space-between", border: `1px solid ${index === 0 ? c.cyan : c.border}`, borderRadius: `${hk.radius.panel}px`, padding: "6px 12px", fontSize: hk.fs[16], fontWeight: hk.font.weightBold }}>
                <span>ĐỘI {team.no}</span><Box component="span" sx={{ color: c.yellow }}>{formatNumber(team.total)}</Box>
              </Box>
            ))}
            {top.length === 0 ? <Box sx={{ color: c.dim, fontSize: hk.fs[14] }}>Chưa có ai lấy được dữ liệu.</Box> : null}
            {top.map((entry) => <BarRow key={entry.playerId} rank={entry.rank} name={toHandle(entry.displayName)} total={entry.total} max={max} first={entry.rank === 1} />)}
          </Panel>
          <Panel sx={{ display: "flex", flexDirection: "column", gap: "8px", padding: "14px 18px", borderColor: c.weakBorder, bgcolor: c.weakPanel }}>
            <Box sx={{ color: c.pink, fontSize: hk.fs[12], fontWeight: hk.font.weightBold }}>CÂU CẢ LỚP SAI NHIỀU NHẤT</Box>
            {worst.length === 0 ? <Box sx={{ color: c.dim, fontSize: hk.fs[13] }}>Chưa có câu nào bị sai nhiều.</Box> : null}
            {worst.map((question) => (
              <Box key={question.questionId} sx={{ fontSize: hk.fs[14], fontWeight: hk.font.weightBold, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                <Box component="span" sx={{ color: c.pink }}>{question.wrongPlayers}/{stats?.playerCount ?? 0} máy sai</Box> · {question.title}
              </Box>
            ))}
          </Panel>
          <Panel sx={{ display: "grid", gridTemplateColumns: `repeat(${allowHack ? 2 : 1}, minmax(0, 1fr))`, gap: "8px", padding: "12px 18px", textAlign: "center" }}>
            <Stat value={formatNumber(stats?.answeredTotal ?? 0)} label="lượt trả lời" color={c.white} />
            {allowHack ? <Stat value={formatNumber(stats?.hackWins ?? 0)} label="vụ tấn công thành công" color={c.green} /> : null}
          </Panel>
        </Box>
      </Box>
    </HackScreen>
  );
}
