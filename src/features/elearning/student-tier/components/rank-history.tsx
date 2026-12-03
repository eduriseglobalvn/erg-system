import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { tierLabel } from "@/domain/student-tier/tiers";
import { formatDateVi } from "@/domain/formatters/format-date";
import type { RankLpChange } from "@/features/elearning/student-tier/api/student-tier-api";
import { cardSx } from "@/features/elearning/student-tier/components/tier-parts";
import { asTier, formatLpDelta, reasonLabel } from "@/features/elearning/student-tier/tier-format";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const tone = (delta: number) => (delta > 0 ? t.statusTint.success : delta < 0 ? t.statusTint.error : t.statusTint.neutral);

/** "+17 LP" in green, "−20 LP" in red. */
export function LpDelta({ delta }: { delta: number }) {
  return <Typography component="span" variant="subtitle2" sx={{ color: tone(delta).dot, fontWeight: "fontWeightBold", whiteSpace: "nowrap" }}>{`${formatLpDelta(delta)} LP`}</Typography>;
}

function ReasonChip({ reason }: { reason: RankLpChange["reasons"][number] }) {
  const tint = tone(reason.delta);
  return <Box component="span" sx={{ bgcolor: tint.bg, borderRadius: `${t.radius.chip}px`, color: tint.color, px: 1, typography: "caption", whiteSpace: "nowrap" }}>{reasonLabel(reason)}</Box>;
}

// The LP table as the backend computes it (spec "Mỗi bài tính một lần").
const LP_RULES = [
  ["Nộp bài", "4 × điểm − 15, làm tròn: điểm 10 → +25, 8 → +17, 5 → +5; dưới 3,75 điểm bị trừ, thấp nhất −15", "−15 … +25"],
  ["Nộp trễ", "nộp sau hạn của bài", "−20"],
  ["Nộp bừa", "làm quá nhanh (dưới 30% thời gian, hoặc dưới 15 giây/câu khi không giới hạn giờ) và dưới 8 điểm", "−10"],
  ["Bỏ bài", "hết hạn mà chưa nộp; luôn bị trừ nhiều nhất", "−50"],
] as const;

export function RankRulesCard() {
  return (
    <Box sx={cardSx}>
      <Typography variant="h6" sx={{ mb: 1.5 }}>Cách tính LP</Typography>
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
        Mỗi bài chỉ tính lần nộp đầu tiên; bài cần giáo viên chấm được tính LP khi có điểm. Đủ 100 LP lên cấp; dưới 0 LP xuống cấp và còn 75 LP (Gỗ 4 thì giữ 0 LP). Vừa lên bậc mới có khiên 3 bài không bị rớt bậc. Học sinh mới làm 3 bài định vị; sang mùa mới tụt 1 bậc, về cấp 4, không định vị lại.
      </Typography>
    </Box>
  );
}

/** "Lịch sử LP": the latest changes, newest first, each with its reasons. */
export function RankHistoryCard({ changes }: { changes: readonly RankLpChange[] }) {
  return (
    <Box component="section" aria-label="Lịch sử LP" sx={cardSx}>
      <Typography variant="h6" sx={{ mb: 1 }}>Lịch sử LP</Typography>
      {changes.length === 0 ? <Typography sx={{ ...t.type.small, color: "text.secondary" }}>Chưa có bài nào được tính LP trong mùa này.</Typography> : (
        <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
          {changes.map((change) => {
            const tier = asTier(change.tierKey);
            return (
              <Box component="li" key={change.id} sx={{ alignItems: "flex-start", borderTop: 1, borderColor: t.color.divider, display: "flex", gap: 1.5, py: 1.25 }}>
                <Box sx={{ display: "grid", flex: 1, gap: 0.5, minWidth: 0 }}>
                  <Typography noWrap variant="subtitle2">{change.assignmentTitle ?? reasonLabel({ reason: change.reasons[0]?.reason ?? "", delta: 0 })}</Typography>
                  <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>{change.reasons.map((reason, i) => <ReasonChip key={`${reason.reason}-${i}`} reason={reason} />)}</Box>
                  <Typography variant="caption" sx={{ color: "text.secondary" }}>{`${formatDateVi(change.at)}${tier ? ` · ${tierLabel(tier, change.division)} · ${change.lpAfter} LP` : ""}`}</Typography>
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
