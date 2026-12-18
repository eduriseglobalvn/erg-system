import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { ErgSelect } from "@/components/erg-mui/erg-form";
import { TIER_KEYS, TIER_NAMES, TIER_XP_PCT, divisionXp, formatViNumber, tierLabel, type TierKey } from "@/domain/student-tier/tiers";
import { formatDateTimeVi, formatDateVi } from "@/domain/formatters/format-date";
import type { RankLpChange } from "@/features/elearning/student-tier/api/student-tier-api";
import { cardSx } from "@/features/elearning/student-tier/components/tier-parts";
import { asTier, formatLpDelta, reasonLabel } from "@/features/elearning/student-tier/tier-format";
import { xpFormula } from "@/features/elearning/student-tier/xp-formula";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const tone = (delta: number) => (delta > 0 ? t.statusTint.success : delta < 0 ? t.statusTint.error : t.statusTint.neutral);

/** "+17 XP" in green, "−20 XP" in red. */
export function LpDelta({ delta }: { delta: number }) {
  return <Typography component="span" variant="subtitle2" sx={{ color: tone(delta).dot, fontWeight: "fontWeightBold", whiteSpace: "nowrap" }}>{`${formatLpDelta(delta)} XP`}</Typography>;
}

function ReasonChip({ reason }: { reason: RankLpChange["reasons"][number] }) {
  const tint = tone(reason.delta);
  return <Box component="span" sx={{ bgcolor: tint.bg, borderRadius: `${t.radius.chip}px`, color: tint.color, px: 1, typography: "caption", whiteSpace: "nowrap" }}>{reasonLabel(reason)}</Box>;
}

// The XP table as the backend computes it (erg-spring RankEngine.Rules.V2, TIER_PCT, DIVISION_XP).
const tierList = (value: (tier: TierKey) => string) => TIER_KEYS.filter((tier) => tier !== "ct").map((tier) => `${TIER_NAMES[tier]} ${value(tier)}`).join(" · ");
const LP_RULES = [
  ["Làm đúng", "100 × tỉ lệ câu đúng: đúng hết được 100, đúng một nửa được 50", "0 … +100"],
  ["Nộp đúng hạn", "nộp trước hạn của bài", "+20"],
  ["Làm nhanh", "đúng từ 80% và xong sớm hơn thời gian dự kiến (thời gian làm bài, hoặc 1 phút/câu); càng sớm càng nhiều", "0 … +30"],
  ["Nhân theo bậc", `XP được cộng nhân theo bậc đang có: ${tierList((tier) => `×${formatViNumber(TIER_XP_PCT[tier] / 100)}`)} · Cao thủ ×2. XP bị trừ không nhân`, "×1 … ×2"],
  ["Làm lại", "lần 2 được 80%, từ lần 3 trở đi được 70% XP của lần nộp đó; lần làm lại đầu tiên mỗi ngày luôn được cộng, các lần sau trong ngày phải cao điểm hơn", "80% / 70%"],
  ["Tự ôn", "bằng một bài mới nộp đúng hạn, nhân tỉ lệ câu đúng; làm lại cùng một phần tính như trên (80%, rồi 70%). Lần đầu trong ngày luôn được cộng, làm lại trong ngày phải cao điểm hơn. Tối đa 1.000 XP/ngày", "0 … +150"],
  ["Nộp trễ", "nộp trong 15 phút sau hạn", "−40"],
  ["Nộp vội", "làm quá nhanh (dưới 30% thời gian, hoặc dưới 15 giây/câu khi không giới hạn giờ) và dưới 8 điểm", "−20"],
  ["Bỏ bài", "quá hạn 15 phút mà chưa nộp", "−100"],
  ["XP mỗi cấp", `${tierList((tier) => formatViNumber(divisionXp(tier) ?? 0))}. Bậc càng cao càng cần nhiều XP`, "200 … 2.200"],
] as const;

export function RankRulesCard() {
  return (
    <Box sx={cardSx}>
      <Typography variant="h6" sx={{ mb: 1.5 }}>Cách tính XP</Typography>
      <Box component="table" sx={{ borderCollapse: "collapse", width: "100%", "& td": { borderTop: 1, borderColor: t.color.divider, py: 1, verticalAlign: "top" } }}>
        <tbody>
          {LP_RULES.map(([name, when, lp]) => (
            <tr key={name}>
              <Box component="td" sx={{ pr: 1.5, typography: "subtitle2", whiteSpace: "nowrap" }}>{name}</Box>
              <Box component="td" sx={{ ...t.type.small, color: "text.secondary", pr: 1.5 }}>{when}</Box>
              <Box component="td" sx={{ fontWeight: "fontWeightBold", textAlign: "right", typography: "subtitle2", whiteSpace: "nowrap" }}>{lp}</Box>
            </tr>
          ))}
        </tbody>
      </Box>
      <Typography sx={{ ...t.type.small, color: "text.secondary", mt: 1.5 }}>
        Các mức trên tính cho bài nộp từ ngày 17/12/2026; bài nộp trước đó giữ nguyên XP theo luật cũ. Bài cần giáo viên chấm được tính XP khi có điểm. Số lần làm được đếm trong cả năm học. Từng phép tính nằm ở Lịch sử XP; thấy chưa đúng thì báo thầy cô. Ai cũng bắt đầu từ Gỗ 4, 0 XP. Đủ XP của cấp thì lên cấp; từ Gỗ đến Vàng, cấp 1 đủ XP là lên bậc mới ngay. Từ Bạch kim, cấp 1 đủ XP thì vào chuỗi thăng hạng: thắng 2 trong 3 bài (mỗi bài từ 8 điểm) để lên bậc mới, thua thì về nửa thanh XP. Dưới 0 XP xuống cấp và còn ba phần tư thanh XP (Gỗ 4 thì giữ 0 XP). Vừa lên bậc mới có khiên 3 bài không bị rớt bậc. Khi admin reset rank, mỗi bạn đấu 5 bài xếp hạng (đạt từ 80% câu đúng là thắng): 5 thắng lên 1 bậc, 4 thắng giữ bậc, 2–3 thắng tụt 1 bậc, 0–1 thắng tụt 2 bậc; đổi bậc thì về cấp 4, 0 XP. Trong sự kiện, XP cộng được nhân theo hệ số của sự kiện. Mùa kéo dài cả năm học, trừ khi admin đặt ngày reset; mỗi lần reset XP còn lại bị trừ và ghi vào Lịch sử XP. Thách đấu là các bạn Cao thủ trong top 10 XP. Khi luật đổi, phần XP thay đổi hiện thành một dòng "Điều chỉnh do đổi luật". Khi admin tạm đóng Xếp hạng (mùa thi), không bài nào được cộng hay trừ XP, kể cả bỏ bài và nộp trễ; mở lại không truy thu.
      </Typography>
    </Box>
  );
}

const WORKS = { all: "Mọi bài", assigned: "Bài được giao", practice: "Tự ôn", other: "Khác" } as const;
const RESULTS = { all: "Cộng và trừ", plus: "Được cộng", minus: "Bị trừ", zero: "Không được cộng" } as const;
const PAGE = 20;
const options = (names: Record<string, string>) => Object.entries(names).map(([value, label]) => ({ label, value }));
const workOf = (change: RankLpChange) => (change.kind === "PRACTICE" ? "practice" : change.assignmentId ? "assigned" : "other");
const resultOf = (change: RankLpChange) => (change.delta > 0 ? "plus" : change.delta < 0 ? "minus" : "zero");
/** "12/2026" of a change, Vietnam date. */
const monthOf = (change: RankLpChange) => formatDateVi(change.at).slice(3);

/** How one amount came about: the server's calculation for a hand-in, the reasons for anything else. */
export function XpBreakdown({ change }: { change: RankLpChange }) {
  const formula = xpFormula(change);
  if (formula) return <Typography variant="body2" sx={{ color: "text.secondary", fontVariantNumeric: "tabular-nums", overflowWrap: "anywhere" }}>{formula}</Typography>;
  return <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>{change.reasons.map((reason, i) => <ReasonChip key={`${reason.reason}-${i}`} reason={reason} />)}</Box>;
}

/** "Lịch sử XP": every change, newest first, each with its calculation; filters and a sum so an amount can be checked. */
export function RankHistoryCard({ changes }: { changes: readonly RankLpChange[] }) {
  const [work, setWork] = useState("all");
  const [result, setResult] = useState("all");
  const [month, setMonth] = useState("all");
  const [shown, setShown] = useState(PAGE);
  const months = [...new Set(changes.map(monthOf))];
  const rows = changes.filter((change) => (work === "all" || workOf(change) === work) && (result === "all" || resultOf(change) === result) && (month === "all" || monthOf(change) === month));
  const sum = (sign: 1 | -1) => rows.reduce((total, change) => total + (change.delta * sign > 0 ? change.delta : 0), 0);
  const pick = (set: (value: string) => void) => (event: { target: { value: unknown } }) => { set(String(event.target.value)); setShown(PAGE); };
  return (
    <Box component="section" aria-label="Lịch sử XP" sx={cardSx}>
      <Typography variant="h6" sx={{ mb: 1 }}>Lịch sử XP</Typography>
      {changes.length === 0 ? <Typography sx={{ ...t.type.small, color: "text.secondary" }}>Chưa có bài nào được tính XP trong mùa này.</Typography> : (
        <>
          <Box sx={{ display: "grid", gap: 1, gridTemplateColumns: { xs: "1fr", sm: "repeat(3, minmax(0, 1fr))" }, mt: 1.5 }}>
            <ErgSelect label="Loại bài" size="small" value={work} onChange={pick(setWork)} options={options(WORKS)} />
            <ErgSelect label="Kết quả" size="small" value={result} onChange={pick(setResult)} options={options(RESULTS)} />
            <ErgSelect label="Tháng" size="small" value={month} onChange={pick(setMonth)} options={[{ label: "Cả năm học", value: "all" }, ...months.map((value) => ({ label: `Tháng ${value}`, value }))]} />
          </Box>
          <Typography variant="body2" sx={{ color: "text.secondary", my: 1.5 }}>{`${rows.length} dòng · được cộng ${formatLpDelta(sum(1))} XP · bị trừ ${formatLpDelta(sum(-1))} XP`}</Typography>
          <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
            {rows.slice(0, shown).map((change) => {
              const tier = asTier(change.tierKey);
              return (
                <Box component="li" key={change.id} sx={{ alignItems: "flex-start", borderTop: 1, borderColor: t.color.divider, display: "flex", gap: 1.5, py: 1.25 }}>
                  <Box sx={{ display: "grid", flex: 1, gap: 0.5, minWidth: 0 }}>
                    <Typography noWrap variant="subtitle2">{change.assignmentTitle ?? reasonLabel({ reason: change.reasons[0]?.reason ?? "", delta: 0 })}</Typography>
                    <XpBreakdown change={change} />
                    <Typography variant="caption" sx={{ color: "text.secondary" }}>{`${formatDateTimeVi(change.at)}${tier ? ` · sau đó: ${tierLabel(tier, change.division)} · ${change.lpAfter} XP` : ""}`}</Typography>
                  </Box>
                  <LpDelta delta={change.delta} />
                </Box>
              );
            })}
          </Box>
          {rows.length > shown ? <Button variant="text" onClick={() => setShown(shown + PAGE)}>{`Xem thêm (còn ${rows.length - shown})`}</Button> : null}
        </>
      )}
    </Box>
  );
}
