import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";
import type { TodayView } from "../../api/timekeeping-types";
import { PunchCard } from "./punch-card";
import { hhmm } from "./punch-format";

type Item = { key: string; time: string; title: string; note: string; state: "done" | "next" | "missing"; place?: string };

/** The day in order: check-in, the lessons of the timetable, check-out. */
function items(today: TodayView, now: string): Item[] {
  const start = hhmm(today.shift?.start);
  const end = hhmm(today.expectedOut ?? today.shift?.end);
  const lessons = (today.periods ?? []).map((p, i): Item => ({
    key: `p${i}`, time: hhmm(p.start), title: [p.className && (/^lớp/i.test(p.className) ? p.className : `Lớp ${p.className}`), p.subject, p.levelName].filter(Boolean).join(" · ") || "Tiết dạy",
    note: `${hhmm(p.start)} – ${hhmm(p.end)}`, place: [p.room || "Chưa xếp phòng", p.schoolName].filter(Boolean).join(" · "), state: hhmm(p.end) <= now ? "done" : "next",
  }));
  const list: Item[] = [...lessons];
  if (today.in) list.push({ key: "in", time: hhmm(today.in.serverTime), title: "Vào ca", note: "Đã chấm", state: "done" });
  else if (start) list.push({ key: "in", time: start, title: "Vào ca", note: "Chưa chấm", state: now > start ? "missing" : "next" });
  if (today.out) list.push({ key: "out", time: hhmm(today.out.serverTime), title: "Ra ca", note: "Đã chấm", state: "done" });
  else if (end) list.push({ key: "out", time: end, title: "Ra ca", note: "Dự kiến", state: "next" });
  const order = (item: Item) => (item.key === "in" ? 0 : item.key === "out" ? 2 : 1);
  return list.sort((a, b) => a.time.localeCompare(b.time) || order(a) - order(b));
}

const DOT = { done: t.color.success, missing: t.statusTint.error.dot, next: t.statusTint.neutral.dot } as const;

export function TodayTimeline({ now, today }: { now: string; today: TodayView }) {
  const lessons = today.periods?.length ?? 0;
  return (
    <PunchCard sx={{ px: { md: 2.5 } }}>
      <Box sx={{ alignItems: "baseline", display: "flex", justifyContent: "space-between", mb: 1.5 }}>
        <Typography component="h2" variant="h6">Lịch hôm nay</Typography>
        <Typography color="text.secondary" variant="caption">{lessons ? `${lessons} tiết dạy` : "Không có tiết dạy"}</Typography>
      </Box>
      <Box component="ol" sx={{ listStyle: "none", m: 0, p: 0 }}>
        {items(today, now).map((item) => (
          <Box component="li" key={item.key} sx={{ display: "grid", gap: 1.5, gridTemplateColumns: "44px 12px minmax(0, 1fr)", "&:last-of-type [data-line]": { display: "none" } }}>
            <Typography sx={{ fontVariantNumeric: "tabular-nums", pt: 0.5, textAlign: "right" }} variant="subtitle2">{item.time}</Typography>
            <Box aria-hidden sx={{ position: "relative" }}>
              <Box data-line="" sx={{ bgcolor: "divider", bottom: -10, left: 5, position: "absolute", top: 10, width: 2 }} />
              <Box sx={{ bgcolor: item.state === "next" ? "background.paper" : DOT[item.state], border: 2, borderColor: DOT[item.state], borderRadius: "50%", height: 12, left: 0, position: "absolute", top: 9, width: 12 }} />
            </Box>
            {item.place ? (
              <Box sx={{ bgcolor: t.statusTint.info.bg, borderRadius: `${t.radius.sm}px`, color: t.statusTint.info.color, mb: 1, px: 1.25, py: 0.75 }}>
                <Typography color="inherit" variant="subtitle2">{item.title}</Typography>
                <Typography color="inherit" component="div" sx={{ fontVariantNumeric: "tabular-nums" }} variant="caption">{item.note}</Typography>
                <Typography color="inherit" component="div" variant="caption">{item.place}</Typography>
              </Box>
            ) : (
              <Box sx={{ alignItems: "baseline", columnGap: 1, display: "flex", flexWrap: "wrap", justifyContent: "space-between", mb: 1, py: 0.5 }}>
                <Typography variant="subtitle2">{item.title}</Typography>
                <Typography sx={{ color: item.state === "missing" ? "error.main" : "text.secondary", flexShrink: 0 }} variant="caption">{item.note}</Typography>
              </Box>
            )}
          </Box>
        ))}
      </Box>
    </PunchCard>
  );
}
