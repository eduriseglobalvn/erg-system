import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { ErgSelect } from "@/components/erg-mui/erg-form";
import { missedXp, TIER_KEYS, TIER_NAMES, divisionXp, formatViNumber, tierLabel, type TierKey } from "@/domain/student-tier/tiers";
import { formatDateTimeVi, formatDateVi } from "@/domain/formatters/format-date";
import type { RankLpChange } from "@/features/elearning/student-tier/api/student-tier-api";
import { cardSx } from "@/features/elearning/student-tier/components/tier-parts";
import { asTier, formatLpDelta, reasonLabel, seriesBackfillLabel } from "@/features/elearning/student-tier/tier-format";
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
// Written for a primary-school reader: one question per block, short lines, one worked example with round numbers.
const XP_GUIDE: readonly { title: string; lines: readonly string[]; example?: string }[] = [
  {
    title: "XP đến từ đâu?",
    lines: [
      "Mỗi Module có 1.500 XP, chia cho các chủ đề. Chủ đề nhiều câu thì có nhiều XP hơn.",
      "Làm đúng bao nhiêu phần thì nhận bấy nhiêu phần XP của chủ đề.",
      "Từ ngày 27/12/2026: sai quá nửa số câu thì được 0 XP. Đúng một nửa trở lên mới có XP. Luật này tính cho cả bài thầy cô giao và Tự ôn.",
    ],
    example: "Chủ đề có 200 XP, bạn làm đúng 8 trên 10 câu (80%) thì nhận 160 XP.",
  },
  {
    title: "Làm lại có được thêm XP không?",
    lines: [
      "Có, khi lần này cao hơn lần tốt nhất của bạn. Bạn được cộng đúng phần hơn đó.",
      "Bài thầy cô giao: đúng từ 90% trở lên được thưởng thêm trọn XP của chủ đề, mỗi bài một lần.",
      "Lần nộp đầu của bài thầy cô giao, nộp đúng hạn: thêm 20 XP. Đúng từ 80% và làm nhanh: thêm nhiều nhất 30 XP, càng nhanh càng nhiều.",
      "PET đã nở, đang no và vui: thêm 3% đến 15% XP ở lần nộp đầu của bài thầy cô giao, tùy cấp của PET.",
    ],
    example: "Lần trước bạn được 160 XP. Lần này đúng 9 trên 10 câu (180 XP) thì được cộng thêm 20 XP, và vì đạt 90% nên được thưởng thêm 200 XP.",
  },
  {
    title: "Tự ôn được tính thế nào?",
    lines: [
      "Cũng theo số câu đúng như trên. Làm lại chỉ được cộng phần cao hơn lần tốt nhất trong tuần.",
      "Từ thứ Hai 28/12/2026: lần đầu đúng 100% trong tuần được thưởng thêm trọn XP của phần đó. Vậy mỗi phần cho nhiều nhất 2 lần XP mỗi tuần.",
      "Mỗi ngày Tự ôn cộng nhiều nhất 1.000 XP. Phần chưa kịp cộng, hôm sau làm lại vẫn được cộng.",
      "Thứ Hai hằng tuần tính lại từ đầu: chủ đề đã ôn tuần trước lại có XP để nhận.",
    ],
    example: "Một phần có 100 XP. Lần đầu đúng 60% được 60 XP. Lần sau đúng 100% được thêm 40 XP và thưởng 100 XP. Làm lại nữa trong tuần thì không cộng.",
  },
  {
    title: "Khi nào bị trừ XP?",
    lines: [
      `Bỏ bài thầy cô giao, không nộp: bậc càng cao trừ càng nhiều. Từ ngày 27/12/2026: ${tierList((tier) => `${missedXp(tier)} XP`)} · ${TIER_NAMES.ct} ${missedXp("ct")} XP (trước đó bậc nào cũng trừ 100 XP).`,
      "Nộp trễ trong vòng 15 phút sau hạn: trừ 40 XP.",
      "Trễ quá 15 phút thì bị trừ như bỏ bài. Bạn vẫn nên nộp, vì phần làm đúng vẫn được cộng XP.",
      "Nộp bừa, làm chưa tới 3 giây mỗi câu và được dưới 5 điểm: được 0 XP, không bị trừ (trước ngày 27/12/2026 bị trừ 20 XP).",
    ],
  },
  {
    title: "Lên cấp và lên bậc",
    lines: [
      "Ai cũng bắt đầu từ Gỗ 4 với 0 XP. Mỗi bậc có 4 cấp, từ cấp 4 lên cấp 1. Đủ XP của cấp thì lên cấp.",
      `XP cần cho mỗi cấp: ${tierList((tier) => formatViNumber(divisionXp(tier) ?? 0))}. Bậc càng cao càng cần nhiều XP.`,
      "Từ Gỗ đến Vàng: ở cấp 1 đủ XP là lên bậc mới ngay.",
      "Từ Bạch kim: ở cấp 1 đủ XP thì vào chuỗi thăng hạng, mỗi trận từ 8 điểm là thắng. Bạch kim lên Lục bảo: thắng 2 trong 3 trận. Lục bảo lên Kim cương và Kim cương lên Cao thủ: thắng 3 trong 5 trận. Không đủ số trận thắng thì rớt chuỗi, về nửa thanh XP.",
      "Từ thứ Hai 11/01/2027, làm hết bài được giao của một chủ đề mới tính 1 trận, điểm của trận là trung bình lần nộp đầu của các bài đó, bỏ bài tính 0 điểm. Trước ngày đó mỗi bài là 1 trận. Chuỗi đang dở giữ nguyên số trận đã thắng và đã thua.",
      "XP xuống dưới 0 thì xuống cấp và còn ba phần tư thanh XP (Gỗ 4 thì giữ 0 XP). Vừa lên bậc mới, bạn có khiên 3 bài không bị rớt bậc.",
    ],
  },
];
const XP_RARE = [
  "Luật này áp dụng cho bài nộp từ ngày 23/12/2026; XP đã kiếm trước đó giữ nguyên. Luật sai quá nửa được 0 XP và mức trừ bỏ bài theo bậc tính từ 3 giờ sáng ngày 27/12/2026. Thưởng 100% của Tự ôn tính từ ngày 28/12/2026.",
  "Tự ôn cũng tính vào chuỗi thăng hạng: làm hết các phần Tự ôn của một chủ đề là 1 trận, điểm là trung bình các phần. Làm lẻ một phần thì được cộng XP nhưng chưa tính trận.",
  "Bài cần giáo viên chấm được tính XP khi có điểm.",
  "Thách đấu là các bạn Cao thủ trong top 10 XP của khối, Đại cao thủ là hạng 11–50.",
  "Trong sự kiện, XP cộng được nhân theo hệ số của sự kiện.",
  "Mùa kéo dài cả năm học, trừ khi admin đặt ngày reset; mỗi lần reset XP còn lại bị trừ và ghi vào Lịch sử XP.",
  "Khi admin reset rank, mỗi bạn đấu 5 bài xếp hạng (đạt từ 80% câu đúng là thắng): 5 thắng lên 1 bậc, 4 thắng giữ bậc, 2–3 thắng tụt 1 bậc, 0–1 thắng tụt 2 bậc; đổi bậc thì về cấp 4, 0 XP.",
  "Khi luật đổi, phần XP thay đổi hiện thành một dòng \"Điều chỉnh do đổi luật\".",
  "Khi admin tạm đóng Xếp hạng (mùa thi), không bài nào được cộng hay trừ XP, kể cả bỏ bài và nộp trễ; mở lại không truy thu.",
] as const;
const ruleListSx = { color: "text.secondary", display: "grid", gap: 0.5, m: 0, pl: 2.5, typography: "body2" } as const;

export function RankRulesCard() {
  return (
    <Box sx={cardSx}>
      <Typography variant="h6">Cách tính XP</Typography>
      <Typography sx={{ color: "text.secondary", mb: 2, mt: 0.5 }} variant="body2">Làm bài đúng càng nhiều thì càng được nhiều XP. Đủ XP thì lên cấp, lên bậc.</Typography>
      <Box sx={{ display: "grid", gap: 2.5, gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))" } }}>
        {XP_GUIDE.map((group) => (
          <Box component="section" key={group.title} sx={{ "&:last-of-type": { gridColumn: "1 / -1" } }}>
            <Typography component="h3" sx={{ mb: 0.75 }} variant="subtitle2">{group.title}</Typography>
            <Box component="ul" sx={ruleListSx}>{group.lines.map((line) => <li key={line}>{line}</li>)}</Box>
            {group.example ? (
              <Typography sx={{ bgcolor: t.statusTint.info.bg, borderRadius: `${t.radius.control}px`, color: "text.primary", mt: 1, px: 1.5, py: 1 }} variant="body2">
                <Box component="span" sx={{ color: t.statusTint.info.color, fontWeight: "fontWeightBold" }}>Ví dụ: </Box>{group.example}
              </Typography>
            ) : null}
          </Box>
        ))}
      </Box>
      <Typography sx={{ color: "text.secondary", mt: 2 }} variant="body2">Mỗi lần cộng, trừ đều có phép tính ở Lịch sử XP. Thấy chưa đúng thì báo thầy cô.</Typography>
      <Box component="details" sx={{ borderTop: 1, borderColor: t.color.divider, mt: 2, pt: 1.5 }}>
        <Box component="summary" sx={{ cursor: "pointer", typography: "subtitle2" }}>Các trường hợp ít gặp</Box>
        <Box component="ul" sx={{ ...ruleListSx, mt: 1 }}>{XP_RARE.map((line) => <li key={line}>{line}</li>)}</Box>
      </Box>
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
  // The server holds the details of a test back until its result is released.
  if (change.kind === "SUBMIT" && !change.reasons.length) return <Typography variant="body2" sx={{ color: "text.secondary" }}>Phép tính hiện khi bài kiểm tra có kết quả.</Typography>;
  const formula = xpFormula(change);
  if (formula) return <Typography variant="body2" sx={{ color: "text.secondary", fontVariantNumeric: "tabular-nums", overflowWrap: "anywhere" }}>{formula}</Typography>;
  return <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>{change.reasons.map((reason, i) => <ReasonChip key={`${reason.reason}-${i}`} reason={reason} />)}</Box>;
}

/** "Lịch sử XP": every change, newest first, each with its calculation; filters and a sum so an amount can be checked. */
/** note and actorName come only on the teacher's history (the reason a teacher gave for a manual series change). */
export type RankHistoryChange = RankLpChange & { note?: string | null; actorName?: string | null };

export function RankHistoryCard({ changes }: { changes: readonly RankHistoryChange[] }) {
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
                    <Typography noWrap variant="subtitle2">{seriesBackfillLabel(change) ?? change.assignmentTitle ?? reasonLabel({ reason: change.reasons[0]?.reason ?? "", delta: 0 })}</Typography>
                    <XpBreakdown change={change} />
                    {change.note ? <Typography variant="body2" sx={{ color: "text.secondary", overflowWrap: "anywhere" }}>{`Lý do${change.actorName ? ` (${change.actorName})` : ""}: ${change.note}`}</Typography> : null}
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
