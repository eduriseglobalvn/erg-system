// Colour schemes of the student portal (design: "Theme cổng học sinh ERG", approved 10/12/2026).
// "light" is the app default and the only scheme staff portals ever see; its values are the canvas palette.
import { alpha } from "@mui/material/styles";

export const ERG_SCHEME_IDS = ["light", "sepia", "mint", "dim", "warm", "night", "forest", "plum"] as const;
export type ErgSchemeId = (typeof ERG_SCHEME_IDS)[number];
/** What can be painted: a scheme the student picks, or a seasonal one that stands in for "light" and is never offered. */
export type ErgActiveScheme = ErgSchemeId | "noel" | "new-year";

type Tint = { bg: string; color: string; dot: string };

const lightColor = {
  primary: "#0071E3",
  primaryHover: "#0058B0",
  primarySoft: "#D2E6FC",
  primarySofter: "#EBF4FE",
  // Text and icons on a solid primary fill.
  onPrimary: "#FFFFFF",
  brandRed: "#D92D20",
  brandRedHover: "#B42318",
  brandRedSoft: "rgba(217, 45, 32, 0.09)",
  surface: "#FFFFFF",
  surfaceRaised: "#FFFFFF",
  surfaceSubtle: "#F5F5F7",
  surfaceMuted: "#FAFAFC",
  border: "#E3E3E8",
  borderStrong: "#D0D0D6",
  divider: "#EDEDF0",
  text: "#1D1D1F",
  textSecondary: "#424245",
  textMuted: "#6E6E73",
  textSoft: "#86868B",
  navText: "#3A3A3C",
  success: "#16A34A",
  successSoft: "rgba(22, 163, 74, 0.11)",
  warning: "#D97706",
  warningSoft: "rgba(217, 119, 6, 0.12)",
  danger: "#D92D20",
  dangerSoft: "rgba(217, 45, 32, 0.1)",
  info: "#0284C7",
  infoSoft: "rgba(2, 132, 199, 0.1)",
  skeleton: "rgba(15, 23, 42, 0.08)",
};

export type ErgSchemeColor = { [K in keyof typeof lightColor]: string };
type TintKey = "success" | "warning" | "error" | "info" | "neutral";

// Rank and streak accents (design H08-H18). Their light values are dark inks and pale tints, unreadable or glaring on a
// dark card, so dark schemes swap in light inks and translucent tints.
const lightAccent = {
  tierTitle: { go: "#6E4520", sat: "#4A515B", dong: "#8A431A", bac: "#5E6778", vang: "#7A5A00", bk: "#227A72", lb: "#0F5A3F", kc: "#3B52C8", ct: "#7A1FA2" },
  tierTint: { go: "#F7EFE7", sat: "#F0F2F4", dong: "#FBF1E9", bac: "#F3F5F8", vang: "#FFF8E1", bk: "#E9F8F5", lb: "#E8F8F1", kc: "#EDF2FF", ct: "#FBEFFD" },
  fire: { chip: "#FFEDD5", card: "#FFF7ED", border: "#FED7AA", ink: "#9A3412", icon: "#EA580C" },
};
type ErgAccent = { [G in keyof typeof lightAccent]: { [K in keyof (typeof lightAccent)[G]]: string } };
const darkAccent: ErgAccent = {
  tierTitle: { go: "#E0B48A", sat: "#C3CAD3", dong: "#F2AE7E", bac: "#CED5DF", vang: "#F5CF5C", bk: "#86DED2", lb: "#8FE3BC", kc: "#A9BEFF", ct: "#E9A8F5" },
  tierTint: {
    go: "rgba(139, 90, 43, 0.18)", sat: "rgba(91, 99, 110, 0.18)", dong: "rgba(180, 99, 43, 0.18)", bac: "rgba(138, 148, 166, 0.18)",
    vang: "rgba(201, 138, 4, 0.18)", bk: "rgba(46, 143, 134, 0.18)", lb: "rgba(24, 128, 90, 0.18)", kc: "rgba(59, 108, 240, 0.18)", ct: "rgba(176, 38, 107, 0.18)",
  },
  fire: { chip: "rgba(234, 88, 12, 0.2)", card: "rgba(234, 88, 12, 0.12)", border: "rgba(234, 88, 12, 0.4)", ink: "#FDBA74", icon: "#FB923C" },
};
type ShadowKey = "xs" | "sm" | "md" | "float" | "focus";

export interface ErgScheme {
  label: string;
  hint: string;
  dark: boolean;
  color: ErgSchemeColor;
  statusTint: Record<TintKey, Tint>;
  shadow: Record<ShadowKey, string>;
  accent: ErgAccent;
}

const light: ErgScheme = {
  label: "Sáng",
  hint: "Mặc định",
  dark: false,
  color: lightColor,
  statusTint: {
    success: { bg: "#DCFAE5", color: "#04250E", dot: "#16A34A" },
    warning: { bg: "#FFFBEB", color: "#92400E", dot: "#D97706" },
    error: { bg: "#FFEDEA", color: "#831C1E", dot: "#D92D20" },
    info: { bg: "#EBF4FE", color: "#004A94", dot: "#0071E3" },
    neutral: { bg: "#F1F3F5", color: "#4B5563", dot: "#9CA3AF" },
  },
  shadow: {
    xs: "0 1px 2px rgba(15, 23, 42, 0.04)",
    sm: "0 8px 24px rgba(15, 23, 42, 0.06)",
    md: "0 18px 48px rgba(15, 23, 42, 0.1)",
    float: "0 1px 2px rgba(16, 24, 40, 0.04), 0 12px 32px rgba(16, 24, 40, 0.08)",
    focus: "0 0 0 3px rgba(0, 113, 227, 0.16)",
  },
  accent: lightAccent,
};

/** "#0071E3" -> "0 113 227", the channel form `rgb(<channels> / <alpha>)` takes. */
export function hexChannels(hex: string) {
  const n = Number.parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}

const rgba = (hex: string, a: number) => `rgba(${hexChannels(hex).replaceAll(" ", ", ")}, ${a})`;

type Status = [main: string, bg: string, ink: string];
interface Seed {
  label: string;
  hint: string;
  dark: boolean;
  page: string;
  muted: string;
  card: string;
  raised: string;
  border: [soft: string, strong: string, divider: string];
  text: [main: string, secondary: string, muted: string, soft: string];
  primary: [main: string, hover: string, soft: string, softer: string, on: string];
  success: Status;
  warning: Status;
  danger: [...Status, hover: string];
  info: Status;
}

function scheme(s: Seed): ErgScheme {
  const [primary] = s.primary;
  const soft = s.dark ? 0.16 : 0.11;
  const shade = s.dark ? "0, 0, 0" : "60, 40, 10";
  const depth = s.dark ? [0.3, 0.35, 0.5, 0.45] : [0.04, 0.06, 0.1, 0.08];
  const tint = ([main, bg, color]: readonly string[]): Tint => ({ bg, color, dot: main });
  return {
    label: s.label,
    hint: s.hint,
    dark: s.dark,
    color: {
      primary,
      primaryHover: s.primary[1],
      primarySoft: s.primary[2],
      primarySofter: s.primary[3],
      onPrimary: s.primary[4],
      brandRed: s.danger[0],
      brandRedHover: s.danger[3],
      brandRedSoft: rgba(s.danger[0], soft),
      surface: s.card,
      surfaceRaised: s.raised,
      surfaceSubtle: s.page,
      surfaceMuted: s.muted,
      border: s.border[0],
      borderStrong: s.border[1],
      divider: s.border[2],
      text: s.text[0],
      textSecondary: s.text[1],
      textMuted: s.text[2],
      textSoft: s.text[3],
      navText: s.text[1],
      success: s.success[0],
      successSoft: rgba(s.success[0], soft),
      warning: s.warning[0],
      warningSoft: rgba(s.warning[0], soft),
      danger: s.danger[0],
      dangerSoft: rgba(s.danger[0], soft),
      info: s.info[0],
      infoSoft: rgba(s.info[0], soft),
      skeleton: s.dark ? "rgba(255, 255, 255, 0.1)" : rgba(s.text[0], 0.08),
    },
    statusTint: {
      success: tint(s.success),
      warning: tint(s.warning),
      error: tint(s.danger),
      info: tint(s.info),
      neutral: { bg: s.dark ? s.raised : s.border[2], color: s.text[1], dot: s.text[3] },
    },
    shadow: {
      xs: `0 1px 2px rgba(${shade}, ${depth[0]})`,
      sm: `0 8px 24px rgba(${shade}, ${depth[1]})`,
      md: `0 18px 48px rgba(${shade}, ${depth[2]})`,
      float: `0 1px 2px rgba(${shade}, ${depth[0]}), 0 12px 32px rgba(${shade}, ${depth[3]})`,
      focus: `0 0 0 3px ${rgba(primary, s.dark ? 0.32 : 0.16)}`,
    },
    accent: s.dark ? darkAccent : lightAccent,
  };
}

export const ergSchemes: Record<ErgActiveScheme, ErgScheme> = {
  light,
  // "Chuyến tàu Noel" (approved mockup 22/12/2026): teal from the train picture, amber for the lit windows.
  noel: scheme({
    label: "Noel", hint: "", dark: false,
    page: "#F1F9F9", muted: "#F7FCFC", card: "#FFFFFF", raised: "#FFFFFF",
    border: ["#D3E8EA", "#B5D3D7", "#E3EEEF"],
    text: ["#0B1F24", "#1E3A41", "#4A6268", "#6B8288"],
    primary: ["#0F4C5C", "#0B3A47", "#C4E9EC", "#E6FAFB", "#FFFFFF"],
    success: ["#1A7F43", "#D6F0DE", "#0F4A26"],
    warning: ["#A86400", "#FCE8BF", "#4F3606"],
    danger: ["#B23A48", "#FBE9EB", "#7A2330", "#8F2C38"],
    info: ["#1B6F7A", "#E6FAFB", "#0F4C5C"],
  }),
  // The Tet themes: the light scheme with a lacquer red accent on a cream page.
  "new-year": {
    ...light,
    label: "Năm mới",
    hint: "",
    color: { ...lightColor, primary: "#A8322A", primaryHover: "#7E211D", primarySoft: "#EFCFC0", primarySofter: "#F6E3DA", surfaceSubtle: "#FDF7EE", surfaceMuted: "#FDF7EE" },
    statusTint: { ...light.statusTint, info: { bg: "#F6E3DA", color: "#7E211D", dot: "#A8322A" } },
  },
  sepia: scheme({
    label: "Giấy ấm", hint: "Sáng dịu, nền kem", dark: false,
    page: "#F1EBE0", muted: "#F8F3EA", card: "#FFFCF6", raised: "#FFFCF6",
    border: ["#E2D7C6", "#CDBFA9", "#ECE3D5"],
    text: ["#2B2620", "#4A4238", "#6B6154", "#857A6B"],
    primary: ["#0A66C2", "#08529C", "#C9DCF0", "#E2ECF6", "#FFFFFF"],
    success: ["#1F7A3A", "#E3F0DF", "#1D4F27"],
    warning: ["#9A5B00", "#F6E7CB", "#6B3F00"],
    danger: ["#B42318", "#F7E1DC", "#7A1F14", "#8F1B12"],
    info: ["#0369A1", "#DDEBF3", "#0B4566"],
  }),
  mint: scheme({
    label: "Bạc hà", hint: "Sáng dịu, ánh xanh lá", dark: false,
    page: "#EAF3EE", muted: "#F2F8F4", card: "#FBFEFC", raised: "#FBFEFC",
    border: ["#CFE0D6", "#B5CCBF", "#DEEAE3"],
    text: ["#1B2A22", "#3A4A41", "#5C6E64", "#7A8C82"],
    primary: ["#0A6FD6", "#0858AB", "#C6DDF7", "#DDEBFA", "#FFFFFF"],
    success: ["#1A7F43", "#D6F0DE", "#0F4A26"],
    warning: ["#A86400", "#FBF0D0", "#7A4A00"],
    danger: ["#C4281C", "#FBE3DF", "#7F1D15", "#9E1F15"],
    info: ["#0369A1", "#DDEBFA", "#0B4A8C"],
  }),
  dim: scheme({
    label: "Xám dịu", hint: "Tối vừa, xám đá", dark: true,
    page: "#22272E", muted: "#333A43", card: "#2D333B", raised: "#39414B",
    border: ["#545D69", "#6A7482", "#414954"],
    text: ["#E6EBF1", "#BEC7D1", "#9AA7B5", "#7F8B99"],
    primary: ["#6CB6FF", "#8CC6FF", "#34506F", "#2A405A", "#0B1B2E"],
    success: ["#57C987", "#23482F", "#A5EBC0"],
    warning: ["#F2B950", "#4C3D1F", "#FAD78C"],
    danger: ["#FF8585", "#55292C", "#FFBDBD", "#FFA3A3"],
    info: ["#63C3F2", "#213F54", "#A9DEF8"],
  }),
  warm: scheme({
    label: "Tối ấm", hint: "Nâu than ấm", dark: true,
    page: "#181513", muted: "#2E2924", card: "#28231F", raised: "#352F29",
    border: ["#524A40", "#6B6156", "#3D362F"],
    text: ["#F3EEE7", "#D2CABE", "#AAA194", "#8C8377"],
    primary: ["#5DAEFF", "#85C2FF", "#2F4865", "#24384F", "#0B1A2E"],
    success: ["#5FCF85", "#22452E", "#A5EBBD"],
    warning: ["#F5B94E", "#4E3D1C", "#FAD78C"],
    danger: ["#FF8A80", "#552822", "#FFBDB6", "#FFA89F"],
    info: ["#62BDEB", "#1F3A4A", "#A6DBF5"],
  }),
  night: scheme({
    label: "Đêm xanh", hint: "Xanh đêm sâu", dark: true,
    page: "#0E1626", muted: "#1F2D45", card: "#1A263C", raised: "#25344F",
    border: ["#3F5174", "#566A90", "#2B3B58"],
    text: ["#E9EFF9", "#BCC8DC", "#909EB6", "#74829B"],
    primary: ["#6AB2FF", "#90C6FF", "#284C7C", "#1E3C64", "#0A1830"],
    success: ["#52CC92", "#174533", "#9BEBC4"],
    warning: ["#EFBB52", "#46381C", "#F8D68A"],
    danger: ["#FF8794", "#522438", "#FFBBC4", "#FFA6B0"],
    info: ["#5CC6F4", "#163A54", "#A4E0FA"],
  }),
  forest: scheme({
    label: "Rừng đêm", hint: "Xanh rêu sâu", dark: true,
    page: "#0F1A16", muted: "#20332C", card: "#1B2B25", raised: "#263B33",
    border: ["#41594D", "#587265", "#2D4239"],
    text: ["#E8F2EC", "#BACBC1", "#8FA398", "#74877C"],
    primary: ["#62C6F2", "#8AD6F7", "#205668", "#184454", "#06202B"],
    success: ["#7EDD86", "#25502B", "#B7F2BC"],
    warning: ["#F0C052", "#48411E", "#F8DA8E"],
    danger: ["#FF8A80", "#542A26", "#FFBDB6", "#FFA89F"],
    info: ["#62C6F2", "#184454", "#A8E2F8"],
  }),
  plum: scheme({
    label: "Tím đêm", hint: "Tím hoàng hôn", dark: true,
    page: "#17131F", muted: "#2C253D", card: "#262034", raised: "#332B46",
    border: ["#52476C", "#6A5E87", "#3A3050"],
    text: ["#EFEAF8", "#C8C0DC", "#9E94B7", "#81779A"],
    primary: ["#AC9EFF", "#C3B8FF", "#483E82", "#383068", "#15103A"],
    success: ["#5FD39A", "#1F4636", "#A8EDC9"],
    warning: ["#F2BE5A", "#4A3B22", "#F9D892"],
    danger: ["#FF8AA0", "#56263E", "#FFBFCC", "#FFA9BA"],
    info: ["#7CC4F6", "#263E5E", "#B6DEFA"],
  }),
};

const HEX6 = /^#[0-9a-fA-F]{6}$/;

/** Every themed value of a scheme as `[custom property, value]`; solid colours also get a `-rgb` channel twin for `ergAlpha`. */
function schemeEntries(s: ErgScheme): [string, string][] {
  const out: [string, string][] = [];
  const push = (name: string, value: string) => {
    out.push([name, value]);
    if (HEX6.test(value)) out.push([`${name}-rgb`, hexChannels(value)]);
  };
  for (const [key, value] of Object.entries(s.color)) push(`--erg-color-${key}`, value);
  for (const [name, tint] of Object.entries(s.statusTint)) for (const [part, value] of Object.entries(tint)) push(`--erg-tint-${name}-${part}`, value);
  for (const [key, value] of Object.entries(s.shadow)) push(`--erg-shadow-${key}`, value);
  for (const [group, values] of Object.entries(s.accent)) for (const [key, value] of Object.entries(values)) push(`--erg-${group}-${key}`, value);
  return out;
}

/** Custom properties that turn the token set into `id`; empty for "light" because every token falls back to it. */
export function ergSchemeCssVars(id: ErgActiveScheme): Record<string, string> {
  return id === "light" ? {} : Object.fromEntries(schemeEntries(ergSchemes[id]));
}

const ref = <T extends Record<string, string>>(prefix: string, values: T) =>
  Object.fromEntries(Object.entries(values).map(([key, value]) => [key, `var(--erg-${prefix}-${key}, ${value})`])) as { [K in keyof T]: string };

const tintRef = (name: TintKey) => ref(`tint-${name}`, light.statusTint[name]);

/** Token values as `var(--erg-…, <light value>)`: they follow the active scheme and render light where none is set. */
export const ergSchemeRefs = {
  color: ref("color", light.color),
  statusTint: { success: tintRef("success"), warning: tintRef("warning"), error: tintRef("error"), info: tintRef("info"), neutral: tintRef("neutral") },
  shadow: ref("shadow", light.shadow),
  tierTitle: ref("tierTitle", lightAccent.tierTitle),
  tierTint: ref("tierTint", lightAccent.tierTint),
  fire: ref("fire", lightAccent.fire),
};

/** Light values as plain colours, for places CSS variables cannot reach: SVG attributes, chart props, exported files. */
export const ergLightColor: ErgSchemeColor = light.color;
/** Light status tints as plain colours: quiz templates store them as data and measure contrast on them. */
export const ergLightTint = light.statusTint;

const TOKEN_REF = /^var\((--erg-[A-Za-z-]+), (#[0-9a-fA-F]{6})\)$/;

/** Drop-in for MUI `alpha()` that also takes themed tokens, which MUI cannot parse because they are `var()`. */
export function ergAlpha(color: string, opacity: number) {
  const token = TOKEN_REF.exec(color);
  return token ? `rgb(var(${token[1]}-rgb, ${hexChannels(token[2])}) / ${opacity})` : alpha(color, opacity);
}
