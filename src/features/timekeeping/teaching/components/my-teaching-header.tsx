import Box from "@mui/material/Box";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";
import { MonthStepper } from "../../components/month-stepper";
import { periodOf } from "../../components/punch/punch-format";

type Props = { mobile: boolean; onPeriod: (period: string) => void; period: string };

/** «Công của tôi» title row. Desktop 6.3: title + the bordered «‹ Tháng 10/2026 ›» + «Tải PDF» on one row. Phone 6.4: the section tabs above already name the screen, so only the month switch is drawn. */
export function MyTeachingHeader({ mobile, onPeriod, period }: Props) {
  const stepper = <MonthStepper currentPeriod={periodOf(new Date())} onPeriod={onPeriod} period={period} />;
  if (mobile) return stepper;
  return (
    <Box sx={{ alignItems: "flex-start", display: "flex", gap: 2 }}>
      <Box sx={{ display: "flex", flex: 1, flexDirection: "column", gap: 0.5 }}>
        <Box component="h1" sx={{ color: "text.primary", m: 0, typography: "h1" }}>Công của tôi</Box>
        <Box component="span" sx={{ ...t.type.small, color: "text.secondary" }}>Ngày công từ chấm công, tiết dạy từ lịch dạy đã áp dụng</Box>
      </Box>
      {stepper}
      <ErgButton onClick={() => window.print()} sx={{ borderColor: "divider", fontWeight: "fontWeightMedium" }} variant="outlined">Tải PDF</ErgButton>
    </Box>
  );
}
