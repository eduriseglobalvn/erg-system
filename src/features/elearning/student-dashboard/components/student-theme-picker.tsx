import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import PaletteOutlinedIcon from "@mui/icons-material/PaletteOutlined";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import { ERG_SCHEME_IDS, ergSchemes, type ErgScheme } from "@/themes/erg-color-schemes";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";
import type { StudentThemeChoice } from "@/themes/student-theme-store";

const SYSTEM = { label: "Theo máy", hint: "Sáng ban ngày, tối khi máy để chế độ tối" };

/** A tiny page drawn in the scheme's own colours: sidebar, card, primary button, right/wrong marks. */
function Swatch({ scheme, split }: { scheme: ErgScheme; split?: ErgScheme }) {
  const c = scheme.color;
  const ground = split ? `linear-gradient(135deg, ${c.surfaceSubtle} 50%, ${split.color.surfaceSubtle} 50%)` : c.surfaceSubtle;
  const bar = { borderRadius: "3px", height: 6 };
  return (
    <Box aria-hidden sx={{ background: ground, border: `1px solid ${c.border}`, borderRadius: `${t.radius.control}px`, display: "flex", gap: 0.75, height: 64, p: 0.75 }}>
      <Box sx={{ bgcolor: c.surface, borderRadius: "6px", display: "grid", gap: 0.5, p: 0.5, width: 20, alignContent: "start" }}>
        <Box sx={{ ...bar, bgcolor: c.primary }} />
        <Box sx={{ ...bar, bgcolor: c.border, height: 4 }} />
        <Box sx={{ ...bar, bgcolor: c.border, height: 4 }} />
      </Box>
      <Box sx={{ bgcolor: c.surface, border: `1px solid ${c.border}`, borderRadius: "6px", display: "flex", flex: 1, flexDirection: "column", gap: 0.5, p: 0.75 }}>
        <Box sx={{ ...bar, bgcolor: c.text, width: "70%" }} />
        <Box sx={{ ...bar, bgcolor: c.textMuted, height: 4, width: "90%" }} />
        <Box sx={{ display: "flex", gap: 0.5, mt: "auto" }}>
          <Box sx={{ ...bar, bgcolor: c.primary, height: 9, width: "40%" }} />
          <Box sx={{ ...bar, bgcolor: c.success, height: 9, width: "18%" }} />
          <Box sx={{ ...bar, bgcolor: c.danger, height: 9, width: "18%" }} />
        </Box>
      </Box>
    </Box>
  );
}

/** "Giao diện" card on the student's account page: one tap repaints the whole portal. */
export function StudentThemePicker({ choice, onChange, sx }: { choice: StudentThemeChoice; onChange: (next: StudentThemeChoice) => void; sx?: object }) {
  const options: { id: StudentThemeChoice; label: string; hint: string; scheme: ErgScheme; split?: ErgScheme }[] = [
    ...ERG_SCHEME_IDS.map((id) => ({ id, label: ergSchemes[id].label, hint: ergSchemes[id].hint, scheme: ergSchemes[id] })),
    { id: "system", ...SYSTEM, scheme: ergSchemes.light, split: ergSchemes.warm },
  ];
  return (
    <Paper component="section" aria-labelledby="student-theme-title" sx={sx}>
      <Box sx={{ alignItems: "center", borderBottom: `1px solid ${t.color.divider}`, color: "primary.main", display: "flex", gap: 1.25, px: 3, py: 2.25 }}>
        <PaletteOutlinedIcon />
        <Typography id="student-theme-title" component="h2" sx={{ color: "text.primary" }} variant="subtitle1">Giao diện</Typography>
        <Typography color="text.secondary" component="span" sx={{ ml: "auto" }} variant="caption">Bấm là đổi ngay</Typography>
      </Box>
      <Box role="radiogroup" aria-labelledby="student-theme-title" sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(3, minmax(0, 1fr))", md: "repeat(4, minmax(0, 1fr))" }, px: 3, pb: 2.5, pt: 2 }}>
        {options.map((option) => {
          const selected = option.id === choice;
          return (
            <ButtonBase key={option.id} role="radio" aria-checked={selected} onClick={() => onChange(option.id)} sx={{ alignItems: "stretch", border: `2px solid ${selected ? t.color.primary : t.color.border}`, borderRadius: `${t.radius.card}px`, display: "flex", flexDirection: "column", gap: 1, p: 1, textAlign: "left" }}>
              <Swatch scheme={option.scheme} split={option.split} />
              <Box sx={{ alignItems: "center", display: "flex", gap: 0.75 }}>
                <Typography variant="subtitle2" sx={{ flex: 1 }}>{option.label}</Typography>
                {selected ? <CheckRoundedIcon sx={{ color: t.color.primary, fontSize: t.size.iconMd }} /> : null}
              </Box>
              <Typography variant="caption" color="text.secondary">{option.hint}</Typography>
            </ButtonBase>
          );
        })}
      </Box>
    </Paper>
  );
}
