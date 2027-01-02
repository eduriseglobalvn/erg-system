import LeaderboardRoundedIcon from "@mui/icons-material/LeaderboardRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { ErgEmptyState, ErgSkeleton } from "@/components/erg-mui/erg-feedback";
import { ErgDataTableShell, ErgTable } from "@/components/erg-mui/erg-table";
import { ErgRankEmblem } from "@/components/erg-mui/erg-tier";
import { RANK_NAMES, divisionXp, formatViNumber } from "@/domain/student-tier/tiers";
import { classLeaderboardKeys, loadClassLeaderboard, loadClassRanks } from "@/features/elearning/class-leaderboard/api/class-leaderboard-api";
import { RankSeriesControlDialog, type SeriesControl } from "@/features/elearning/class-leaderboard/components/rank-series-control-dialog";
import { StudentRankHistoryDialog } from "@/features/elearning/class-leaderboard/components/student-rank-history-dialog";
import { classRankRows, moveLabel, tierDistribution, type ClassRankRow } from "@/features/elearning/class-leaderboard/class-rank-model";
import { TierAvatar } from "@/features/elearning/student-tier/components/tier-parts";
import { asTier, formatLpDelta } from "@/features/elearning/student-tier/tier-format";
import type { GraphQlPortal } from "@/lib/graphql-client";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";
import type { CrestKey as RankEmblemTier } from "@/themes/erg-tier-crest-tokens";
import { ergTierCrestTokens } from "@/themes/erg-tier-crest-tokens";

const cardSx = { bgcolor: "background.paper", border: 1, borderColor: t.color.border, borderRadius: `${t.radius.card}px`, p: 2 } as const;
const emblemName = (emblem: RankEmblemTier | null) => (emblem ? RANK_NAMES[emblem] : "Chưa xếp bậc");
const emblemColor = (emblem: RankEmblemTier | null) => (emblem === "td" ? t.tierTitle.ct : emblem === "dct" ? ergTierCrestTokens.dct.cloth[1] : emblem ? t.tierTitle[emblem] : t.color.borderStrong);

function Distribution({ rows }: { rows: readonly ClassRankRow[] }) {
  const parts = tierDistribution(rows);
  return (
    <Box sx={{ ...cardSx, display: "grid", gap: 1.5 }}>
      <Typography variant="subtitle2">{`Cả lớp đang ở bậc nào · ${rows.length} học sinh`}</Typography>
      <Box aria-hidden sx={{ borderRadius: `${t.radius.chip}px`, display: "flex", height: 10, overflow: "hidden" }}>
        {parts.map((part) => <Box key={part.emblem ?? "none"} sx={{ bgcolor: emblemColor(part.emblem), flex: part.count }} />)}
      </Box>
      <Box component="ul" sx={{ display: "flex", flexWrap: "wrap", gap: 2, listStyle: "none", m: 0, p: 0 }}>
        {parts.map((part) => (
          <Box component="li" key={part.emblem ?? "none"} sx={{ alignItems: "center", display: "flex", gap: 0.75 }}>
            {part.emblem ? <ErgRankEmblem tier={part.emblem} size={20} /> : <Box sx={{ border: `1px dashed ${t.color.borderStrong}`, borderRadius: "50%", height: 16, width: 16 }} />}
            <Typography variant="caption">{`${emblemName(part.emblem)} · ${part.count}`}</Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
}

function Counter({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <Box sx={{ ...cardSx, display: "grid", gap: 0.25 }}>
      <Typography variant="caption" sx={{ color: "text.secondary" }}>{label}</Typography>
      <Typography variant="h5" sx={{ color, fontVariantNumeric: "tabular-nums" }}>{value}</Typography>
    </Box>
  );
}

function note(row: ClassRankRow) {
  return [row.weekMove ? moveLabel(row.weekMove) : null, ...row.penalties, row.submitted ? null : "Chưa nộp bài nào năm học này"].filter(Boolean).join(" · ");
}

function SideList({ title, rows, detail }: { title: string; rows: readonly ClassRankRow[]; detail: (row: ClassRankRow) => string }) {
  return (
    <Box sx={{ ...cardSx, display: "grid", gap: 1, alignContent: "start" }}>
      <Typography variant="subtitle2">{title}</Typography>
      {rows.length ? rows.map((row) => (
        <Box key={row.studentId} sx={{ alignItems: "center", display: "flex", gap: 1, minWidth: 0 }}>
          <TierAvatar name={row.name ?? ""} tier={row.emblem} size={24} />
          {row.emblem ? <ErgRankEmblem tier={row.emblem} size={22} /> : null}
          <Box sx={{ minWidth: 0 }}>
            <Typography noWrap variant="body2">{row.name}</Typography>
            <Typography noWrap variant="caption" sx={{ color: "text.secondary", display: "block" }}>{detail(row)}</Typography>
          </Box>
        </Box>
      )) : <Typography variant="caption" sx={{ color: "text.secondary" }}>Chưa có ai.</Typography>}
    </Box>
  );
}

/** "Bậc xếp hạng" tab of the teacher Thi đua page (design RankV2Teacher). */
export function ClassRankSummary({ portal, classId, schoolId }: { portal: GraphQlPortal; classId: string; schoolId: string }) {
  const [open, setOpen] = useState<{ studentId: string; name: string } | null>(null);
  const [control, setControl] = useState<SeriesControl | null>(null);
  const ranks = useQuery({ queryKey: classLeaderboardKeys.ranks(portal, classId, schoolId), queryFn: ({ signal }) => loadClassRanks(portal, classId, signal) });
  // Streaks come from the school-year XP board (same cache as the Thi đua tab).
  const week = useQuery({ queryKey: classLeaderboardKeys.board(portal, classId, "COURSE", schoolId), queryFn: ({ signal }) => loadClassLeaderboard(portal, classId, "COURSE", signal) });
  if (ranks.isPending) return <ErgSkeleton height={240} />;
  if (!ranks.data?.length) return <ErgEmptyState icon={<LeaderboardRoundedIcon />} title="Chưa có bậc xếp hạng" description="Bậc của học sinh hiện ở đây sau lần nộp bài đầu tiên." />;
  const rows = classRankRows(ranks.data, new Map((week.data?.entries ?? []).map((entry) => [entry.studentId, entry.streakDays])));
  const watch = rows.filter((row) => row.demoted || row.penalties.length || !row.submitted);
  const praise = rows.filter((row) => row.promoted || row.weekXp > 0).sort((a, b) => Number(b.promoted) - Number(a.promoted) || b.weekXp - a.weekXp);
  return (
    <Box data-design="RankV2Teacher" sx={{ display: "grid", gap: 2 }}>
      <Distribution rows={rows} />
      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" } }}>
        <Counter label="Lên cấp năm học này" value={rows.filter((row) => row.promoted).length} color={t.color.success} />
        <Counter label="Tụt cấp năm học này" value={rows.filter((row) => row.demoted).length} color={t.color.danger} />
        <Counter label="Bị trừ XP năm học này" value={rows.filter((row) => row.penalties.length).length} color={t.color.warning} />
      </Box>
      <Box sx={{ alignItems: "start", display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 1fr) 300px" } }}>
        <ErgDataTableShell scrollLabel="Bậc xếp hạng của lớp">
          <ErgTable size="small">
            <TableHead>
              <TableRow>
                {["Hạng", "Học sinh", "Bậc", "XP trong cấp", "Năm học này", "Hạng khối", "Chuỗi ngày", "Ghi chú"].map((label) => <TableCell key={label}>{label}</TableCell>)}
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((row) => {
                const tier = asTier(row.tierKey);
                const cap = tier ? divisionXp(tier) : null;
                return (
                  <TableRow key={row.studentId}>
                    <TableCell>{row.place}</TableCell>
                    <TableCell sx={{ minWidth: 210 }}>
                      <Box sx={{ alignItems: "center", display: "flex", gap: 0.5 }}>
                      <TierAvatar name={row.name ?? ""} tier={row.emblem} size={24} />
                      <Button variant="text" size="small" onClick={() => setOpen({ studentId: row.studentId, name: row.name ?? "" })} sx={{ justifyContent: "flex-start", minWidth: 0, px: 0.5, textAlign: "left" }}>{row.name}</Button>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Box sx={{ alignItems: "center", display: "flex", gap: 0.75, whiteSpace: "nowrap" }}>
                        {row.emblem ? <ErgRankEmblem tier={row.emblem} size={22} /> : null}
                        <Box component="span" sx={{ color: tier ? t.tierTitle[tier] : "text.secondary", fontWeight: "fontWeightMedium" }}>{row.rankName}</Box>
                      </Box>
                    </TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap" }}>
                      {row.inSeries ? (
                        <Box sx={{ display: "grid", gap: 0.5, justifyItems: "start" }}>
                          {`Chuỗi thăng hạng ${row.seriesWins}–${row.seriesLosses}, còn ${row.seriesGames - row.seriesWins - row.seriesLosses} trận`}
                          <Box sx={{ display: "flex", gap: 0.5 }}>
                            {(["CANCEL", "WIN"] as const).map((action) => (
                              <Button key={action} variant="outlined" size="small" color={action === "CANCEL" ? "error" : "primary"} onClick={() => setControl({ action, studentId: row.studentId, name: row.name ?? "", wins: row.seriesWins, losses: row.seriesLosses })}>{action === "CANCEL" ? "Huỷ chuỗi" : "Tính một trận thắng"}</Button>
                            ))}
                          </Box>
                        </Box>
                      ) : tier ? (cap === null ? `${formatViNumber(row.lp)} XP` : `${row.lp} / ${cap}`) : "—"}
                    </TableCell>
                    <TableCell sx={{ color: row.weekXp < 0 ? t.color.danger : row.weekXp > 0 ? t.color.success : "text.secondary", whiteSpace: "nowrap" }}>{formatLpDelta(row.weekXp)}</TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap" }}>{row.gradeRank == null ? "—" : `${row.gradeRank} / ${row.gradeSize}`}</TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap" }}>{row.streakDays ? `${row.streakDays} ngày` : "—"}</TableCell>
                    <TableCell sx={{ color: "text.secondary", minWidth: 180 }}>{note(row)}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </ErgTable>
        </ErgDataTableShell>
        <Box sx={{ display: "grid", gap: 2 }}>
          <SideList title="Cần thầy cô để ý" rows={watch.slice(0, 6)} detail={note} />
          <SideList title="Đáng khen năm học này" rows={praise.slice(0, 6)} detail={(row) => [row.promoted && row.weekMove ? moveLabel(row.weekMove) : null, `${formatLpDelta(row.weekXp)} XP năm học này`].filter(Boolean).join(" · ")} />
        </Box>
      </Box>
      <RankSeriesControlDialog portal={portal} classId={classId} control={control} onClose={() => setControl(null)} />
      <StudentRankHistoryDialog portal={portal} classId={classId} student={open} onClose={() => setOpen(null)} />
    </Box>
  );
}
