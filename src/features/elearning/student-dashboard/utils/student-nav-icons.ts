import type { ComponentType } from "react";
import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import AssignmentRoundedIcon from "@mui/icons-material/AssignmentRounded";
import ChatBubbleOutlineRoundedIcon from "@mui/icons-material/ChatBubbleOutlineRounded";
import ChatBubbleRoundedIcon from "@mui/icons-material/ChatBubbleRounded";
import EmojiEventsOutlinedIcon from "@mui/icons-material/EmojiEventsOutlined";
import EmojiEventsRoundedIcon from "@mui/icons-material/EmojiEventsRounded";
import ForumOutlinedIcon from "@mui/icons-material/ForumOutlined";
import ForumRoundedIcon from "@mui/icons-material/ForumRounded";
import GradeOutlinedIcon from "@mui/icons-material/GradeOutlined";
import GradeRoundedIcon from "@mui/icons-material/GradeRounded";
import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import HomeRoundedIcon from "@mui/icons-material/HomeRounded";
import InboxOutlinedIcon from "@mui/icons-material/InboxOutlined";
import InboxRoundedIcon from "@mui/icons-material/InboxRounded";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";
import SchoolRoundedIcon from "@mui/icons-material/SchoolRounded";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import StorefrontRoundedIcon from "@mui/icons-material/StorefrontRounded";
import type { SvgIconProps } from "@mui/material/SvgIcon";

import HelpOutlineRoundedIcon from "@mui/icons-material/HelpOutlineRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import NotificationsNoneRoundedIcon from "@mui/icons-material/NotificationsNoneRounded";
import SportsEsportsOutlinedIcon from "@mui/icons-material/SportsEsportsOutlined";

import { usePart } from "@/components/seasonal/new-year/pack";
import type { NewYearIconName } from "@/components/seasonal/new-year/types";
import { useNoelPhase } from "@/themes/use-noel-phase";
import { NoelBellIcon, NoelGamesIcon, NoelHelpIcon, NoelSettingsIcon, NoelSignOutIcon, STUDENT_NOEL_ICONS } from "@/features/elearning/student-dashboard/utils/student-noel-icons";
import type { StudentPageKey } from "@/features/elearning/student-dashboard/types/dashboard-view-types";

type Icon = ComponentType<SvgIconProps>;

type NavIcons = Partial<Record<StudentPageKey, { icon: Icon; activeIcon: Icon }>>;

/** Canvas icon table (spec 8): outlined at rest, filled (Rounded) when the item is selected. */
const DEFAULT_ICONS: NavIcons = {
  announcements: { icon: InboxOutlinedIcon, activeIcon: InboxRoundedIcon },
  assignments: { icon: AssignmentOutlinedIcon, activeIcon: AssignmentRoundedIcon },
  discussion: { icon: ForumOutlinedIcon, activeIcon: ForumRoundedIcon },
  messages: { icon: ChatBubbleOutlineRoundedIcon, activeIcon: ChatBubbleRoundedIcon },
  overview: { icon: HomeOutlinedIcon, activeIcon: HomeRoundedIcon },
  practice: { icon: SchoolOutlinedIcon, activeIcon: SchoolRoundedIcon },
  ranking: { icon: EmojiEventsOutlinedIcon, activeIcon: EmojiEventsRoundedIcon },
  scores: { icon: GradeOutlinedIcon, activeIcon: GradeRoundedIcon },
  shop: { icon: StorefrontOutlinedIcon, activeIcon: StorefrontRoundedIcon },
};

// Items with no Noel drawing (Tin nhắn) keep their default icon.
const NOEL_ICONS: NavIcons = { ...DEFAULT_ICONS, ...STUDENT_NOEL_ICONS };

// Tin nhắn has no New Year drawing either.
const NEW_YEAR_NAMES: Partial<Record<StudentPageKey, NewYearIconName>> = {
  announcements: "mail",
  assignments: "homework",
  discussion: "chat",
  overview: "home",
  practice: "practice",
  ranking: "rank",
  scores: "scores",
  shop: "shop",
};

export function useStudentNavIcons(): NavIcons {
  const noel = useNoelPhase() !== null;
  const icons = usePart("chrome")?.icons;
  if (noel) return NOEL_ICONS;
  if (!icons) return DEFAULT_ICONS;
  const seasonal = Object.entries(NEW_YEAR_NAMES).flatMap(([key, name]) => {
    const icon = icons[name];
    return icon ? [[key, { activeIcon: icon, icon }]] : [];
  });
  return { ...DEFAULT_ICONS, ...Object.fromEntries(seasonal) };
}

type ExtraIcons = { Bell: Icon; Games: Icon; Help: Icon; Settings?: Icon; SignOut: Icon };

const DEFAULT_EXTRA: ExtraIcons = { Bell: NotificationsNoneRoundedIcon, Games: SportsEsportsOutlinedIcon, Help: HelpOutlineRoundedIcon, SignOut: LogoutRoundedIcon };
const NOEL_EXTRA: ExtraIcons = { Bell: NoelBellIcon, Games: NoelGamesIcon, Help: NoelHelpIcon, Settings: NoelSettingsIcon, SignOut: NoelSignOutIcon };

/** The bell and the menu rows that are not pages. */
export function useStudentExtraIcons(): ExtraIcons {
  const noel = useNoelPhase() !== null;
  const icons = usePart("chrome")?.icons;
  if (noel) return NOEL_EXTRA;
  if (!icons) return DEFAULT_EXTRA;
  const { bell, game, help, settings, signout } = icons;
  return { Bell: bell ?? DEFAULT_EXTRA.Bell, Games: game ?? DEFAULT_EXTRA.Games, Help: help ?? DEFAULT_EXTRA.Help, Settings: settings, SignOut: signout ?? DEFAULT_EXTRA.SignOut };
}
