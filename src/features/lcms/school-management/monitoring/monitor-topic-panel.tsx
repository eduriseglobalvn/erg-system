import Box from "@mui/material/Box";

import { ErgSelect } from "@/components/erg-mui/erg-form";
import { HALF, LegendRow, SchoolPager, SchoolPanel, Segments } from "@/features/lcms/school-management/components/school-ui";
import { usePage } from "@/features/lcms/school-management/components/use-page";
import { BarRows } from "@/features/lcms/school-management/monitoring/monitor-charts";
import { formatCount, formatPercent, percent, sumTopics } from "@/features/lcms/school-management/monitoring/monitor-model";
import type { MonitorView } from "@/features/lcms/school-management/monitoring/monitor-view";
import type { MonitorTopicCount } from "@/features/lcms/school-management/monitoring/training-monitor-api";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const m = t.monitor;
const LEGEND = [[m.good, "Tốt"], [m.pass, "Đạt"], [m.weak, "Dưới 500"], [m.none, "Chưa làm"]] as const;
export const ALL = "all";
const PAGE_SIZE = 12;

/** What the bars stand for, and the one topic (by its name) or the one school or class they are narrowed to. */
export type TopicFocus = { by: "topic" | "unit"; topic: string; unitId: string };

/** "Chủ đề 1: Máy tính" as "1. Máy tính": on a phone the prefix would take the whole label. */
const shortTopic = (name: string) => name.replace(/^Chủ đề\s+(\d+)\s*[:.\-–]\s*/i, "$1. ");

type TopicLine = { count: MonitorTopicCount; id: string; name: string };

/** One bar per topic, or per school or class; whatever nobody was given work in is left out. */
export function topicLines(view: Pick<MonitorView, "monitor" | "rows">, focus: TopicFocus): TopicLine[] {
  const { topics } = view.monitor;
  if (focus.by === "topic") {
    const rows = focus.unitId === ALL ? view.rows : view.rows.filter((row) => row.id === focus.unitId);
    return topics
      .map((name, i) => ({ count: sumTopics(rows.flatMap((row) => row.unit.topics[i] ?? [])), id: name, name }))
      .filter(({ count }) => count.assigned > 0);
  }
  const index = topics.indexOf(focus.topic);
  return view.rows
    .map((row) => ({ count: sumTopics(index < 0 ? row.unit.topics : row.unit.topics.slice(index, index + 1)), id: row.id, name: row.fullName }))
    .filter(({ count }) => count.assigned > 0);
}

/** Score levels by topic or by school or class. A bar opens the other side of it: a topic its schools, a school its topics. */
export function MonitorTopicPanel({ focus, onFocus, view }: { focus: TopicFocus; onFocus: (focus: TopicFocus) => void; view: MonitorView }) {
  const byTopic = focus.by === "topic";
  const lines = topicLines(view, focus);
  const page = usePage(lines, PAGE_SIZE, `${focus.by}|${focus.topic}|${focus.unitId}`);
  if (!view.monitor.topics.length) return null;

  const filter = byTopic
    ? { label: view.school ? "Lớp" : "Trường", options: [{ label: view.school ? "Cả trường" : "Tất cả trường", value: ALL }, ...view.rows.map((row) => ({ label: row.fullName, value: row.id }))], value: focus.unitId }
    : { label: "Chủ đề", options: [{ label: "Mọi chủ đề", value: ALL }, ...view.monitor.topics.map((name) => ({ label: name, value: name }))], value: focus.topic };

  return (
    <SchoolPanel action={<LegendRow items={LEGEND} />} grow={HALF} title={`Điểm theo chủ đề từ ${view.since}`}>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.25 }}>
        <Segments label="Xem điểm" onChange={(by) => onFocus({ by, topic: ALL, unitId: ALL })} options={[["topic", "Theo chủ đề"], ["unit", `Theo ${view.unitWord}`]]} value={focus.by} />
        <ErgSelect
          fullWidth={false}
          onChange={(event) => onFocus(byTopic ? { ...focus, unitId: event.target.value } : { ...focus, topic: event.target.value })}
          options={filter.options}
          size="small"
          slotProps={{ htmlInput: { "aria-label": filter.label } }}
          sx={{ maxWidth: "100%", minWidth: 180 }}
          value={filter.value}
        />
      </Box>
      {lines.length ? (
        <BarRows
          nameWidth="clamp(104px, 14vw, 170px)"
          rows={page.items.map(({ count, id, name }) => {
            const share = (part: number) => percent(part, count.assigned) ?? 0;
            const parts = [[m.good, "tốt", count.good], [m.pass, "đạt", count.done - count.good - count.weak], [m.weak, "dưới 500", count.weak], [m.none, "chưa làm", count.assigned - count.done]] as const;
            return {
              bars: parts.map(([color, , part]) => ({ color, share: share(part) })),
              id,
              name: shortTopic(name),
              onClick: () => onFocus(byTopic ? { by: "unit", topic: id, unitId: ALL } : { by: "topic", topic: ALL, unitId: id }),
              tip: `${name}: ${parts.map(([, word, part]) => `${word} ${formatPercent(share(part))} (${formatCount(part)})`).join(", ")}`,
              value: `${formatPercent(share(count.good))} tốt`,
            };
          })}
          valueWidth={66}
        />
      ) : <Box sx={{ color: "text.secondary", typography: "body2" }}>Chưa có bài nào.</Box>}
      <SchoolPager page={page} />
    </SchoolPanel>
  );
}
