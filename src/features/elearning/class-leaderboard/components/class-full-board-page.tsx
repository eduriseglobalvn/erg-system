import { Fragment, useRef, useState } from "react";
import MyLocationRoundedIcon from "@mui/icons-material/MyLocationRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import Box from "@mui/material/Box";
import InputAdornment from "@mui/material/InputAdornment";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import { useQuery } from "@tanstack/react-query";

import { ergMobileDockAnchor } from "@/components/portal/erg-mobile-dock";
import { ErgButton, ErgIconButton } from "@/components/erg-mui/erg-actions";
import { ErgEmptyState } from "@/components/erg-mui/erg-feedback";
import { ergSegmentedTabsSx } from "@/components/erg-mui/erg-tabs";
import { formatViNumber } from "@/domain/student-tier/tiers";
import {
  classLeaderboardKeys,
  loadStudentClassLeaderboard,
  type LeaderboardPeriod,
} from "@/features/elearning/class-leaderboard/api/class-leaderboard-api";
import { COLUMNS, Row } from "@/features/elearning/class-leaderboard/components/class-full-board-rows";
import { LEADERBOARD_PERIODS, leaderboardPeriodLabel } from "@/features/elearning/class-leaderboard/leaderboard-period";
import { TierError, TierHeader, TierLoading, cardSx } from "@/features/elearning/student-tier/components/tier-parts";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

const t = ergEnterpriseTokens;
const strip = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export type ClassFullBoardPageProps = {
  accountId: string;
  classId: string;
  /** Period to open on: the one picked on the class board. */
  initialPeriod?: LeaderboardPeriod;
  seasonLabel?: string;
  onBack?: () => void;
};

/** "Bảng xếp hạng cả lớp" (design H14 / H14m): the whole class by XP in the week, month or term, with search and paging. */
export function ClassFullBoardPage({ accountId, classId, initialPeriod = "WEEK", seasonLabel = "Mùa 1", onBack }: ClassFullBoardPageProps) {
  const phone = useMediaQuery(useTheme().breakpoints.down("sm"));
  const pageSize = phone ? 14 : 16;
  const [period, setPeriod] = useState<LeaderboardPeriod>(initialPeriod);
  const [query, setQuery] = useState("");
  const [pages, setPages] = useState(1);
  const [searchOpen, setSearchOpen] = useState(false);
  const viewerRef = useRef<HTMLDivElement>(null);
  const board = useQuery({ queryKey: classLeaderboardKeys.student(accountId, classId, period, "CLASS"), queryFn: ({ signal }) => loadStudentClassLeaderboard(classId, period, "CLASS", signal) });
  const me = board.data?.me;
  const className = board.data?.className || "lớp";
  const all = board.data?.enabled ? board.data.entries : [];
  const matched = query.trim() ? all.filter((e) => strip(e.studentName ?? "").includes(strip(query.trim()))) : all;
  const shown = matched.slice(0, pages * pageSize);
  const total = Math.max(board.data?.me?.size ?? 0, matched.length);
  const top = all.reduce((max, e) => Math.max(max, e.xp), 0);
  const searchField = (
    <TextField
      hiddenLabel
      placeholder={`Tìm bạn trong ${className.toLowerCase()}`}
      size="small"
      slotProps={{ htmlInput: { "aria-label": "Tìm bạn" }, input: { startAdornment: <InputAdornment position="start"><SearchRoundedIcon fontSize="small" /></InputAdornment> } }}
      sx={{ width: { xs: "100%", md: 220 } }}
      value={query}
      onChange={(e) => { setQuery(e.target.value); setPages(1); }}
    />
  );
  const goToMe = () => {
    setQuery("");
    setPages(Math.ceil(all.length / pageSize));
    requestAnimationFrame(() => viewerRef.current?.scrollIntoView?.({ behavior: "smooth", block: "center" }));
  };

  return (
    <Box sx={{ display: "grid", gap: { xs: 1.25, md: 2 }, maxWidth: 1180, mx: "auto", px: { xs: 0, md: 0 }, py: { xs: 0, md: 3 }, pb: { xs: 11, md: 3 } }}>
      <ErgButton variant="text" onClick={onBack} sx={{ display: { xs: "none", md: "inline-flex" }, justifySelf: "start", minWidth: 0, p: 0 }}>← Thi đua lớp</ErgButton>
      <TierHeader
        title={phone ? `Cả lớp ${className}` : `Bảng xếp hạng cả lớp ${className}`}
        subtitle={phone ? `${seasonLabel} · ${total} bạn` : `${seasonLabel} · xếp theo XP kiếm được trong kỳ`}
        onBack={phone ? onBack : undefined}
        actions={phone ? <ErgIconButton label="Tìm bạn" onClick={() => setSearchOpen((open) => !open)} sx={{ bgcolor: "background.paper", border: 1, borderColor: "divider", height: t.size.controlLg, width: t.size.controlLg }}><SearchRoundedIcon /></ErgIconButton> : (
          <Box sx={{ alignItems: "center", display: { xs: "none", md: "flex" }, gap: 1 }}>
            <Tabs aria-label="Kỳ thi đua" value={period} sx={ergSegmentedTabsSx} onChange={(_, v: LeaderboardPeriod) => { setPeriod(v); setPages(1); }}>
              {LEADERBOARD_PERIODS.map((p) => <Tab key={p} value={p} label={leaderboardPeriodLabel(p)} />)}
            </Tabs>
          </Box>
        )}
      />
      <Box sx={{ display: { xs: "grid", md: "none" } }}>
        <Tabs aria-label="Kỳ thi đua" value={period} variant="fullWidth" sx={ergSegmentedTabsSx} onChange={(_, v: LeaderboardPeriod) => { setPeriod(v); setPages(1); }}>
          {LEADERBOARD_PERIODS.map((p) => <Tab key={p} value={p} label={leaderboardPeriodLabel(p)} />)}
        </Tabs>
      </Box>
      {phone && searchOpen ? searchField : null}
      {me ? (
        <Box data-design="H14.mine" sx={{ ...cardSx, alignItems: "center", boxShadow: t.shadow.float, display: { xs: "none", md: "flex" }, flexWrap: "wrap", gap: 2, py: 1.25 }}>
          <Typography variant="subtitle2" sx={{ flex: 1, minWidth: 0 }}>{[me.rank ? `Bạn hạng ${me.rank} / ${me.size}` : "", `${formatViNumber(me.xp)} XP`].filter(Boolean).join(" · ")}</Typography>
          {searchField}
          <ErgButton variant="outlined" startIcon={<MyLocationRoundedIcon />} onClick={goToMe}>Tới chỗ của tôi</ErgButton>
        </Box>
      ) : null}
      {me ? (
        <Box data-design="H14m.pinned" sx={{ ...cardSx, alignItems: "center", bottom: ergMobileDockAnchor(8), boxShadow: t.shadow.float, display: { xs: "flex", md: "none" }, gap: 1.5, left: 12, p: 1.25, position: "fixed", right: 12, zIndex: (theme) => theme.zIndex.appBar }}>
          <Typography noWrap variant="subtitle2" sx={{ flex: 1, minWidth: 0 }}>{[me.rank ? `Hạng ${me.rank}` : "", `${formatViNumber(me.xp)} XP`].filter(Boolean).join(" · ")}</Typography>
          <ErgButton size="small" variant="outlined" onClick={goToMe}>Tới chỗ tôi</ErgButton>
        </Box>
      ) : null}
      {board.isPending ? <TierLoading /> : board.isError ? <TierError onRetry={() => void board.refetch()} /> : !all.length ? (
        <ErgEmptyState title="Chưa có bảng xếp hạng" description="Giáo viên đang tắt bảng này hoặc lớp chưa có học sinh." />
      ) : (
        <Box sx={{ ...cardSx, overflow: "hidden", p: 0 }}>
          <Box aria-hidden sx={{ color: "text.secondary", display: { xs: "none", md: "grid" }, gap: 1.5, gridTemplateColumns: COLUMNS, px: 2, py: 1.25, typography: "caption" }}>
            <span>Hạng</span><span /><span>Học sinh</span><span>Bài nộp</span><span>Chuỗi ngày</span><span>XP so với hạng 1</span><span style={{ textAlign: "right" }}>XP</span>
          </Box>
          {shown.map((e) => (
            <Fragment key={e.studentId}>
              <Row entry={e} phone={phone} top={top} viewerRef={viewerRef} />
              {e.rank === 3 && !query ? <Box aria-hidden data-design="H14.top3Line" sx={{ borderTop: `2px dashed ${t.medal.gold}` }} /> : null}
            </Fragment>
          ))}
          <Box sx={{ alignItems: "center", borderTop: 1, borderColor: t.color.divider, display: { xs: "none", md: "flex" }, justifyContent: "space-between", px: 2, py: 1.5 }}>
            <Typography variant="caption" sx={{ color: "text.secondary" }}>{`Hiện ${shown.length} / ${matched.length} bạn`}</Typography>
            {shown.length < matched.length ? <ErgButton variant="outlined" onClick={() => setPages((p) => p + 1)}>{`Xem tiếp ${matched.length - shown.length} bạn`}</ErgButton> : null}
          </Box>
        </Box>
      )}
      {phone && shown.length < total ? <ErgButton fullWidth variant="outlined" onClick={() => setPages((p) => p + 1)}>{`Xem tiếp ${total - shown.length} bạn`}</ErgButton> : null}
      <Typography variant="caption" sx={{ color: "text.secondary", display: { xs: "none", md: "block" } }}>
        Xếp theo XP kiếm được trong kỳ, như bảng thi đua lớp. Rank và LP xem ở trang Rank. Bạn bật “Ẩn tên” hiện là “Bạn ẩn tên” và không hiện khung viền.
      </Typography>
    </Box>
  );
}
