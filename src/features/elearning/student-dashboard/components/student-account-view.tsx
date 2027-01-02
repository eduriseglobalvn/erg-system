import { useState, type ReactElement, type ReactNode } from "react";
import BadgeOutlinedIcon from "@mui/icons-material/BadgeOutlined";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import ForumIcon from "@mui/icons-material/ForumOutlined";
import GamesIcon from "@mui/icons-material/SportsEsportsOutlined";
import GradeIcon from "@mui/icons-material/GradeOutlined";
import HelpIcon from "@mui/icons-material/HelpOutlineRounded";
import KeyIcon from "@mui/icons-material/KeyRounded";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import LogIn from "@mui/icons-material/LoginRounded";
import LogOut from "@mui/icons-material/LogoutRounded";
import PracticeIcon from "@mui/icons-material/SchoolOutlined";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import StairsIcon from "@mui/icons-material/StairsRounded";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { ErgTierCrest } from "@/components/erg-mui/erg-tier-crest";
import { formatDateTimeVi } from "@/domain/formatters/format-date";
import { nameInitials, nameWithoutTags } from "@/domain/formatters/format-initials";
import { tierLabel } from "@/domain/student-tier/tiers";
import { StudentChangePasswordDialog } from "@/features/elearning/student-dashboard/components/student-change-password-dialog";
import { StudentThemePicker } from "@/features/elearning/student-dashboard/components/student-theme-picker";
import type { StudentSidebarData } from "@/features/elearning/student-dashboard/hooks/use-student-sidebar-data";
import type { DashboardCopy } from "@/features/elearning/student-dashboard/types/dashboard-view-types";
import type { StudentDashboardProfile } from "@/features/elearning/student-dashboard/types/student-dashboard-types";
import { tierGroundSx } from "@/features/elearning/student-tier/components/tier-parts";
import { viNumber } from "@/features/elearning/student-pet/pet-model";
import { AvatarUploadControl } from "@/features/profile/components/avatar-upload-control";
import { useMyAvatarUrl } from "@/platform/auth/hooks/use-my-avatar";
import { type ElearningViewerSession, viewerAccountPortal } from "@/platform/auth/api/elearning-viewer-session";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";
import { ergTierCrestTokens } from "@/themes/erg-tier-crest-tokens";
import type { StudentThemeControls } from "@/themes/student-theme-store";

const cardSx = { border: `1px solid ${t.color.border}`, borderRadius: `${t.radius.card}px`, boxShadow: "none" };
const CREST_SCALE = 1.5;

function Section({ icon, title, note, children }: { icon: ReactNode; title: string; note?: ReactNode; children: ReactNode }) {
  return (
    <Paper component="section" sx={{ ...cardSx, overflow: "hidden" }}>
      <Box sx={{ alignItems: "center", borderBottom: `1px solid ${t.color.divider}`, color: "primary.main", display: "flex", gap: 1.25, px: 3, py: 2.25 }}>
        {icon}
        <Typography component="h2" sx={{ color: "text.primary" }} variant="subtitle1">{title}</Typography>
        {note ? <Typography color="text.secondary" component="span" sx={{ alignItems: "center", display: "inline-flex", gap: 0.5, ml: "auto" }} variant="caption">{note}</Typography> : null}
      </Box>
      {children}
    </Paper>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <Stack direction="row" spacing={2} sx={{ justifyContent: "space-between", borderBottom: `1px solid ${t.color.divider}`, py: 1.5, "&:last-of-type": { borderBottom: 0 } }}>
      <Typography component="dt" variant="body2" color="text.secondary">{label}</Typography>
      <Typography component="dd" variant="body2" sx={{ m: 0, textAlign: "right", wordBreak: "break-word" }}>{value}</Typography>
    </Stack>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return <Box><Typography component="b" sx={{ display: "block" }} variant="subtitle1">{value}</Typography><Typography color="text.secondary" variant="caption">{label}</Typography></Box>;
}

/** Student account: identity card with the rank crest, school-issued facts, theme grid, sign-in options. A student may change the password (never forced to). */
export function AccountView({ account, className, copy, profile, sidebar, theme, onDiscussionOpen, onGamesOpen, onHelpOpen, onPracticeOpen, onScoresOpen, onSignIn, onSignOut, onTierOpen }: {
  account: ElearningViewerSession | null;
  /** Class from the class board; the session's own class is a job title for accounts that sign in through the staff login. */
  className: string;
  copy: DashboardCopy;
  profile: StudentDashboardProfile;
  /** Rank, streak and grade position for the identity card. */
  sidebar?: StudentSidebarData;
  /** "Giao diện" picker. */
  theme?: StudentThemeControls;
  /** Phones reach "Thảo luận" from here (no dock slot). */
  onDiscussionOpen?: () => void;
  /** Phones reach "Trò chơi" from here (the side menu that holds it is desktop only). */
  onGamesOpen?: () => void;
  /** Phones reach the help guide from here (the bottom nav stays as it is). */
  onHelpOpen?: () => void;
  /** Phones reach "Tự ôn" from here (no dock slot). */
  onPracticeOpen?: () => void;
  /** Phones reach "Điểm số" from here (no dock slot). */
  onScoresOpen?: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  /** Phones reach "Rank của bạn" (H15m) from here. */
  onTierOpen?: () => void;
}) {
  const avatarUrl = useMyAvatarUrl(account ? viewerAccountPortal(account) : undefined);
  const [preview, setPreview] = useState<string>();
  const [passwordOpen, setPasswordOpen] = useState(false);
  const name = nameWithoutTags(account?.name ?? profile.name);
  const initials = nameInitials(account?.name ?? profile.name) || "HS";
  const isStudentSession = account?.viewerKind === "student";
  const canChangePassword = isStudentSession || Boolean(account?.learnerPortal);
  const classPart = className || profile.className;
  const school = (isStudentSession ? account?.schoolName : "") || profile.schoolName;
  const lastLogin = account ? formatDateTimeVi(account.loggedInAt) : "";
  const facts = [
    { label: "Họ và tên", value: name },
    { label: "Lớp · Trường", value: [classPart, school].filter(Boolean).join(" · ") },
    { label: "Mã đăng nhập", value: account?.email ?? "" },
    { label: "Giáo viên chủ nhiệm", value: isStudentSession ? profile.homeroomTeacher : "" },
  ].filter((fact) => fact.value);

  if (!account) {
    return (
      <Stack spacing={2.5} sx={{ maxWidth: 760, mx: "auto", width: "100%" }}>
        <Typography component="h1" variant="h1" sx={t.type.pageTitle}>{copy.accountTitle}</Typography>
        <Box><Button variant="contained" startIcon={<LogIn />} onClick={onSignIn}>{copy.signIn}</Button></Box>
      </Stack>
    );
  }

  const tier = sidebar?.tier ?? null;
  const crestKey = sidebar?.challenger ? "td" : sidebar?.grandmaster ? "dct" : tier;
  const tierName = tier && sidebar ? (sidebar.rankLabel || tierLabel(tier, sidebar.division)).replace(/^Cao thủ/, sidebar.challenger ? "Thách đấu" : sidebar.grandmaster ? "Đại cao thủ" : "Cao thủ") : "";
  const tierColor = tier && sidebar ? (sidebar.challenger ? ergTierCrestTokens.td.cloth[1] : t.tierTitle[tier]) : "";
  const avatar = <Avatar alt={name} src={preview ?? avatarUrl} sx={{ bgcolor: "primary.main", color: "primary.contrastText", typography: "caption", fontWeight: "fontWeightBold" }}>{initials}</Avatar>;
  const stats = [
    sidebar?.rank != null ? { label: "trong khối", value: `#${sidebar.rank}` } : null,
    sidebar?.streakDays != null ? { label: "ngày liên tục", value: viNumber(sidebar.streakDays) } : null,
  ].filter((s): s is { label: string; value: string } => s !== null);
  const links = [
    onTierOpen ? { icon: <StairsIcon />, label: "Rank của tôi", onClick: onTierOpen } : null,
    onScoresOpen ? { icon: <GradeIcon />, label: "Điểm số", onClick: onScoresOpen } : null,
    onPracticeOpen ? { icon: <PracticeIcon />, label: "Tự ôn", onClick: onPracticeOpen } : null,
    onDiscussionOpen ? { icon: <ForumIcon />, label: "Thảo luận", onClick: onDiscussionOpen } : null,
    onGamesOpen ? { icon: <GamesIcon />, label: "Trò chơi", onClick: onGamesOpen } : null,
    onHelpOpen ? { icon: <HelpIcon />, label: "Hướng dẫn sử dụng", onClick: onHelpOpen } : null,
  ].filter((l): l is { icon: ReactElement; label: string; onClick: () => void } => l !== null);

  return (
    <Stack spacing={2.5} sx={{ maxWidth: 1040, mx: "auto", width: "100%" }}>
      <Stack direction="row" spacing={2} sx={{ alignItems: "flex-start", justifyContent: "space-between" }}>
        <Box>
          <Typography component="h1" variant="h1" sx={t.type.pageTitle}>{copy.accountTitle}</Typography>
          <Typography color="text.secondary" sx={{ ...t.type.pageLead, mt: 0.5 }}>Thông tin do nhà trường cấp. Sai thông tin thì báo giáo viên.</Typography>
        </Box>
        {/* The theme paints every outlined button in text colour; sign-out keeps the danger colour. */}
        <Button variant="outlined" color="error" startIcon={<LogOut />} onClick={onSignOut} sx={{ borderColor: "error.main", color: "error.main", flexShrink: 0 }}>{copy.signOut}</Button>
      </Stack>
      <Box sx={{ alignItems: "start", display: "grid", gap: 2.5, gridTemplateAreas: { xs: '"id" "links" "main"', md: '"id main" "links main"' }, gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "300px minmax(0, 1fr)" }, gridTemplateRows: { md: "auto 1fr" } }}>
        <Paper data-design="account-identity" sx={{ ...cardSx, gridArea: "id", overflow: "hidden", position: "relative", px: 2.5, py: 3, textAlign: "center" }}>
          {tier ? <Box aria-hidden sx={{ ...tierGroundSx(tier), height: 88, left: 0, position: "absolute", right: 0, top: 0 }} /> : null}
          {/* Only the photo is the student's to change; the rest is school-issued. */}
          {crestKey ? (
            <Box sx={{ height: 108 * CREST_SCALE, mx: "auto", position: "relative", width: 76 * CREST_SCALE }}>
              <Box sx={{ left: 0, position: "absolute", top: 0, transform: `scale(${CREST_SCALE})`, transformOrigin: "top left" }}>
                <ErgTierCrest division={sidebar?.division} tier={crestKey}>{avatar}</ErgTierCrest>
              </Box>
            </Box>
          ) : <Box sx={{ display: "flex", justifyContent: "center", "& .MuiAvatar-root": { height: 96, width: 96 } }}>{avatar}</Box>}
          <Typography component="p" sx={{ mt: 1 }} variant="h6">{name}</Typography>
          {[classPart, school].some(Boolean) ? <Typography color="text.secondary" variant="body2">{[classPart, school].filter(Boolean).join(" · ")}</Typography> : null}
          {tierName ? <Typography component="p" sx={{ color: tierColor, mt: 1 }} variant="subtitle2">{tierName}</Typography> : null}
          {stats.length ? (
            <Box sx={{ borderTop: `1px solid ${t.color.divider}`, display: "grid", gridTemplateColumns: `repeat(${stats.length}, 1fr)`, mt: 2.25, pt: 1.75 }}>
              {stats.map((s) => <Stat key={s.label} {...s} />)}
            </Box>
          ) : null}
          <Box sx={{ display: "flex", justifyContent: "center", mt: 2 }}>
            <AvatarUploadControl initials={initials} name={name} portal={viewerAccountPortal(account)} onPreview={setPreview} showAvatar={false} />
          </Box>
        </Paper>
        <Stack spacing={2.5} sx={{ gridArea: "main", minWidth: 0 }}>
          <Section icon={<BadgeOutlinedIcon />} note={<><LockOutlinedIcon sx={{ fontSize: t.size.iconSm }} />Nhà trường cấp</>} title="Thông tin học sinh">
            <Box component="dl" sx={{ m: 0, px: 3, py: 0.5 }}>{facts.map((fact) => <Fact key={fact.label} {...fact} />)}</Box>
          </Section>
          {theme ? <StudentThemePicker {...theme} sx={{ ...cardSx, overflow: "hidden" }} /> : null}
          <Section icon={<ShieldOutlinedIcon />} title="Đăng nhập">
            <Box sx={{ px: 3, py: 0.5 }}>
              <Stack direction="row" spacing={2} sx={{ alignItems: "center", borderBottom: lastLogin ? `1px solid ${t.color.divider}` : 0, py: 1.75 }}>
                <Box sx={{ flex: 1 }}>
                  <Typography variant="subtitle2">Mật khẩu</Typography>
                  <Typography color="text.secondary" variant="caption">
                    {canChangePassword ? "Tự đổi được, ít nhất 6 ký tự. Quên thì báo giáo viên cấp lại." : "Quên mật khẩu thì báo giáo viên để được cấp lại."}
                  </Typography>
                </Box>
                {canChangePassword ? <Button variant="outlined" startIcon={<KeyIcon />} onClick={() => setPasswordOpen(true)}>Đổi mật khẩu</Button> : null}
              </Stack>
              {lastLogin ? <Box sx={{ py: 1.75 }}><Typography variant="subtitle2">Đăng nhập gần nhất</Typography><Typography color="text.secondary" variant="caption">{lastLogin}</Typography></Box> : null}
            </Box>
            <StudentChangePasswordDialog open={passwordOpen} onClose={() => setPasswordOpen(false)} portal={account.learnerPortal} />
          </Section>
        </Stack>
        {links.length ? (
          <Paper sx={{ ...cardSx, gridArea: "links", p: 1 }}>
            {links.map((link) => (
              <ButtonBase key={link.label} onClick={link.onClick} sx={{ borderRadius: `${t.radius.control}px`, gap: 1.25, height: 44, justifyContent: "flex-start", px: 1.5, width: "100%", "& + &": { borderTop: `1px solid ${t.color.divider}`, borderRadius: 0 } }}>
                {link.icon}
                <Typography component="span" variant="body2">{link.label}</Typography>
                <ChevronRightRoundedIcon sx={{ color: "text.secondary", fontSize: t.size.iconMd, ml: "auto" }} />
              </ButtonBase>
            ))}
          </Paper>
        ) : null}
      </Box>
    </Stack>
  );
}
