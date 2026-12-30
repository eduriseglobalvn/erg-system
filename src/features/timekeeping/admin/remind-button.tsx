import type { SxProps, Theme } from "@mui/material/styles";

import { ErgButton } from "@/components/erg-mui/erg-actions";

type Props = { name?: string | null; reminded: boolean; disabled: boolean; onClick: () => void; variant?: "text" | "outlined"; sx?: SxProps<Theme> };

export function RemindButton({ name, reminded, variant = "text", ...props }: Props) {
  const text = reminded ? "Nhắc lại" : "Nhắc";
  return <ErgButton aria-label={`${text} ${name ?? ""}`.trim()} size="small" variant={variant} {...props}>{text}</ErgButton>;
}
