import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import { useState } from "react";

import { LegendRow, NARROW, SchoolPager, SchoolPanel, SchoolPanelRow, WIDE } from "@/features/lcms/school-management/components/school-ui";
import { usePage } from "@/features/lcms/school-management/components/use-page";
import { ColumnChart } from "@/features/lcms/school-management/monitoring/monitor-charts";
import { formatCount, formatPercent, percent, sumTopics } from "@/features/lcms/school-management/monitoring/monitor-model";
import type { MonitorView } from "@/features/lcms/school-management/monitoring/monitor-view";
import type { MonitorTopicCount } from "@/features/lcms/school-management/monitoring/training-monitor-api";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const m = t.monitor;
const LEGEND = [[m.good, "Tốt"], [m.pass, "Đạt"], [m.weak, "Dưới 500"], [m.none, "Chưa làm"]] as const;
const ALL = -1;

const shares = (count: MonitorTopicCount) => ({
  good: percent(count.good, count.assigned) ?? 0,
  none: percent(count.assigned - count.done, count.assigned) ?? 0,
  pass: percent(count.done - count.good - count.weak, count.assigned) ?? 0,
  weak: percent(count.weak, count.assigned) ?? 0,
});

/** Score levels per topic: every school or class beside one another, and the topics of whichever is picked. */
export function MonitorTopicPanels({ classId, onPick, view }: { classId: string; onPick: (id: string) => void; view: MonitorView }) {
  const { monitor, school } = view;
  const [topic, setTopic] = useState(ALL);
  const picked = school ? view.rows.find((row) => row.id === classId) : undefined;
  const topicOf = (counts: ReadonlyArray<MonitorTopicCount>) => (topic === ALL ? sumTopics(counts) : counts[topic]);
  const withWork = view.rows.map((row) => ({ count: topicOf(row.unit.topics), row })).filter(({ count }) => count && count.assigned > 0);
  const page = usePage(withWork, school ? 12 : 8, `${topic}`);
  const total = monitor.topics.map((_, i) => sumTopics((picked ? [picked] : view.rows).map((row) => row.unit.topics[i]).filter(Boolean)));

  if (!monitor.topics.length) return null;
  return (
    <SchoolPanelRow>
      <SchoolPanel action={<LegendRow items={LEGEND} />} grow={WIDE} title={`Điểm theo chủ đề ở từng ${view.unitWord}`}>
        <Box aria-label="Chọn chủ đề" role="group" sx={{ display: "flex", flexWrap: { sm: "wrap" }, gap: 0.75, overflowX: "auto" }}>
          {["Tất cả", ...monitor.topics].map((name, i) => {
            const on = topic === i - 1;
            return (
              <ButtonBase
                aria-pressed={on}
                key={name}
                onClick={() => setTopic(i - 1)}
                sx={{
                  bgcolor: on ? "text.primary" : "background.paper",
                  border: 1,
                  borderColor: on ? "text.primary" : t.color.borderStrong,
                  borderRadius: `${t.radius.chip}px`,
                  color: on ? "background.paper" : t.color.textSecondary,
                  flexShrink: 0,
                  minHeight: { xs: 40, sm: t.size.controlSm },
                  px: 1.5,
                  ...t.type.smallStrong,
                  "&:focus-visible": { boxShadow: t.shadow.focus },
                }}
              >
                {name}
              </ButtonBase>
            );
          })}
        </Box>
        <ColumnChart
          axis={["0%", "25%", "50%", "75%", "100%"]}
          columns={page.items.map(({ count, row }) => {
            const share = shares(count);
            const on = picked?.id === row.id;
            return {
              faded: Boolean(picked) && !on,
              id: row.id,
              name: row.name,
              onClick: () => onPick(row.id),
              pressed: school ? on : undefined,
              stack: [{ color: m.good, share: share.good }, { color: m.pass, share: share.pass }, { color: m.weak, share: share.weak }, { color: m.none, share: share.none }],
              tip: `${row.fullName}: tốt ${formatPercent(share.good)}, đạt ${formatPercent(share.pass)}, dưới 500 ${formatPercent(share.weak)}, chưa làm ${formatPercent(share.none)}`,
              value: formatPercent(share.good),
            };
          })}
          label={`Mức điểm theo chủ đề ở từng ${view.unitWord}`}
        />
        <SchoolPager page={page} />
      </SchoolPanel>
      <SchoolPanel
        action={picked ? <Button onClick={() => onPick(picked.id)} size="small" variant="text">Xem cả trường</Button> : undefined}
        grow={NARROW}
        title={picked ? `${picked.fullName} theo chủ đề` : school ? "Cả trường theo chủ đề" : "Tất cả trường theo chủ đề"}
      >
        <Box sx={{ display: "flex", flex: 1, flexDirection: "column", gap: 2, justifyContent: "space-between" }}>
          {total.map((count, i) => {
            const share = shares(count);
            return (
              <ButtonBase
                aria-pressed={topic === i}
                key={monitor.topics[i]}
                onClick={() => setTopic(topic === i ? ALL : i)}
                title={`Tốt ${formatCount(count.good)}, đạt ${formatCount(count.done - count.good - count.weak)}, dưới 500 ${formatCount(count.weak)}, chưa làm ${formatCount(count.assigned - count.done)}`}
                sx={{ borderRadius: `${t.radius.xs}px`, display: "block", opacity: topic === ALL || topic === i ? 1 : 0.45, textAlign: "left", "&:focus-visible": { boxShadow: t.shadow.focus } }}
              >
                <Box component="span" sx={{ display: "flex", gap: 1, justifyContent: "space-between", mb: 0.75, ...t.type.small }}>
                  <Box component="span" sx={{ fontWeight: "fontWeightMedium" }}>{monitor.topics[i]}</Box>
                  <Box component="span" sx={{ color: "text.secondary", whiteSpace: "nowrap" }}>{formatPercent(share.good)} tốt · {formatPercent(share.weak)} dưới 500</Box>
                </Box>
                <Box component="span" sx={{ borderRadius: "4px", display: "flex", gap: "2px", height: 14, overflow: "hidden" }}>
                  {([[m.good, share.good], [m.pass, share.pass], [m.weak, share.weak]] as const).map(([color, width]) => <Box component="span" key={color} sx={{ bgcolor: color, width: `${width}%` }} />)}
                  <Box component="span" sx={{ bgcolor: m.none, flex: 1 }} />
                </Box>
              </ButtonBase>
            );
          })}
        </Box>
      </SchoolPanel>
    </SchoolPanelRow>
  );
}
