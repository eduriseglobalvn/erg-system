import { Fragment } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import PaletteOutlinedIcon from "@mui/icons-material/PaletteOutlined";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import { useNoelPhase } from "@/themes/use-noel-phase";
import { useNewYearPhase } from "@/themes/use-new-year-phase";
import { usePart } from "@/components/seasonal/new-year/pack";
import { ERG_SCHEME_IDS, ergSchemes } from "@/themes/erg-color-schemes";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";
import { thSwatches } from "@/themes/erg-new-year-swatches";
import { noelSwatches } from "@/themes/erg-seasonal-noel-student";
import type { StudentThemeChoice, StudentThemeControls } from "@/themes/student-theme-store";

const SYSTEM = { label: "Theo máy", hint: "Sáng ban ngày, tối khi máy để chế độ tối" };

const NOEL_TILES = [
  { look: "auto", label: "Tự động", hint: "Sáng ban ngày, đêm tuyết từ 18 giờ", scheme: noelSwatches.day, split: noelSwatches.evening },
  { look: "day", label: "Ban ngày", hint: "Nhà ga trong nắng", scheme: noelSwatches.day, split: undefined },
  { look: "evening", label: "Đêm Giáng sinh", hint: "Đêm tuyết, trăng sao", scheme: noelSwatches.evening, split: undefined },
] as const;

const newYearLooks = (swatches: { day: SwatchColors; evening: SwatchColors }) => [
  // The evening look darkens only the menu and banner, so only the miniature's menu goes dark.
  { look: "auto", label: "Tự động", hint: "Sáng ban ngày, lên đèn từ 18 giờ", scheme: swatches.day, split: undefined, menu: `linear-gradient(135deg, ${swatches.day.color.surface} 50%, ${swatches.evening.color.surface} 50%)` },
  { look: "day", label: "Ban ngày", hint: "Ngày Tết trong nắng", scheme: swatches.day, split: undefined },
  { look: "evening", label: "Buổi tối", hint: "Đêm Tết lên đèn", scheme: swatches.day, split: undefined, menu: swatches.evening.color.surface },
] as const;

type SwatchColors = { color: Record<"surfaceSubtle" | "surface" | "border" | "primary" | "text" | "textMuted" | "success" | "danger", string> };

/** A tiny page drawn in the scheme's own colours: sidebar, card, primary button, right/wrong marks. */
function Swatch({ scheme, split, menu }: { scheme: SwatchColors; split?: SwatchColors; menu?: string }) {
  const c = scheme.color;
  const ground = split ? `linear-gradient(135deg, ${c.surfaceSubtle} 50%, ${split.color.surfaceSubtle} 50%)` : c.surfaceSubtle;
  const bar = { borderRadius: "3px", height: 6 };
  return (
    <Box aria-hidden sx={{ background: ground, border: `1px solid ${c.border}`, borderRadius: `${t.radius.control}px`, display: "flex", gap: 0.75, height: { xs: 48, md: 52 }, p: 0.5 }}>
      <Box data-menu sx={{ background: menu ?? c.surface, borderRadius: "6px", display: "grid", gap: 0.5, p: 0.5, width: 20, alignContent: "start" }}>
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

type Tile = { key: string; label: string; hint: string; scheme: SwatchColors; split?: SwatchColors; menu?: string; selected: boolean; disabled?: boolean; pick: () => void };

function ThemeTile({ label, hint, scheme, split, menu, selected, disabled, pick }: Tile) {
  return (
    <ButtonBase role="radio" aria-checked={selected} disabled={disabled} onClick={pick} sx={{ alignItems: "stretch", border: `2px solid ${selected ? t.color.primary : t.color.border}`, borderRadius: `${t.radius.card}px`, display: "flex", flexDirection: "column", gap: 0.5, justifyContent: "flex-start", opacity: disabled ? 0.5 : 1, p: 0.75, textAlign: "left" }}>
      <Swatch scheme={scheme} split={split} menu={menu} />
      <Box sx={{ alignItems: "center", display: "flex", gap: 0.75 }}>
        <Typography variant="subtitle2" sx={{ flex: 1 }}>{label}</Typography>
        {selected ? <CheckRoundedIcon sx={{ color: t.color.primary, fontSize: t.size.iconMd }} /> : null}
      </Box>
      <Typography variant="caption" color="text.secondary" sx={{ display: { xs: "none", sm: "block" } }}>{hint}</Typography>
    </ButtonBase>
  );
}

/** "Giao diện" card on the student's account page: one tap repaints the whole portal. */
export function StudentThemePicker({ choice, onChange, noelLook, onNoelLookChange, sx }: StudentThemeControls & { sx?: object }) {
  // In a season the default look is the seasonal one, so its tiles stand in for "Sáng"; out of season they wait, locked, under the others.
  const noel = useNoelPhase() !== null;
  const newYear = useNewYearPhase() !== null;
  // In New Year the day's own miniatures, once its chunk is here; the boats' otherwise.
  const swatches = usePart("chrome")?.swatches ?? thSwatches;
  const seasons = [
    { title: "Giao diện Noel", reopens: "20/12", running: noel, looks: NOEL_TILES },
    { title: "Giao diện năm mới", reopens: "27/12", running: newYear, looks: newYearLooks(swatches) },
  ];
  const running = seasons.find((group) => group.running);
  const tile = (id: StudentThemeChoice, rest: Pick<Tile, "label" | "hint" | "scheme" | "split">): Tile => ({ ...rest, key: id, selected: id === choice, pick: () => onChange(id) });
  const tiles = [
    ...ERG_SCHEME_IDS.filter((id) => !running || id !== "light").map((id) => tile(id, { label: ergSchemes[id].label, hint: ergSchemes[id].hint, scheme: ergSchemes[id] })),
    tile("system", { ...SYSTEM, scheme: ergSchemes.light, split: ergSchemes.warm }),
  ];
  const seasonGroup = ({ title, reopens, running: open, looks }: (typeof seasons)[number]) => (
    <>
      <Box sx={{ alignItems: "baseline", display: "flex", gap: 1, gridColumn: "1 / -1" }}>
        <Typography component="p" variant="subtitle2">{title}</Typography>
        {open ? null : <Typography color="text.secondary" component="span" variant="caption">Mở lại vào {reopens}</Typography>}
      </Box>
      {looks.map(({ look, ...props }) => (
        <ThemeTile key={look} {...props} disabled={!open} selected={open && choice === "light" && noelLook === look} pick={() => { onChange("light"); onNoelLookChange(look); }} />
      ))}
    </>
  );
  const groups = [
    ...(running ? [seasonGroup(running)] : []),
    tiles.map(({ key, ...props }) => <ThemeTile key={key} {...props} />),
    ...seasons.filter((group) => group !== running).map(seasonGroup),
  ];
  return (
    <Paper component="section" aria-labelledby="student-theme-title" sx={sx}>
      <Box sx={{ alignItems: "center", borderBottom: `1px solid ${t.color.divider}`, color: "primary.main", display: "flex", gap: 1.25, px: 3, py: 2.25 }}>
        <PaletteOutlinedIcon />
        <Typography id="student-theme-title" component="h2" sx={{ color: "text.primary" }} variant="subtitle1">Giao diện</Typography>
        <Typography color="text.secondary" component="span" sx={{ ml: "auto" }} variant="caption">Bấm là đổi ngay</Typography>
      </Box>
      <Box role="radiogroup" aria-labelledby="student-theme-title" sx={{ display: "grid", gap: { xs: 1, md: 1.5 }, gridTemplateColumns: { xs: "repeat(3, minmax(0, 1fr))", md: "repeat(4, minmax(0, 1fr))" }, px: { xs: 2, md: 3 }, pb: 2.5, pt: 2 }}>
        {groups.map((group, index) => (
          <Fragment key={index}>
            {index ? <Box aria-hidden sx={{ borderTop: `1px solid ${t.color.border}`, gridColumn: "1 / -1" }} /> : null}
            {group}
          </Fragment>
        ))}
      </Box>
    </Paper>
  );
}
