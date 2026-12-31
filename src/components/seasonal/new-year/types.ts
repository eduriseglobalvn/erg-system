/*
 * Props of every part of a Tet theme. Type-only. Each theme folder (thuyen, mai, san) holds the same files,
 * each with one default export:
 *   login.tsx           ComponentType<LoginProps>
 *   student-banner.tsx  ComponentType<StudentBannerProps>   root: data-testid="new-year-banner"
 *   staff-banner.tsx    ComponentType<StaffBannerProps>     root: data-testid="new-year-staff"
 *   greeting.tsx        ComponentType<GreetingProps>        built on shared/greeting-popup
 *   chrome.tsx          ChromePart
 *   quiz.tsx            QuizPart
 *   leave.tsx           ComponentType<LeaveProps>           root: data-testid="new-year-leave"
 * Parts are presentational: data arrives as props; no imports from features.
 */
import type { ComponentType } from "react";
import type { SvgIconProps } from "@mui/material/SvgIcon";
import type { SystemStyleObject } from "@mui/system";
import type { Theme } from "@mui/material/styles";

import type { NewYearPhase } from "@/domain/seasonal/new-year-season";
import type { NoelTime } from "@/domain/seasonal/noel-season";
import type { QuizSeasonScene } from "@/domain/seasonal/quiz-season";

import type { NewYearIconName } from "./shared/icon-labels";

export type { NewYearIconName, NewYearPhase };
/** "evening" from 18:00 to 05:59 (students may pick by hand). Staff chrome and staff banner follow it too. */
export type SeasonTime = NoelTime;

/** What the calendar says, kept current across midnight by the caller. */
export type SeasonMoment = {
  phase: NewYearPhase;
  time: SeasonTime;
  /** Narrow screen (below the md breakpoint). */
  phone: boolean;
  /** The day shown, local. */
  date: Date;
  /** The year being welcomed (2027). Never write it as a literal in text. */
  year: number;
  daysLeft: number;
  /** "Còn N ngày nữa là đến năm Y" or "Chúc mừng năm mới Y"; draw it with shared/greeting-line. */
  greeting: string;
  /** The day's own line; absent (a day outside the table): the part keeps its fixed words. */
  line?: string;
  /** Tết Nguyên Đán: no solar-year wording. */
  lunar?: boolean;
};

export type LoginProps = SeasonMoment & {
  /** The sign-in form itself, not another auth screen. */
  signIn: boolean;
};

export type HandedIn = { id: string; /** 1-based place in hand-in order. */ n: number };
export type NextHomework = { title: string; dueLabel?: string; overdue: boolean };

export type StudentBannerProps = SeasonMoment & {
  /** Given name, "" when unknown. */
  name: string;
  /** "loading" and "failed": done and total are 0, show title/detail only. */
  state: "ready" | "loading" | "failed";
  done: number;
  total: number;
  /** Count at the last visit; equals `done` on a first visit. Higher `done` means: play the hand-in once. */
  prevDone: number;
  /** Older assignments are still on the server. */
  more: boolean;
  /** The newest handed-in assignments (six at most), oldest first. */
  items: HandedIn[];
  next: NextHomework | null;
  /** Ready-made words for the numbers (also covers loading, failed, empty and all done). */
  title: string;
  detail: string;
};

export type StaffBannerProps = SeasonMoment & {
  /** Opens the prefilled compose screen. Absent: this account may not send, so no button. */
  onWish?: () => void;
};

export type GreetingRole = "student" | "teacher" | "admin";
export type GreetingProps = {
  role: GreetingRole;
  /** Given name, "" when unknown. */
  name: string;
  time: SeasonTime;
  year: number;
  /** Pass to the popup shell: it calls it once the popup is on screen (the sign-in is then answered). */
  onShown: () => void;
};

export type LeaveProps = { time: SeasonTime; year: number };

export type ChromeSx = SystemStyleObject<Theme>;
export type ChromeLook = {
  /** The same ground and the text straight on it, for the MUI palette: its colours are real values, out of reach of CSS variables. */
  pageText?: { error: string; ground: string; secondary: string };
  /** Staff shell behind and above the pages. */
  pageSx?: ChromeSx;
  /** Sidebar card (also collapsed, and the phone drawer). Staff: ".erg-nav-bottom", ".erg-nav-badge", ".erg-brand-tile", "[aria-current='page']". */
  sidebarSx: ChromeSx;
  /** Phone dock: "& > button", "& > button[data-selected]". */
  dockSx: ChromeSx;
  /** Tiles of the phone menu sheet. */
  tileSx: { icon: ChromeSx; badge: ChromeSx };
  /** Staff only: the whole phone menu sheet, on its paper; the parts carry data-erg-sheet. */
  menuSx?: ChromeSx;
  /** Art above the brand header. */
  Top?: ComponentType;
  /** Art at the foot of the sidebar. */
  Foot?: ComponentType<{ collapsed: boolean }>;
};

export type ThemeSwatch = {
  color: Record<"surfaceSubtle" | "surface" | "border" | "primary" | "text" | "textMuted" | "success" | "danger", string>;
};

export type ChromePart = {
  /** Menu icons by name (shared/icon-labels). A missing name keeps the default icon. Stable component references. */
  icons: Partial<Record<NewYearIconName, ComponentType<SvgIconProps>>>;
  staff: (time: SeasonTime) => ChromeLook;
  student: (time: SeasonTime) => ChromeLook;
  /** The two tiles of the student's theme picker. */
  swatches: Record<SeasonTime, ThemeSwatch>;
};

export type QuizSceneProps = { season: QuizSeasonScene };
export type QuizRailProps = { answered: number; total: number; phone: boolean; time: SeasonTime };
export type QuizListProps = { done: number; total: number; more: boolean; phone: boolean; time: SeasonTime };
export type QuizPart = {
  Welcome: ComponentType<QuizSceneProps>;
  Arrival: ComponentType<QuizSceneProps>;
  /** Wrap in shared/quiz-rail for the progressbar semantics. */
  Rail: ComponentType<QuizRailProps>;
  ListBand: ComponentType<QuizListProps>;
  Ground: ComponentType<{ time: SeasonTime; phone: boolean }>;
};

export type NewYearParts = {
  login: ComponentType<LoginProps>;
  "student-banner": ComponentType<StudentBannerProps>;
  "staff-banner": ComponentType<StaffBannerProps>;
  greeting: ComponentType<GreetingProps>;
  chrome: ChromePart;
  quiz: QuizPart;
  leave: ComponentType<LeaveProps>;
};
export type NewYearPartName = keyof NewYearParts;
