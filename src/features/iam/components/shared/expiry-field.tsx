import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import dayjs from "dayjs";
import "dayjs/locale/vi";
import { useState } from "react";

import { Meta } from "@/features/iam/components/shared/access-parts";
import { dayFromNow, type GrantExpiry } from "@/features/iam/lib/grant-draft";
import { formatDateVi } from "@/domain/formatters/format-date";

/** How long a grant lasts: a preset, a picked day, or (never for outside accounts) no end. */
export function ExpiryField({ onChange, required, value }: { onChange: (next: GrantExpiry) => void; required: boolean; value: GrantExpiry }) {
  const presets = [{ days: 30, label: "30 ngày" }, { days: 90, label: "90 ngày" }, { days: 365, label: "1 năm" }].map((item) => ({ ...item, day: dayFromNow(item.days) }));
  const [picking, setPicking] = useState(() => Boolean(value) && !presets.some((item) => item.day === value));
  const choice = (label: string, on: boolean, pick: () => void) => (
    <Chip aria-checked={on} clickable color={on ? "primary" : "default"} key={label} label={label} onClick={pick} role="radio" variant={on ? "filled" : "outlined"} />
  );
  return (
    <Box sx={{ display: "grid", gap: 1.5 }}>
      <Box aria-label="Thời hạn" role="radiogroup" sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
        {required ? null : choice("Không thời hạn", value === null && !picking, () => { setPicking(false); onChange(null); })}
        {presets.map((item) => choice(item.label, value === item.day && !picking, () => { setPicking(false); onChange(item.day); }))}
        {choice("Chọn ngày", picking, () => { setPicking(true); onChange(value || undefined); })}
      </Box>
      {picking ? (
        <LocalizationProvider adapterLocale="vi" dateAdapter={AdapterDayjs}>
          <DatePicker
            disablePast
            format="DD/MM/YYYY"
            label="Ngày hết hạn"
            onChange={(day) => onChange(day ? day.isValid() ? day.format("YYYY-MM-DD") : "invalid" : undefined)}
            slotProps={{ textField: { size: "small" } }}
            value={value && value !== "invalid" ? dayjs(value) : null}
          />
        </LocalizationProvider>
      ) : null}
      {value && value !== "invalid" ? <Meta>Dùng được đến hết ngày {formatDateVi(value)}, sau đó tự mất.</Meta> : null}
    </Box>
  );
}
