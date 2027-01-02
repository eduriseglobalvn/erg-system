import { useState } from "react";
import Box from "@mui/material/Box";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";

import { ErgEmptyState } from "@/components/erg-mui/erg-feedback";
import { ergChipTabsSx } from "@/components/erg-mui/erg-tabs";
import { TIER_KEYS, TIER_NAMES, tierLabel } from "@/domain/student-tier/tiers";
import type { RankBoardEntry } from "@/features/elearning/student-tier/api/student-tier-api";
import { RankBoard } from "@/features/elearning/student-tier/components/rank-board";
import { TierAvatar, TierError, TierHeader, TierLoading, cardSx } from "@/features/elearning/student-tier/components/tier-parts";
import { useMasterRankBoard } from "@/features/elearning/student-tier/components/use-student-tier";
import { asTier, emblemOf } from "@/features/elearning/student-tier/tier-format";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** Owner, 08/12/2026: the board of the Cao thủ tier shows the top 10, 50 or 100 of the grade system-wide. */
export const MASTER_TOPS = [10, 50, 100] as const;

/** Tiers still to pass before Cao thủ: Bạc -> Vàng, Bạch kim, Lục bảo, Kim cương. */
export function tiersBeforeMaster(tierKey: string | null | undefined): string[] {
  const tier = asTier(tierKey) ?? "go";
  return TIER_KEYS.slice(TIER_KEYS.indexOf(tier) + 1, TIER_KEYS.indexOf("ct")).map((key) => TIER_NAMES[key]);
}

/** The board's own count: "9 bạn · 4 trường". */
export function masterBoardCount(entries: readonly RankBoardEntry[]) {
  const masters = entries.filter((entry) => entry.tierKey === "ct");
  return { students: masters.length, schools: new Set(masters.map((entry) => entry.schoolName).filter(Boolean)).size };
}

function OutsideStrip({ viewer }: { viewer: RankBoardEntry }) {
  const tier = asTier(viewer.tierKey) ?? "go";
  const left = tiersBeforeMaster(tier);
  return (
    <Box role="region" aria-label="Chỗ của bạn" sx={{ ...cardSx, alignItems: "center", bgcolor: t.color.primarySofter, borderColor: t.color.primarySoft, display: "flex", gap: 1.5, py: 1.5 }}>
      <TierAvatar name={viewer.name} tier={emblemOf(viewer.frameKey, viewer.challenger, viewer.grandmaster)} size={32} />
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="subtitle2">{`Bạn chưa vào bảng này · đang ở ${tierLabel(tier, viewer.division)}`}</Typography>
        <Typography variant="caption" sx={{ color: "text.secondary" }}>{`Lên tới Cao thủ sẽ có tên ở đây.${left.length ? ` Còn ${left.length} bậc: ${left.join(", ")}.` : ""}`}</Typography>
      </Box>
    </Box>
  );
}

/** The "Toàn hệ thống" board of the Cao thủ tier only (design RankV2Board): the Cao thủ of the student's grade in every school, by XP. */
export function MasterRankBoardPage({ accountId, gradeLabel = "khối" }: { accountId: string; gradeLabel?: string }) {
  const phone = useMediaQuery(useTheme().breakpoints.down("sm"));
  const [top, setTop] = useState<number>(50);
  const board = useMasterRankBoard(accountId, top);
  const all = board.data ?? [];
  // The server appends the viewer when they are not on the board; below Cao thủ they get the strip instead of a row.
  const outside = all.find((entry) => entry.isViewer && entry.tierKey !== "ct");
  const rows = all.filter((entry) => entry !== outside);
  const count = masterBoardCount(rows);
  return (
    <Box sx={{ display: "grid", gap: 2.5 }}>
      <TierHeader
        title={`Toàn hệ thống ${gradeLabel}: bậc Cao thủ`}
        subtitle={`Các bạn ${gradeLabel} đã lên Cao thủ ở mọi trường trong hệ thống, xếp theo XP · khối nào so với khối đó`}
        actions={rows.length ? <Typography variant="caption" sx={{ color: "text.secondary", whiteSpace: "nowrap" }}>{`${count.students} bạn · ${count.schools} trường`}</Typography> : undefined}
      />
      <Tabs aria-label="Số bạn trên bảng" value={top} variant="scrollable" scrollButtons={false} onChange={(_, next: number) => setTop(next)} sx={ergChipTabsSx}>
        {MASTER_TOPS.map((n) => <Tab key={n} value={n} label={`Top ${n}`} />)}
      </Tabs>
      {board.isPending ? <TierLoading /> : board.isError ? <TierError onRetry={() => void board.refetch()} /> : (
        <>
          {outside ? <OutsideStrip viewer={outside} /> : null}
          {rows.length === 0 ? (
            <ErgEmptyState title="Chưa có bạn nào ở bậc Cao thủ" description={`Bạn ${gradeLabel} đầu tiên lên Cao thủ sẽ có tên ở đây.`} />
          ) : <RankBoard entries={rows} label={`Toàn hệ thống ${gradeLabel}: bậc Cao thủ`} phone={phone} place="school" />}
        </>
      )}
    </Box>
  );
}
