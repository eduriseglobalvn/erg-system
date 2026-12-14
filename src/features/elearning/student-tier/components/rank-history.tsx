import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { tierLabel } from "@/domain/student-tier/tiers";
import { formatDateVi } from "@/domain/formatters/format-date";
import type { RankLpChange } from "@/features/elearning/student-tier/api/student-tier-api";
import { cardSx } from "@/features/elearning/student-tier/components/tier-parts";
import { asTier, formatLpDelta, reasonLabel } from "@/features/elearning/student-tier/tier-format";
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

// The XP table as the backend computes it (erg-spring RankEngine: ACCURACY_XP, SPEED_XP, ON_TIME, REDO, LATE, RUSHED, MISSED).
const LP_RULES = [
  ["Làm đúng", "50 × tỉ lệ câu đúng, làm tròn: đúng hết → +50, đúng một nửa → +25", "0 … +50"],
  ["Làm nhanh", "đúng từ 80% và làm nhanh hơn thời gian dự kiến (thời gian làm bài, hoặc 1 phút/câu)", "0 … +15"],
  ["Nộp đúng hạn", "nộp trước hạn của bài", "+10"],
  ["Làm lại", "bài luyện tập làm lại (từ 20:45 14/12/2026) chỉ được 90% phần XP tăng thêm so với XP bài đó đã có; làm lại trước giờ đó giữ luật cũ", "+ 90% phần tăng"],
  ["Tự ôn", "(50 + 10 + làm nhanh) × tỉ lệ câu đúng; làm lại phần cũ chỉ cộng phần điểm tăng thêm; tối đa 1000 XP/ngày", "0 … +75"],
  ["Nộp trễ", "nộp sau hạn của bài", "−20"],
  ["Nộp vội", "làm quá nhanh (dưới 30% thời gian, hoặc dưới 15 giây/câu khi không giới hạn giờ) và dưới 8 điểm", "−10"],
  ["Bỏ bài", "hết hạn mà chưa nộp", "−50"],
  ["XP mỗi cấp", "Gỗ 100 · Sắt 150 · Đồng 200 · Bạc 300 · Vàng 400 · Bạch kim 500 · Kim cương 600", "100 … 600"],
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
        Tính từ ngày 07/12/2026; bài cần giáo viên chấm được tính XP khi có điểm. Ai cũng bắt đầu từ Gỗ 4, 0 XP. Đủ XP của cấp thì lên cấp; từ Gỗ đến Vàng, cấp 1 đủ XP là lên bậc mới ngay. Từ Bạch kim, cấp 1 đủ XP thì vào chuỗi thăng hạng: thắng 2 trong 3 bài (mỗi bài từ 8 điểm) để lên bậc mới, thua thì về nửa thanh XP. Dưới 0 XP xuống cấp và còn ba phần tư thanh XP (Gỗ 4 thì giữ 0 XP). Vừa lên bậc mới có khiên 3 bài không bị rớt bậc. Khi admin reset rank, mỗi bạn đấu 5 bài xếp hạng (đạt từ 80% câu đúng là thắng): 5 thắng lên 1 bậc, 4 thắng giữ bậc, 2–3 thắng tụt 1 bậc, 0–1 thắng tụt 2 bậc; đổi bậc thì về cấp 4, 0 XP. Trong sự kiện, XP cộng được nhân theo hệ số của sự kiện. Mùa kéo dài cả năm học, trừ khi admin đặt ngày reset; mỗi lần reset XP còn lại bị trừ và ghi vào Lịch sử XP. Thách đấu là các bạn Cao thủ trong top 10 XP. Khi luật đổi, phần XP thay đổi hiện thành một dòng "Điều chỉnh do đổi luật". Khi admin tạm đóng Xếp hạng (mùa thi), không bài nào được cộng hay trừ XP, kể cả bỏ bài và nộp trễ; mở lại không truy thu.
      </Typography>
    </Box>
  );
}

/** "Lịch sử XP": the latest changes, newest first, each with its reasons. */
export function RankHistoryCard({ changes }: { changes: readonly RankLpChange[] }) {
  return (
    <Box component="section" aria-label="Lịch sử XP" sx={cardSx}>
      <Typography variant="h6" sx={{ mb: 1 }}>Lịch sử XP</Typography>
      {changes.length === 0 ? <Typography sx={{ ...t.type.small, color: "text.secondary" }}>Chưa có bài nào được tính XP trong mùa này.</Typography> : (
        <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
          {changes.map((change) => {
            const tier = asTier(change.tierKey);
            return (
              <Box component="li" key={change.id} sx={{ alignItems: "flex-start", borderTop: 1, borderColor: t.color.divider, display: "flex", gap: 1.5, py: 1.25 }}>
                <Box sx={{ display: "grid", flex: 1, gap: 0.5, minWidth: 0 }}>
                  <Typography noWrap variant="subtitle2">{change.assignmentTitle ?? reasonLabel({ reason: change.reasons[0]?.reason ?? "", delta: 0 })}</Typography>
                  <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>{change.reasons.map((reason, i) => <ReasonChip key={`${reason.reason}-${i}`} reason={reason} />)}</Box>
                  <Typography variant="caption" sx={{ color: "text.secondary" }}>{`${formatDateVi(change.at)}${tier ? ` · ${tierLabel(tier, change.division)} · ${change.lpAfter} XP` : ""}`}</Typography>
                </Box>
                <LpDelta delta={change.delta} />
              </Box>
            );
          })}
        </Box>
      )}
    </Box>
  );
}
