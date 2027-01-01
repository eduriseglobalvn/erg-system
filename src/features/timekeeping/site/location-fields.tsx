import Box from "@mui/material/Box";
import Link from "@mui/material/Link";
import Slider from "@mui/material/Slider";
import Typography from "@mui/material/Typography";
import { useId, useState, type ChangeEvent } from "react";

import { ErgTextField } from "@/components/erg-mui/erg-form";
import { LocationHelp } from "./location-help";
import { mapsUrl, RADIUS_MAX, RADIUS_MIN, validateLocation, type LocationErrors, type LocationForm } from "./location-model";

type LocationFieldsProps = {
  value: LocationForm;
  onChange: (patch: Partial<LocationForm>) => void;
  /** The place's name, used to search Maps before there are coordinates. */
  name: string;
  /** Show every error (a save was tried). Otherwise a field turns red once it has been left. */
  showErrors: boolean;
  serverErrors?: LocationErrors;
  /** For someone who may read the place but not change it. */
  disabled?: boolean;
};

const clampRadius = (text: string) => Math.min(RADIUS_MAX, Math.max(RADIUS_MIN, Number(text) || RADIUS_MIN));

/** Address, coordinates, Maps link and radius of one punch site. */
export function LocationFields({ disabled, name, onChange, serverErrors, showErrors, value }: LocationFieldsProps) {
  const radiusLabel = useId();
  const [left, setLeft] = useState<Partial<Record<keyof LocationForm, boolean>>>({});
  const found = validateLocation(value);
  const field = (key: keyof LocationForm, label: string) => {
    const error = serverErrors?.[key] ?? (showErrors || left[key] ? found[key] : undefined);
    return {
      disabled,
      label,
      value: value[key],
      error: Boolean(error),
      helperText: error,
      onBlur: () => setLeft((current) => ({ ...current, [key]: true })),
      onChange: (event: ChangeEvent<HTMLInputElement>) => onChange({ [key]: event.target.value }),
    };
  };

  return (
    <Box sx={{ display: "grid", gap: 2 }}>
      <ErgTextField {...field("address", "Địa chỉ")} required />
      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" } }}>
        <ErgTextField {...field("lat", "Vĩ độ")} required slotProps={{ htmlInput: { inputMode: "decimal" } }} />
        <ErgTextField {...field("lng", "Kinh độ")} required slotProps={{ htmlInput: { inputMode: "decimal" } }} />
      </Box>
      <Box sx={{ alignItems: "center", display: "flex", gap: 0.5 }}>
        <Link href={mapsUrl(value, name)} rel="noopener noreferrer" target="_blank" variant="body2">Mở trên Google Maps</Link>
        <LocationHelp />
      </Box>
      <Box>
        <Typography id={radiusLabel} variant="subtitle2">Bán kính cho phép chấm công</Typography>
        <Box sx={{ alignItems: "center", display: "grid", gap: 2, gridTemplateColumns: "1fr 120px", mt: 1 }}>
          <Slider aria-labelledby={radiusLabel} disabled={disabled} max={RADIUS_MAX} min={RADIUS_MIN} onChange={(_, next) => onChange({ radiusM: String(next) })} step={10} value={clampRadius(value.radiusM)} />
          <ErgTextField {...field("radiusM", "Mét")} slotProps={{ htmlInput: { "aria-label": "Bán kính (m)", inputMode: "numeric" } }} />
        </Box>
        <Typography color="text.secondary" variant="caption">Khuyến nghị 100–150 m để GPS trong nhà vẫn đạt.</Typography>
      </Box>
    </Box>
  );
}
