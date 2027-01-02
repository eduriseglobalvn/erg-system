import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import CloseIcon from "@mui/icons-material/Close";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";

import { formatDateTimeVi, formatDateVi } from "@/domain/formatters/format-date";
import { PetFigure } from "@/features/elearning/student-pet/components/pet-art";
import { speciesName, speciesShare } from "@/features/elearning/student-pet/pet-model";
import { loadMyRank, studentRankKeys, type MyRank } from "@/features/elearning/student-tier/api/student-tier-api";
import { seriesNeedText, seriesProgress } from "@/features/elearning/student-tier/tier-format";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";
import { ergPetShopTokens } from "@/themes/erg-pet-shop-tokens";

export type GameNoticeTone = keyof typeof ergPetShopTokens.eventBanner;
/** badge: the big mark on the left ("×2" over "XP"). fact: the numbers that change, before → after. until: what the countdown runs to. species: the PET shown instead of the student's own. */
export type GameNotice = {
  id: string; tone: GameNoticeTone; tag: string; title: string; text: string;
  badge: [string, string]; fact?: string; until?: string; untilLabel?: string; cta: "work" | "rank" | "shop"; species?: string;
};
/** An event as the server sends it; `kind` tells an XP event from the three egg events. */
type GameEvent = MyRank["events"][number];

const EVENT_POLL_MS = 5 * 60_000;
const KEPT = 60;
const LEGEND_PCT = 2;
const pct = (n: number | null) => `${(n ?? 0).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%`;
const times = (n: number) => `×${n.toLocaleString("vi-VN")}`;

function eventParts(event: GameEvent): Pick<GameNotice, "badge" | "fact" | "cta" | "species"> & { tone: GameNoticeTone | null; kind: string } {
  const m = event.multiplier;
  if (event.kind === "EGG_LEGEND") return { tone: "eggLegend", kind: "SỰ KIỆN TRỨNG", badge: [times(m), "HIẾM"], fact: `Trứng ngẫu nhiên ra Huyền thoại: ${LEGEND_PCT}% → ${(LEGEND_PCT * m).toLocaleString("vi-VN")}%`, cta: "shop" };
  if (event.kind === "EGG_SPEED") return { tone: "eggSpeed", kind: "SỰ KIỆN TRỨNG", badge: [times(m), "ẤP"], fact: `Mỗi bài làm trứng ấm thêm ${Math.round(m)}° thay vì 1°`, cta: "work" };
  if (event.kind === "EGG_SPECIES") return { tone: "eggSpecies", kind: "SỰ KIỆN TRỨNG", badge: [times(m), "LOÀI"], fact: `${speciesName(event.species)}: ${pct(speciesShare(event.species))} → ${pct(speciesShare(event.species, m))} trong trứng cùng độ hiếm mua dịp này`, cta: "shop", species: event.species ?? undefined };
  // An XP event of ×1 only announces something.
  return { tone: null, kind: "SỰ KIỆN", badge: m > 1 ? [times(m), "XP"] : ["TIN", "MỚI"], fact: m > 1 ? `XP rank ${times(m)} cho bài nộp trong sự kiện` : undefined, cta: "work" };
}

type SeriesRank = Pick<MyRank, "tierKey" | "division" | "lp" | "inSeries" | "seriesWins" | "seriesLosses" | "seriesGames">;

/** The promotion series the student is in; shown again after each game, because the id carries the score. */
function seriesNotice(rank: SeriesRank): GameNotice {
  const { target, games, needed } = seriesProgress(rank);
  return {
    id: `series:${rank.tierKey}:${games}:${rank.seriesWins}-${rank.seriesLosses}`, tone: "running", tag: "CHUỖI THĂNG HẠNG",
    title: `Thắng ${needed} trong ${games} trận để lên ${target}`, text: seriesNeedText(rank), badge: [`${rank.seriesWins}–${rank.seriesLosses}`, "CHUỖI"],
    fact: "Từ 11/01/2027, làm hết bài được giao của một chủ đề mới tính 1 trận: trung bình từ 8 điểm là thắng, bỏ bài tính 0 điểm. Làm hết các phần Tự ôn của một chủ đề cũng là 1 trận.", cta: "work",
  };
}

/** What a student should see on every page: their promotion series, and what the admin set for the games: a rank pause, running and coming events (XP and egg), the next reset. */
export function gameNotices(me: { paused: boolean; nextReset?: MyRank["nextReset"]; events?: readonly GameEvent[] | null; series?: SeriesRank | null }, now: number): GameNotice[] {
  const notices: GameNotice[] = [];
  if (me.paused) notices.push({ id: "paused", tone: "paused", tag: "RANK TẠM ĐÓNG", title: "Xếp hạng đang tạm đóng", text: "Bảng xếp hạng tạm ẩn, không cộng cũng không trừ XP. Mở lại sẽ không truy thu.", badge: ["TẠM", "ĐÓNG"], cta: "rank" });
  else if (me.series?.inSeries) notices.push(seriesNotice(me.series));
  for (const event of me.events ?? []) {
    if (Date.parse(event.endsAt) <= now) continue;
    const running = Date.parse(event.startsAt) <= now;
    const parts = eventParts(event);
    notices.push({
      // A coming event is shown again once it starts.
      id: `event:${event.id}:${running ? "on" : "soon"}`,
      tone: parts.tone ?? (running ? "running" : "soon"),
      tag: `${parts.kind} · ${running ? "ĐANG DIỄN RA" : "SẮP DIỄN RA"}`,
      title: event.title,
      text: event.note || `${formatDateTimeVi(event.startsAt)} → ${formatDateTimeVi(event.endsAt)}`,
      badge: parts.badge,
      fact: parts.fact,
      until: running ? event.endsAt : event.startsAt,
      untilLabel: running ? "Còn" : "Bắt đầu sau",
      cta: running ? parts.cta : parts.cta === "work" ? "rank" : parts.cta,
      species: parts.species,
    });
  }
  if (me.nextReset) {
    notices.push({ id: `reset:${me.nextReset.startsOn}`, tone: "reset", tag: "RESET RANK", title: `${me.nextReset.name || "Mùa mới"} bắt đầu ${formatDateVi(me.nextReset.startsOn)}`, text: me.nextReset.announcement || "Rank sẽ được xếp lại từ đầu mùa mới.", badge: ["MÙA", "MỚI"], until: `${me.nextReset.startsOn}T00:00:00`, untilLabel: "Còn", cta: "rank" });
  }
  return notices;
}

/** Days, hours and minutes left, as two-digit boxes; null once the moment has passed. */
export function countdown(until: string, now: number): [string, string][] | null {
  const minutes = Math.floor((Date.parse(until) - now) / 60_000);
  if (!(minutes >= 0)) return null;
  const two = (n: number) => String(n).padStart(2, "0");
  return [[two(Math.floor(minutes / 1440)), "ngày"], [two(Math.floor(minutes / 60) % 24), "giờ"], [two(minutes % 60), "phút"]];
}

const CTA_LABEL = { work: "Làm bài ngay", rank: "Xem rank", shop: "Mua trứng" } as const;

/** One event as a game banner: its mark, what changes, a countdown and one button. Without onAction and onClose it is read-only (teachers). petSpecies: the student's own PET, standing in the banner. */
export function EventBanner({ notice, now, petSpecies, onAction, onClose }: { notice: GameNotice; now: number; petSpecies?: string | null; onAction?: () => void; onClose?: () => void }) {
  const paint = ergPetShopTokens.eventBanner[notice.tone];
  const left = notice.until ? countdown(notice.until, now) : null;
  const species = notice.species ?? petSpecies;
  return (
    <Box role="status" aria-label={notice.title} sx={{ alignItems: "center", background: paint.bg, borderRadius: `${t.radius.shell}px`, boxShadow: t.shadow.float, color: "common.white", display: "flex", flexWrap: "wrap", gap: 2, overflow: "hidden", p: 2, pr: onClose ? 5 : 2, position: "relative" }}>
      <Box aria-hidden sx={{ background: ergPetShopTokens.eventShine, bottom: 0, pointerEvents: "none", position: "absolute", top: 0, width: "30%", "@keyframes eventShine": { "0%": { transform: "translateX(-120%) skewX(-20deg)" }, "60%, 100%": { transform: "translateX(420%) skewX(-20deg)" } }, animation: "eventShine 3.6s ease-in-out infinite", "@media (prefers-reduced-motion: reduce)": { animation: "none", display: "none" } }} />
      <Box sx={{ alignItems: "center", bgcolor: ergPetShopTokens.eventGlass, border: "1.5px solid", borderColor: ergPetShopTokens.eventGlassEdge, borderRadius: `${t.radius.shell}px`, display: "flex", flexDirection: "column", flexShrink: 0, height: 88, justifyContent: "center", position: "relative", transform: "rotate(-6deg)", width: 88 }}>
        {/* A multiplier is drawn large; a word ("MÙA") must fit the box. */}
        <Typography component="span" variant="h3" sx={notice.badge[0].length > 2 ? { lineHeight: 1 } : { ...t.type.display, lineHeight: 1 }}>{notice.badge[0]}</Typography>
        <Typography component="span" variant="caption" sx={{ letterSpacing: "0.06em" }}>{notice.badge[1]}</Typography>
      </Box>
      <Box sx={{ flex: "1 1 220px", minWidth: 0, position: "relative" }}>
        <Typography component="span" variant="caption" sx={{ bgcolor: ergPetShopTokens.eventGlass, borderRadius: `${t.radius.chip}px`, display: "inline-block", letterSpacing: "0.05em", mb: 0.5, px: 1, py: 0.25 }}>{notice.tag}</Typography>
        <Typography variant="h3" sx={{ overflowWrap: "anywhere" }}>{notice.title}</Typography>
        <Typography variant="body2" sx={{ opacity: 0.92, overflowWrap: "anywhere" }}>{notice.text}</Typography>
        {notice.fact ? <Typography component="span" variant="body2" sx={{ bgcolor: ergPetShopTokens.eventDark, borderRadius: `${t.radius.control}px`, display: "inline-block", mt: 0.75, px: 1, py: 0.5 }}>{notice.fact}</Typography> : null}
      </Box>
      {species ? <Box aria-hidden sx={{ display: { xs: "none", sm: "block" }, flexShrink: 0, position: "relative" }}><PetFigure hatched species={species} stage={6} size={96} view="loop" /></Box> : null}
      <Box sx={{ alignItems: { xs: "center", sm: "flex-end" }, display: "flex", flexDirection: { xs: "row", sm: "column" }, flexShrink: 0, flexWrap: "wrap", gap: 1, position: "relative" }}>
        {left ? (
          <Box aria-label={`${notice.untilLabel} ${left.map(([n, unit]) => `${Number(n)} ${unit}`).join(" ")}`} sx={{ display: "flex", gap: 0.5 }}>
            {left.map(([n, unit]) => (
              <Box key={unit} sx={{ bgcolor: ergPetShopTokens.eventDark, borderRadius: `${t.radius.control}px`, minWidth: 40, px: 0.75, py: 0.5, textAlign: "center" }}>
                <Typography component="span" variant="subtitle1" sx={{ display: "block", fontVariantNumeric: "tabular-nums", lineHeight: 1.1 }}>{n}</Typography>
                <Typography component="span" variant="caption" sx={{ opacity: 0.8 }}>{unit}</Typography>
              </Box>
            ))}
          </Box>
        ) : null}
        {onAction ? <ButtonBase onClick={onAction} sx={{ ...t.type.smallStrong, bgcolor: "common.white", borderRadius: `${t.radius.chip}px`, color: paint.ink, minHeight: 36, px: 2 }}>{CTA_LABEL[notice.cta]}</ButtonBase> : null}
      </Box>
      {onClose ? <IconButton aria-label="Đóng" size="small" onClick={onClose} sx={{ bgcolor: ergPetShopTokens.eventDark, color: "common.white", position: "absolute", right: 8, top: 8, "&:hover": { bgcolor: ergPetShopTokens.eventDark } }}><CloseIcon fontSize="inherit" /></IconButton> : null}
    </Box>
  );
}

/** The current time, refreshed every minute: enough for a countdown in minutes. */
export function useMinuteClock() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

function readClosed(key: string): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

type Props = { accountId: string; petSpecies?: string | null; onViewRank: () => void; onDoAssignments: () => void; onOpenShop: () => void };

/** The games' events as banners over every student page; each stays until the student closes it, on this device. Mount inside NoticeStack. */
export function StudentGameBanner({ accountId, petSpecies, onViewRank, onDoAssignments, onOpenShop }: Props) {
  const key = `erg.student-game-banner.closed.${accountId}`;
  const [closed, setClosed] = useState(() => readClosed(key));
  const now = useMinuteClock();
  // Same cache entry as the sidebar's rank; polled so an event the admin adds reaches a student who is already online.
  const mine = useQuery({ queryKey: studentRankKeys.mine(accountId), queryFn: ({ signal }) => loadMyRank(signal), refetchInterval: EVENT_POLL_MS, refetchOnWindowFocus: true, retry: false });
  if (!mine.data) return null;
  const close = (id: string) => {
    const next = [...closed, id].slice(-KEPT);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // Storage blocked: still closed until the page reloads.
    }
    setClosed(next);
  };
  const go = { work: onDoAssignments, rank: onViewRank, shop: onOpenShop };
  return gameNotices({ ...mine.data, series: mine.data }, now)
    .filter((notice) => !closed.includes(notice.id))
    .map((notice) => <EventBanner key={notice.id} notice={notice} now={now} petSpecies={petSpecies} onAction={() => { close(notice.id); go[notice.cta](); }} onClose={() => close(notice.id)} />);
}
