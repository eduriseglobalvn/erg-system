import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DateTimePicker } from "@mui/x-date-pickers/DateTimePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import dayjs from "dayjs";
import "dayjs/locale/vi";

import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

type Props = {
  expiresAt: string;
  expiresAtError?: string;
  onChange: (patch: { expiresAt?: string; pushEnabled?: boolean; requireReadAck?: boolean; showBanner?: boolean }) => void;
  pushEnabled: boolean;
  requireReadAck: boolean;
  showBanner: boolean;
};

function ChannelRow({ checked, disabled, hint, label, onChange }: { checked: boolean; disabled?: boolean; hint: string; label: string; onChange?: (on: boolean) => void }) {
  return (
    <Box sx={{ alignItems: "center", display: "flex", gap: 2, px: 2, py: 1.25, "& + &": { borderTop: 1, borderColor: "divider" } }}>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="subtitle2">{label}</Typography>
        <Typography color="text.secondary" variant="caption">{hint}</Typography>
      </Box>
      <Switch
        checked={checked}
        disabled={disabled}
        onChange={(_, on) => onChange?.(on)}
        slotProps={{ input: { "aria-label": label, role: "switch" } }}
      />
    </Box>
  );
}

/** Kênh gửi: in-app inbox (always on), on-screen banner, web push, read acknowledgement, and when the notice stops showing. */
export function CampaignChannelFields({ expiresAt, expiresAtError, onChange, pushEnabled, requireReadAck, showBanner }: Props) {
  return (
    <Stack component="section" aria-labelledby="campaign-channels" sx={{ gap: 1 }}>
      <Typography component="h2" id="campaign-channels" variant="subtitle2">Kênh gửi</Typography>
      <Box sx={{ border: 1, borderColor: "divider", borderRadius: `${ergEnterpriseTokens.radius.card}px` }}>
        <ChannelRow checked disabled hint="Luôn bật" label="Hộp thư trong ứng dụng" />
        <ChannelRow
          checked={showBanner}
          hint="Tin chưa đọc nổi lên đầu màn hình học sinh; tắt thì tin chỉ nằm trong hộp thư"
          label="Hiện banner trên màn hình"
          onChange={(on) => onChange({ showBanner: on })}
        />
        <ChannelRow
          checked={pushEnabled}
          hint="Đến các thiết bị đã cho phép nhận thông báo"
          label="Thông báo đẩy (PWA)"
          onChange={(on) => onChange({ pushEnabled: on })}
        />
        <ChannelRow
          checked={requireReadAck}
          hint="Học sinh phải bấm “Đã đọc” mới đóng được popup; theo dõi ai chưa xác nhận"
          label="Yêu cầu xác nhận đã đọc"
          onChange={(on) => onChange({ requireReadAck: on })}
        />
      </Box>
      <LocalizationProvider adapterLocale="vi" dateAdapter={AdapterDayjs}>
        <DateTimePicker
          ampm={false}
          disablePast
          format="HH:mm · DD/MM/YYYY"
          label="Hết hạn hiển thị (tuỳ chọn)"
          onChange={(next) => onChange({ expiresAt: next?.isValid() ? next.format("YYYY-MM-DDTHH:mm") : "" })}
          slotProps={{
            field: { clearable: true },
            textField: { error: Boolean(expiresAtError), helperText: expiresAtError ?? "Sau thời điểm này banner và popup không hiện nữa; tin vẫn còn trong hộp thư.", name: "expiresAt", size: "small" },
          }}
          value={expiresAt ? dayjs(expiresAt) : null}
        />
      </LocalizationProvider>
    </Stack>
  );
}
