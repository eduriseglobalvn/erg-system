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

import { useNoelPhase } from "@/themes/use-noel-phase";
import { STUDENT_NOEL_ICONS } from "@/features/elearning/student-dashboard/utils/student-noel-icons";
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

export const useStudentNavIcons = (): NavIcons => (useNoelPhase() ? NOEL_ICONS : DEFAULT_ICONS);
