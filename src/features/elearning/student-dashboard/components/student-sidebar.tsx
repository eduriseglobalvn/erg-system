import { CHAT_ENTRY_LABEL } from "@/features/elearning/chat/chat-flags";
import type { ReactNode } from "react";
import KeyboardArrowDownRoundedIcon from "@mui/icons-material/KeyboardArrowDownRounded";
import LocalFireDepartmentRoundedIcon from "@mui/icons-material/LocalFireDepartmentRounded";
import { NoelSidebarAccount, NoelSidebarGround, useNoelSidebar } from "@/features/elearning/student-dashboard/components/student-noel-sidebar";
import SchoolRoundedIcon from "@mui/icons-material/SchoolRounded";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import { useNewYearSidebar } from "@/features/elearning/student-dashboard/hooks/use-new-year-sidebar";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import ListItemButton from "@mui/material/ListItemButton";
import Typography from "@mui/material/Typography";

import { ErgTierCrest } from "@/components/erg-mui/erg-tier-crest";
import { NAV_ACTIVE_BG, NAV_ICON_SIZE, navRowSx } from "@/components/portal/portal-sidebar-styles";
import { tierLabel } from "@/domain/student-tier/tiers";
import { ergTierCrestTokens } from "@/themes/erg-tier-crest-tokens";
import { useMoreBelow } from "@/features/elearning/student-dashboard/hooks/use-more-below";
import type { StudentSidebarData } from "@/features/elearning/student-dashboard/hooks/use-student-sidebar-data";
import type { StudentPageKey } from "@/features/elearning/student-dashboard/types/dashboard-view-types";
import { useStudentExtraIcons, useStudentNavIcons } from "@/features/elearning/student-dashboard/utils/student-nav-icons";
import { viNumber } from "@/features/elearning/student-pet/pet-model";
import { studentPath } from "@/platform/workspaces/workspace-paths";
import { ergAlpha } from "@/themes/erg-color-schemes";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** The menu fades out where it goes on below. */
const MORE_FADE = "linear-gradient(to bottom, black calc(100% - 48px), transparent)";

type Item = { key: StudentPageKey; label: string; badge?: string; badgeTone?: "info" | "error" };

function NavBadge({ active, tone, children }: { active: boolean; tone: "info" | "error"; children: string }) {
  const bg = active ? ergAlpha(t.color.onPrimary, 0.22) : tone === "error" ? t.color.danger : t.statusTint.info.bg;
  const color = active ? t.color.onPrimary : tone === "error" ? "error.contrastText" : t.statusTint.info.color;
  return (
    <Box className="erg-student-badge" component="span" sx={{ alignItems: "center", bgcolor: bg, borderRadius: `${t.radius.chip}px`, color, display: "inline-flex", height: 20, flexShrink: 0, justifyContent: "center", minWidth: 20, ml: "auto", px: 0.75, whiteSpace: "nowrap", typography: "caption", fontWeight: "fontWeightBold" }}>
      {children}
    </Box>
  );
}

function NavGroup({ activePage, items, label, onPageChange }: { activePage: StudentPageKey; items: Item[]; label: string; onPageChange: (page: StudentPageKey) => void }) {
  const navIcons = useStudentNavIcons();
  return (
    <Box component="nav" aria-label={label}>
      <Typography color="text.secondary" component="p" sx={{ letterSpacing: "0.06em", pb: 0.5, pt: 1.5, px: 1.25, textTransform: "uppercase" }} variant="caption">{label}</Typography>
      <Box component="ul" sx={{ display: "grid", gap: 0.25, listStyle: "none", m: 0, p: 0 }}>
        {items.map((item) => {
          const active = activePage === item.key;
          const icons = navIcons[item.key];
          const Icon = icons ? (active ? icons.activeIcon : icons.icon) : null;
          return (
            <Box component="li" key={item.key}>
              <ListItemButton aria-current={active ? "page" : undefined} disableRipple onClick={() => onPageChange(item.key)} sx={{ ...navRowSx(active, { height: 40 }), gap: 1.25, px: 1.25 }}>
                {Icon ? <Icon sx={{ fontSize: NAV_ICON_SIZE }} /> : null}
                <Typography color="inherit" component="span" noWrap variant="subtitle2">{item.label}</Typography>
                {item.badge ? <NavBadge active={active} tone={item.badgeTone ?? "info"}>{item.badge}</NavBadge> : null}
              </ListItemButton>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}

const STAT_TONES = { fire: { bg: t.fireTint.chip, color: t.fireTint.ink } } as const;

function StatChip({ tone, icon, children }: { tone: keyof typeof STAT_TONES; icon: ReactNode; children: string }) {
  return (
    <Box component="span" sx={{ alignItems: "center", bgcolor: STAT_TONES[tone].bg, borderRadius: `${t.radius.chip}px`, color: STAT_TONES[tone].color, display: "inline-flex", gap: 0.375, height: 22, pl: 0.5, pr: "7px", ...t.type.microStrong, fontWeight: "fontWeightBold" }}>
      {icon}{children}
    </Box>
  );
}

/** Student sidebar body (spec 7.0): brand, tier profile card, grouped nav, streak reminder, account row. */
export function StudentSidebar({ activePage, avatarUrl, data, initials, name, shopCoins, todoCount, unreadCount, messageUnreadCount, notificationSlot, onAccountOpen, onHelpOpen, onTierOpen, onPageChange, onSignOut, signedIn }: {
  /** Bell button: the web design has no top bar, so the notification entry sits in the brand row. */
  notificationSlot?: ReactNode;
  activePage: StudentPageKey;
  data: StudentSidebarData;
  initials: string;
  /** Signed-in user's photo; initials when absent. */
  avatarUrl?: string;
  name: string;
  /** Coins on the PET shop row; undefined hides the row (PET off or still loading). */
  shopCoins?: number;
  todoCount: number;
  unreadCount: number;
  /** Unread chat messages; undefined hides the «Tin nhắn» row (only signed-in students chat). */
  messageUnreadCount?: number;
  onAccountOpen: () => void;
  /** Opens the help guide (/student/help). */
  onHelpOpen?: () => void;
  /** Opens the tier page (H15) from the profile card when the student has a tier. */
  onTierOpen?: () => void;
  onPageChange: (page: StudentPageKey) => void;
  onSignOut: () => void;
  signedIn: boolean;
}) {
  const study: Item[] = [
    { key: "overview", label: "Tổng quan" },
    { key: "assignments", label: "Bài tập", badge: todoCount > 0 ? String(todoCount) : undefined },
    { key: "practice", label: "Tự ôn", badge: "Mới" },
    { key: "scores", label: "Điểm số" },
  ];
  const classItems: Item[] = [
    // Rank is personal (XP from every hand-in), so it stays in the menu even when the class board is off.
    { key: "ranking", label: "Rank", badge: data.rank ? `#${data.rank}` : undefined },
    { key: "discussion", label: "Thảo luận" },
    ...(messageUnreadCount === undefined ? [] : [{ key: "messages" as const, label: CHAT_ENTRY_LABEL, badge: messageUnreadCount > 0 ? (messageUnreadCount > 9 ? "9+" : String(messageUnreadCount)) : undefined }]),
    { key: "announcements", label: "Hộp thư", badge: unreadCount > 0 ? (unreadCount > 9 ? "9+" : String(unreadCount)) : undefined, badgeTone: "error" },
  ];
  const noelTime = useNoelSidebar();
  const newYear = useNewYearSidebar();
  const { content, look, more, scroller, showMore } = useMoreBelow();
  const { Games: GamesIcon, Help: HelpIcon, Settings: SettingsIcon, SignOut: SignOutIcon } = useStudentExtraIcons();
  const avatar = <Avatar alt={name} src={avatarUrl} sx={{ bgcolor: "primary.main", color: "primary.contrastText", height: 36, typography: "caption", fontWeight: "fontWeightBold", width: 36 }}>{initials}</Avatar>;
  const classLabel = data.className ? (/^lớp\s/i.test(data.className) ? data.className : `Lớp ${data.className}`) : "";
  // rankLabel carries tier, division and XP, or the promotion series while one runs.
  const tierName = data.tier ? (data.rankLabel || tierLabel(data.tier, data.division)).replace(/^Cao thủ/, data.challenger ? "Thách đấu" : data.grandmaster ? "Đại cao thủ" : "Cao thủ") : "";
  const rankLine = data.tier || classLabel ? (
    <Typography color="text.secondary" component="p" variant="caption">
      {data.tier ? <Box component="span" sx={{ color: noelTime === "evening" || newYear?.time === "evening" ? "inherit" : data.challenger ? ergTierCrestTokens.td.cloth[1] : t.tierTitle[data.tier], fontWeight: "fontWeightBold" }}>{tierName}</Box> : null}
      {data.tier && classLabel ? (noelTime ? <br /> : " · ") : null}
      {classLabel}
    </Typography>
  ) : null;
  const crest = data.challenger ? "td" : data.grandmaster ? "dct" : data.tier;
  const streak = data.streakDays ? <StatChip icon={<LocalFireDepartmentRoundedIcon sx={{ color: t.fireTint.icon, fontSize: t.size.iconSm }} />} tone="fire">{`${data.streakDays} ngày`}</StatChip> : null;
  const brandText = (
    <>
      <Typography component="p" variant="h6">ERG Học tập</Typography>
      <Typography color="text.secondary" component="p" variant="caption">Cổng học sinh</Typography>
    </>
  );
  const openProfile = data.tier && onTierOpen ? onTierOpen : onAccountOpen;
  const profileLabel = data.tier && onTierOpen ? "Xem rank của bạn" : "Mở hồ sơ";
  return (
    <>
      {newYear?.Top ? <newYear.Top /> : null}
      {noelTime ? (
        <NoelSidebarAccount avatar={avatar} division={data.division} name={name} notificationSlot={notificationSlot} onProfile={openProfile} profileLabel={profileLabel} rankLine={rankLine} streak={streak} tier={crest} time={noelTime} />
      ) : (
        <>
          <Box sx={{ alignItems: "center", display: "flex", gap: 1.25, pb: 1.5, pt: 0.25, px: 1 }}>
            <Box sx={{ alignItems: "center", background: NAV_ACTIVE_BG, borderRadius: `${t.radius.control}px`, boxShadow: t.shadow.float, color: t.color.onPrimary, display: "flex", flexShrink: 0, height: 34, justifyContent: "center", width: 34 }}><SchoolRoundedIcon fontSize="medium" /></Box>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              {brandText}
            </Box>
            {notificationSlot}
          </Box>
          <ButtonBase aria-label={profileLabel} data-design="sidebar-profile" onClick={openProfile} sx={{ alignItems: "center", bgcolor: t.color.surfaceMuted, border: 1, borderColor: "divider", borderRadius: `${t.radius.card}px`, display: "flex", gap: "10px", mb: 0.75, mx: 0.25, p: "8px 12px 8px 8px", textAlign: "left", width: "100%" }}>
            {crest ? <ErgTierCrest division={data.division} tier={crest}>{avatar}</ErgTierCrest> : avatar}
            <Box sx={{ alignItems: "flex-start", display: "flex", flex: 1, flexDirection: "column", gap: 0.25, minWidth: 0 }}>
              <Typography sx={{ WebkitBoxOrient: "vertical", WebkitLineClamp: 2, display: "-webkit-box", overflow: "hidden", wordBreak: "break-word" }} variant="subtitle2">{name}</Typography>
              {rankLine}
              {streak}
            </Box>
          </ButtonBase>
        </>
      )}
      <Box sx={{ display: "flex", flex: 1, flexDirection: "column", minHeight: 0, position: "relative" }}>
        <Box ref={scroller} onScroll={look} sx={{ flex: 1, minHeight: 0, overflowY: "auto", ...(more ? { maskImage: MORE_FADE, WebkitMaskImage: MORE_FADE } : {}) }}>
          <Box ref={content}>
            <NavGroup activePage={activePage} items={study} label="Học tập" onPageChange={onPageChange} />
            <NavGroup activePage={activePage} items={classItems} label="Lớp của tôi" onPageChange={onPageChange} />
            {shopCoins === undefined ? null : <NavGroup activePage={activePage} items={[{ key: "shop", label: "Cửa hàng", badge: `${viNumber(shopCoins)} xu` }]} label="PET" onPageChange={onPageChange} />}
            {signedIn ? (
              // A plain link: the games page is full screen, outside this shell.
              <ListItemButton component="a" disableRipple href={studentPath("/games")} sx={{ ...navRowSx(false, { height: 40 }), gap: 1.25, mt: 1.5, px: 1.25 }}>
                <GamesIcon sx={{ fontSize: NAV_ICON_SIZE }} />
                <Typography color="inherit" component="span" variant="subtitle2">Trò chơi</Typography>
              </ListItemButton>
            ) : null}
            {onHelpOpen ? (
              <ListItemButton disableRipple onClick={onHelpOpen} sx={{ ...navRowSx(false, { height: 40 }), gap: 1.25, px: 1.25 }}>
                <HelpIcon sx={{ fontSize: NAV_ICON_SIZE }} />
                <Typography color="inherit" component="span" variant="subtitle2">Hướng dẫn</Typography>
              </ListItemButton>
            ) : null}
          </Box>
        </Box>
        {more ? (
          <IconButton aria-label="Xem thêm mục bên dưới" onClick={showMore} size="small" sx={{ bgcolor: "background.paper", border: 1, borderColor: "divider", bottom: 0, boxShadow: t.shadow.xs, height: 28, left: "50%", position: "absolute", transform: "translateX(-50%)", width: 28, "&:hover": { bgcolor: "action.hover" } }}>
            <KeyboardArrowDownRoundedIcon fontSize="small" />
          </IconButton>
        ) : null}
      </Box>
      {data.streakNudge ? (
        <Box data-design="streak-nudge" sx={{ alignItems: "center", bgcolor: t.fireTint.card, border: 1, borderColor: t.fireTint.border, borderRadius: `${t.radius.card}px`, color: t.fireTint.ink, display: "flex", gap: 1.25, px: 1.5, py: 1.25 }}>
          <LocalFireDepartmentRoundedIcon sx={{ color: t.fireTint.icon }} />
          <Typography sx={{ fontWeight: "fontWeightBold", lineHeight: 1.35 }} variant="caption">{`Làm 1 bài hôm nay để giữ chuỗi ${data.streakNudge} ngày`}</Typography>
        </Box>
      ) : null}
      {noelTime === "evening" ? <NoelSidebarGround time="evening" /> : null}
      {newYear?.Foot ? <newYear.Foot collapsed={false} /> : null}
      <Box className="noel-account" sx={{ alignItems: "center", borderTop: 1, borderColor: "divider", display: "flex", gap: 1, mt: 1, pb: 0.25, pl: 1, pr: 0.5, pt: 1 }}>
        <ButtonBase onClick={onAccountOpen} sx={{ borderRadius: `${t.radius.control}px`, flex: 1, gap: 1, justifyContent: "flex-start", minWidth: 0, px: 0, py: 0.75 }}>
          {SettingsIcon ? <SettingsIcon fontSize="small" /> : null}
          <Typography color="text.secondary" noWrap sx={t.type.small}>Tài khoản &amp; cài đặt</Typography>
        </ButtonBase>
        {signedIn ? <IconButton aria-label="Đăng xuất" onClick={onSignOut} sx={{ flexShrink: 0, height: 36, width: 36 }}><SignOutIcon /></IconButton> : null}
      </Box>
      {noelTime === "day" ? <NoelSidebarGround time="day" /> : null}
    </>
  );
}
