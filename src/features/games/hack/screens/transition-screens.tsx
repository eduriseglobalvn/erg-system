import Box from "@mui/material/Box";

import type { PlayerState } from "@/features/games/game-types";
import { hk } from "@/features/games/hack/hack-tokens";
import { HackButton, HackScreen, MONO, Panel, formatNumber, glow } from "@/features/games/hack/ui/hack-ui";
import { REALTIME_MAX_RETRIES } from "@/lib/realtime/realtime-client";
import { useNow } from "@/features/games/use-now";

const c = hk.color;

/** The three seconds between the teacher's start and the first question. */
export function CountdownScreen({ phone, startsAt, clockOffsetMs, questionCount, durationMinutes }: { phone: boolean; startsAt: number | null; clockOffsetMs: number; questionCount?: number; durationMinutes?: number }) {
  const now = useNow(200);
  const left = startsAt === null ? 3 : Math.min(3, Math.max(1, Math.ceil((startsAt - (now + clockOffsetMs)) / 1000)));
  const size = phone ? 200 : 260;
  return (
    <HackScreen phone={phone} center label="Đếm ngược" sx={{ gap: phone ? "14px" : "18px", padding: "0 14px" }}>
      <Box sx={{ fontSize: phone ? hk.fs[20] : hk.fs[34], fontWeight: hk.font.weightBold, color: c.white, textAlign: "center" }}>Giáo viên đã bắt đầu!</Box>
      <Box role="timer" aria-live="polite" sx={{ ...MONO, width: size, height: size, display: "grid", placeItems: "center", borderRadius: "50%", border: `4px solid ${c.green}`, bgcolor: c.panel, boxShadow: glow(c.green, 40), color: c.green, fontSize: phone ? hk.fs[120] : hk.fs[160], fontWeight: hk.font.weightBold, lineHeight: 1 }}>{left}</Box>
      <Box sx={{ color: c.dim, fontSize: phone ? hk.fs[14] : hk.fs[18], textAlign: "center" }}>
        {questionCount ? `${questionCount} câu hỏi` : "Sẵn sàng"}{durationMinutes ? ` · ${durationMinutes} phút` : ""} · mỗi bạn làm theo tốc độ của mình
      </Box>
    </HackScreen>
  );
}

/** The connection dropped: amber, nothing to answer; the server keeps the vault. */
export function ReconnectScreen({ phone, attempt, failed, droppedClock, me, onRetry, onLeave }: { phone: boolean; attempt: number; failed: boolean; droppedClock: string | null; me: PlayerState | null; onRetry: () => void; onLeave: () => void }) {
  return (
    <HackScreen phone={phone} amber center label="Mất kết nối" sx={{ gap: "14px", padding: "0 14px" }}>
      <Box role="status" sx={{ fontSize: phone ? hk.fs[26] : hk.fs[44], fontWeight: hk.font.weightBold, color: c.yellow, textAlign: "center", textShadow: glow(c.yellow, 18) }}>{failed ? "Chưa kết nối lại được" : "Đang kết nối lại…"}</Box>
      <Box sx={{ width: "100%", maxWidth: "640px", boxSizing: "border-box", padding: phone ? "14px" : "18px 22px", bgcolor: c.amberPanel, border: `1px solid ${c.amberBorder}`, borderRadius: `${hk.radius.panel}px`, fontSize: phone ? hk.fs[14] : hk.fs[16], lineHeight: 1.8 }}>
        {droppedClock ? <Box>Rớt mạng lúc đồng hồ còn <Box component="span" sx={{ ...MONO, color: c.yellow }}>{droppedClock}</Box>.</Box> : null}
        <Box>{failed ? `Đã thử ${REALTIME_MAX_RETRIES} lần.` : `Đang thử lần ${Math.max(1, attempt)}/${REALTIME_MAX_RETRIES}.`}</Box>
        {me ? <Box>Két của bạn vẫn còn <Box component="span" sx={{ ...MONO, color: c.yellow, fontWeight: hk.font.weightBold }}>{formatNumber(me.coins)}</Box> điểm trên máy chủ.</Box> : null}
        <Box sx={{ color: c.amberSoft }}>Đồng hồ chung vẫn chạy. Kết nối lại được thì bạn chơi tiếp câu đang dở.</Box>
      </Box>
      <Box sx={{ display: "flex", flexDirection: phone ? "column" : "row", alignSelf: phone ? "stretch" : undefined, gap: "12px" }}>
        <HackButton tone="amber" onClick={onRetry} fullWidth={phone}>THỬ LẠI NGAY</HackButton>
        <HackButton tone="amber" outline onClick={onLeave} fullWidth={phone} fontSize={hk.fs[16]}>THOÁT VỀ LMS</HackButton>
      </Box>
    </HackScreen>
  );
}

/** The clock is at zero and the server is closing the books. */
export function TimeUpScreen({ phone, me }: { phone: boolean; me: PlayerState | null; questionCount?: number }) {
  return (
    <HackScreen phone={phone} center label="Hết giờ" sx={{ gap: "14px", padding: "0 14px" }}>
      <Box sx={{ fontSize: phone ? hk.fs[58] : hk.fs[96], fontWeight: hk.font.weightBold, color: c.white, lineHeight: 1.1, textShadow: glow(c.cyan, 26) }}>HẾT GIỜ!</Box>
      {me ? (
        <Panel sx={{ padding: phone ? "14px 22px" : "18px 36px", textAlign: "center", borderColor: c.green }}>
          <Box sx={{ color: c.dim, fontSize: hk.fs[14] }}>Két sắt của bạn</Box>
          <Box sx={{ ...MONO, fontSize: phone ? hk.fs[40] : hk.fs[64], fontWeight: hk.font.weightBold, color: c.green, lineHeight: 1.1 }}>{formatNumber(me.coins)}</Box>
        </Panel>
      ) : null}
      <Box role="status" sx={{ color: c.yellow, fontSize: phone ? hk.fs[14] : hk.fs[18] }}>Máy chủ đang chốt kết quả…</Box>
    </HackScreen>
  );
}

/** Shown while the first room.state is on its way, and when a student ran out of questions before the clock did. */
export function WaitingScreen({ phone, done }: { phone: boolean; done?: boolean }) {
  return (
    <HackScreen phone={phone} center label={done ? "Đã hết câu hỏi" : "Đang kết nối"} sx={{ gap: "12px", padding: "0 14px" }}>
      <Panel sx={{ padding: phone ? "16px" : "20px 28px", fontSize: phone ? hk.fs[16] : hk.fs[20], textAlign: "center" }}>
        {done ? (
          <>
            <Box sx={{ color: c.green, fontWeight: hk.font.weightBold }}>Bạn đã trả lời hết câu hỏi!</Box>
            <Box role="status" sx={{ color: c.dim }}>Chờ đồng hồ chung về 00:00…</Box>
          </>
        ) : (
          <Box role="status" sx={{ color: c.yellow }}>Đang kết nối…</Box>
        )}
      </Panel>
    </HackScreen>
  );
}
