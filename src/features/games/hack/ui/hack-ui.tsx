import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import useMediaQuery from "@mui/material/useMediaQuery";
import type { SxProps, Theme } from "@mui/material/styles";
import { memo, type ReactNode } from "react";

import { monoFontStack } from "@/config/fonts";
import { PET_SPECIES, speciesName } from "@/features/elearning/student-pet/pet-model";
import { HACK_PHONE_MAX_WIDTH, hk } from "@/features/games/hack/hack-tokens";

const c = hk.color;

/** Numbers, passwords, the room code and the clock are set in the mono face; everything else reads in the body face. */
export const MONO = { fontFamily: monoFontStack } as const;
/** Coloured light around the thing that matters now. */
export const glow = (color: string, size = 18) => `0 0 ${size}px ${color}55`;

/** True below 768px: the screens switch to the narrow layout. */
export function useHackPhone() {
  return useMediaQuery(`(max-width:${HACK_PHONE_MAX_WIDTH}px)`, { noSsr: true });
}

export function formatClock(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/** Thousands grouped with a dot, the way Vietnamese pupils write them: "1.250". */
export function formatNumber(value: number) {
  return String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** The room tells nobody's PET but the student's own, so every other player gets one from their id: the same on every screen. */
export function petFor(playerId: string): string {
  let hash = 0;
  for (const char of playerId) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return PET_SPECIES[hash % PET_SPECIES.length].key;
}

/** A PET face in a round frame; the picture is the one the PET pages already ship. */
export function PetAvatar({ species, size = 44, ring = c.border }: { species: string; size?: number; ring?: string }) {
  return (
    <Box
      component="img"
      src={`${import.meta.env.BASE_URL}pets3d/${species}.webp`}
      alt={speciesName(species)}
      draggable={false}
      loading="lazy"
      decoding="async"
      sx={{ width: size, height: size, flex: "none", borderRadius: "50%", objectFit: "cover", bgcolor: c.bg, border: `2px solid ${ring}`, boxSizing: "border-box" }}
    />
  );
}

// Points of the network behind every screen, in a 100 x 60 box; each is wired to the next two.
const NODES: [number, number][] = [[6, 10], [20, 30], [12, 52], [34, 14], [44, 42], [58, 8], [62, 30], [54, 54], [76, 20], [82, 44], [94, 12], [92, 56]];

/** Faint network of nodes behind the content: one static picture, no timers, nothing to switch off for reduced motion. */
const NetworkField = memo(function NetworkField({ color }: { color: string }) {
  return (
    <Box component="svg" aria-hidden viewBox="0 0 100 60" preserveAspectRatio="xMidYMid slice" sx={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", opacity: 0.5 }}>
      {NODES.map(([x, y], index) => NODES.slice(index + 1, index + 3).map(([x2, y2]) => <line key={`${x}-${y}-${x2}-${y2}`} x1={x} y1={y} x2={x2} y2={y2} stroke={color} strokeWidth={0.15} />))}
      {NODES.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={0.7} fill={color} />)}
    </Box>
  );
});

type HackScreenProps = {
  children: ReactNode;
  phone: boolean;
  /** Kept for the screens that named a tone; only `amber` changes the picture. */
  tone?: "green" | "bright" | "amber";
  amber?: boolean;
  center?: boolean;
  sx?: SxProps<Theme>;
  label: string;
};

/** Full-screen game frame: night background, a faint network and scan lines, the content above them. */
export function HackScreen({ children, amber = false, center = false, sx, label }: HackScreenProps) {
  return (
    <Box
      component="main"
      aria-label={label}
      sx={[
        {
          position: "relative",
          minHeight: ["100vh", "100dvh"],
          bgcolor: amber ? c.amberBg : c.bg,
          color: amber ? c.amberText : c.text,
          fontFamily: "inherit",
          lineHeight: "normal",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          alignItems: center ? "center" : "stretch",
          justifyContent: center ? "center" : "flex-start",
          // Scan lines: a 1px darker line every 4px, drawn once by the browser.
          "&::after": { content: '""', position: "absolute", inset: 0, pointerEvents: "none", opacity: 0.25, backgroundImage: `repeating-linear-gradient(0deg, transparent 0 3px, ${c.border} 3px 4px)` },
          // Not the backdrop: its own `position: absolute` would lose to this rule whenever this rule is injected later.
          "& > *:not(svg)": { position: "relative", zIndex: 1 },
        },
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
    >
      <NetworkField color={amber ? c.amberBorder : c.node} />
      {children}
    </Box>
  );
}

/** Card: panel colour, thin border, 14px corners. */
export function Panel({ children, sx, component = "div" }: { children: ReactNode; sx?: SxProps<Theme>; component?: "div" | "section" }) {
  return (
    <Box
      component={component}
      sx={[
        { position: "relative", bgcolor: c.panel, border: `1px solid ${c.border}`, borderRadius: `${hk.radius.panel}px` },
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
    >
      {children}
    </Box>
  );
}

export function WindowTitle({ children }: { children: ReactNode }) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: "6px", padding: "10px 14px", borderBottom: `1px solid ${c.border}`, fontSize: hk.fs[12], color: c.dim }}>
      {[c.red, c.yellow, c.green].map((color) => (
        <Box key={color} component="span" sx={{ width: "10px", height: "10px", borderRadius: "50%", bgcolor: color }} />
      ))}
      <Box component="span" sx={{ marginLeft: "8px" }}>{children}</Box>
    </Box>
  );
}

/** Static block cursor (so reduced motion needs no special case). */
export function Cursor({ color = c.green, fg = c.bg }: { color?: string; fg?: string }) {
  return <Box component="span" sx={{ bgcolor: color, color: fg }}>&nbsp;</Box>;
}

type HackButtonProps = {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  /** green: the one main action; cyan: a second action; red: danger; amber: the lost-connection screen. */
  tone?: "green" | "cyan" | "red" | "amber";
  outline?: boolean;
  phone?: boolean;
  fullWidth?: boolean;
  fontSize?: number;
  minHeight?: number;
  paddingX?: number;
  sx?: SxProps<Theme>;
};

const BUTTON_TONE = { green: c.green, cyan: c.cyan, red: c.red, amber: c.yellow } as const;

/** Game button: filled for the action, outlined for the way out; it lights up under the pointer and the keyboard focus. */
export function HackButton({ children, onClick, disabled, tone = "green", outline, fullWidth, fontSize = hk.fs[18], minHeight = 56, paddingX = 32, sx }: HackButtonProps) {
  const main = BUTTON_TONE[tone];
  return (
    <ButtonBase
      type="button"
      onClick={onClick}
      disabled={disabled}
      sx={[
        {
          minHeight: `${minHeight}px`,
          padding: `0 ${paddingX}px`,
          border: outline ? `1px solid ${tone === "green" ? c.dim : main}` : 0,
          borderRadius: `${hk.radius.chip}px`,
          bgcolor: outline ? "transparent" : disabled ? c.disabled : main,
          color: outline ? (tone === "green" ? c.text : main) : disabled ? c.dim : c.bg,
          fontFamily: "inherit",
          fontSize,
          fontWeight: hk.font.weightBold,
          width: fullWidth ? "100%" : undefined,
          transition: "box-shadow .15s",
          "&:hover": { boxShadow: glow(main) },
          "&.Mui-focusVisible": { outline: `2px solid ${c.white}`, outlineOffset: "2px", boxShadow: glow(main) },
        },
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
    >
      {children}
    </ButtonBase>
  );
}

export function Chip({ children, color, solid, sx }: { children: ReactNode; color: string; solid?: boolean; sx?: SxProps<Theme> }) {
  return (
    <Box
      component="span"
      sx={[
        { bgcolor: solid ? color : "transparent", color: solid ? c.bg : color, border: solid ? 0 : `1px solid ${color}`, padding: solid ? "4px 10px" : "3px 10px", borderRadius: `${hk.radius.chip}px` },
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
    >
      {children}
    </Box>
  );
}

/** A status line: coloured tag, then the words. */
export function TermLine({ tag, color = c.green, children }: { tag: string; color?: string; children: ReactNode }) {
  return (
    <Box>
      <Box component="span" sx={{ color, ...MONO }}>{tag}</Box> {children}
    </Box>
  );
}
