import Typography from "@mui/material/Typography";

import { formatDateVi } from "@/domain/formatters/format-date";
import type { AmsContract, AmsSchool } from "@/features/ams/api/ams-types";
import type { AmsTone } from "@/features/ams/utils/ams-format";

export const ONBOARD_STATE: Record<AmsSchool["onboardState"], { label: string; tone: AmsTone }> = {
  not_started: { label: "Chưa bắt đầu", tone: "neutral" },
  in_book: { label: "Đã vào sổ", tone: "info" },
  labelling: { label: "Đang dán tem", tone: "warning" },
  reconciled: { label: "Đã nghiệm thu", tone: "success" },
};

export const CONTRACT_KIND: Record<AmsContract["kind"], string> = {
  partnership: "Đầu tư liên kết",
  rental: "Cho thuê",
  sale: "Bán",
};

export const CONTRACT_STATUS: Record<AmsContract["status"], { label: string; tone: AmsTone }> = {
  draft: { label: "Chờ ký nhận", tone: "info" },
  active: { label: "Hiệu lực", tone: "success" },
  ended: { label: "Đã kết thúc", tone: "neutral" },
};

export const dateOrDash = (value: string | null | undefined) => (value ? formatDateVi(value) : "") || "—";

/** Long names truncate with an ellipsis; the full name stays in the title tooltip. */
export function TruncatedName({ name, variant = "subtitle1" }: { name: string; variant?: "subtitle1" | "body2" }) {
  return (
    <Typography noWrap sx={{ minWidth: 0 }} title={name} variant={variant}>
      {name}
    </Typography>
  );
}
