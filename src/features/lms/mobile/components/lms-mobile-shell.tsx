import { nameInitials } from "@/domain/formatters/format-initials";
import { useState, type ReactNode } from "react";
import BadgeRoundedIcon from "@mui/icons-material/BadgeRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import HelpOutlineRoundedIcon from "@mui/icons-material/HelpOutlineRounded";
import InstallMobileRoundedIcon from "@mui/icons-material/InstallMobileRounded";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { LmsMobileTopBar } from "./lms-mobile-top-bar";
import { LmsPwaSetupSheet } from "./lms-pwa-setup-sheet";
import { LmsScopeSheet, type LmsMobileClassOption, type LmsMobileSchoolOption } from "./lms-scope-sheet";
import { MobileBottomSheet } from "./mobile-bottom-sheet";
import { PwaInstallBanner } from "@/components/pwa/pwa-install-banner";
import { OfflineShellStatus } from "@/components/erg-mui/offline";
import { ErgSheetIdentity, ErgSheetSignOut, ErgSheetTileGroup, ErgWorkspaceSwitch, type ErgSheetTileItem } from "@/components/portal/erg-mobile-sheet-parts";
import { ERG_FULL_VIEWPORT_FALLBACK, ErgMobileDock, ergMobileDockClearance, type ErgMobileDockItem } from "@/components/portal/erg-mobile-dock";
import { useOfflineShellStatus } from "@/hooks/use-offline-shell-status";
import { useInstallPrompt } from "@/hooks/use-install-prompt";
import { usePwaNotifications } from "../hooks/use-pwa-notifications";
import { useServiceWorkerUpdate } from "@/hooks/use-service-worker-update";
import { teacherPath } from "@/platform/workspaces/workspace-paths";
import { getAuthScope } from "@/platform/auth/api/auth-storage";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";
import { SeasonPageTheme, useStaffSeasonIcons } from "@/components/seasonal/use-staff-season-icons";

const { radius, size } = ergEnterpriseTokens;

export function LmsMobileShell<TSection extends string>({
  activeLabel, activeSection, children, classes, dockItems, installBanner = true, moreItems = [], schoolName, schools,
  selectedClassId, selectedClassName, selectedSchoolId, teacherEmail, teacherName,
  onClassChange, onNavigate, onSchoolChange, onSignOut,
}: {
  activeLabel: string; activeSection: TSection | null; children: ReactNode; classes: LmsMobileClassOption[];
  dockItems: Array<ErgMobileDockItem<TSection>>;
  /** Off on the chat page, where the floating card covers the composer. */
  installBanner?: boolean;
  moreItems?: Array<ErgSheetTileItem & { group: string }>; schoolName: string;
  schools: LmsMobileSchoolOption[]; selectedClassId: string; selectedClassName: string; selectedSchoolId: string;
  teacherEmail: string; teacherName: string;
  onClassChange: (classId: string) => void; onNavigate: (path: string) => void;
  onSchoolChange: (schoolId: string) => void; onSignOut: () => void;
}) {
  const season = useStaffSeasonIcons();
  const network = useOfflineShellStatus();
  const installPrompt = useInstallPrompt();
  const notifications = usePwaNotifications();
  const serviceWorkerUpdate = useServiceWorkerUpdate();
  const [pwaOpen, setPwaOpen] = useState(false);
  const [scopeOpen, setScopeOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const studentCount = classes.find((classroom) => classroom.id === selectedClassId)?.studentCount;

  const session = getAuthScope("lms").session ?? getAuthScope().session;
  const grantedWorkspaces = session?.workspaces ?? [];
  const canSwitchAdmin = grantedWorkspaces.includes("ADMIN");
  const canSwitchStudent = grantedWorkspaces.includes("STUDENT");

  function navigate(path: string) {
    setAccountOpen(false);
    onNavigate(path);
  }

  return (
    <SeasonPageTheme text={season && "pageText" in season ? season.pageText : undefined}>
    <Box sx={[{ bgcolor: "background.default", color: "text.primary", display: { xs: "flex", xl: "none" }, flex: 1, flexDirection: "column", height: "100dvh", maxHeight: "100dvh", minHeight: "100dvh", ...ERG_FULL_VIEWPORT_FALLBACK, minWidth: 0, overflow: "hidden", width: "100%" }, season && "pageSx" in season ? season.pageSx ?? null : null]}>
      <LmsMobileTopBar
        activeLabel={activeLabel} canInstall={installPrompt.canInstall} selectedClassName={selectedClassName}
        installed={installPrompt.installed} online={network.online}
        schoolName={[schoolName, studentCount === undefined ? "" : `${studentCount} học sinh`].filter(Boolean).join(" · ")}
        updateAvailable={serviceWorkerUpdate.updateAvailable}
        onInstall={() => setPwaOpen(true)}
        onScopeOpen={() => setScopeOpen(true)} onUpdate={serviceWorkerUpdate.applyUpdate}
      />

      {installBanner ? <PwaInstallBanner /> : null}

      <OfflineShellStatus network={network} />

      <Box data-erg-page="main" component="main" data-testid="lms-mobile-scroll-region" sx={{ flex: 1, minHeight: 0, overflowY: "auto", overscrollBehavior: "contain", pb: ergMobileDockClearance() }}>{children}</Box>
      <ErgMobileDock
        activeId={activeSection}
        ariaLabel="Điều hướng giáo viên"
        hideAt="xl"
        items={dockItems}
        onNavigate={navigate}
        onOpenSheet={() => setAccountOpen(true)}
      />
      <LmsScopeSheet classes={classes} onClassChange={onClassChange} onOpenChange={setScopeOpen} onSchoolChange={onSchoolChange} open={scopeOpen} schools={schools} selectedClassId={selectedClassId} selectedSchoolId={selectedSchoolId} />

      <MobileBottomSheet
        header={<ErgSheetIdentity badges={["Giáo viên", schoolName].filter(Boolean)} email={teacherEmail} initials={nameInitials(teacherName) || "GV"} name={teacherName} />}
        onOpenChange={setAccountOpen}
        open={accountOpen}
        paperSx={season?.menuSx}
        title={teacherName}
      >
        <Box sx={{ display: "flex", flexDirection: "column", gap: 1.75 }}>
          {[...new Set(moreItems.map((item) => item.group))].map((group) => (
            <ErgSheetTileGroup items={moreItems.filter((item) => item.group === group)} key={group} label={group} onNavigate={navigate} />
          ))}
          <Box component="section" aria-label="Tài khoản" data-erg-sheet="card" sx={{ bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: `${radius.card}px`, overflow: "hidden" }}>
            {/* "Lịch sử đăng nhập" opens from the profile page. */}
            <AccountRow icon={<BadgeRoundedIcon />} label="Hồ sơ" onClick={() => navigate(teacherPath("/account"))} />
            <AccountRow icon={<InstallMobileRoundedIcon />} label="Ứng dụng & thông báo" onClick={() => { setAccountOpen(false); setPwaOpen(true); }} />
            <AccountRow icon={<HelpOutlineRoundedIcon />} label="Hướng dẫn" onClick={() => navigate(teacherPath("/help"))} />
          </Box>
          <ErgWorkspaceSwitch
            onNavigate={navigate}
            options={[
              { active: true, label: "Giáo viên", path: teacherPath("/"), shortLabel: "GV" },
              ...(canSwitchAdmin ? [{ label: "Admin", path: "/admin" }] : []),
              ...(canSwitchStudent ? [{ label: "Học sinh", path: "/student", shortLabel: "HS" }] : []),
            ]}
          />
          <ErgSheetSignOut onSignOut={onSignOut} />
        </Box>
      </MobileBottomSheet>

      <LmsPwaSetupSheet installPrompt={installPrompt} notifications={notifications} onOpenChange={setPwaOpen} open={pwaOpen} />
    </Box>
    </SeasonPageTheme>
  );
}

function AccountRow({ icon, label, onClick }: { icon: ReactNode; label: string; onClick: () => void }) {
  return (
    <ButtonBase onClick={onClick} sx={{ alignItems: "center", borderTop: 1, borderColor: "divider", display: "flex", gap: 1.5, justifyContent: "flex-start", minHeight: 52, px: 2, py: 1, textAlign: "left", width: "100%", "&:first-of-type": { borderTop: 0 }, "& > .MuiSvgIcon-root:first-of-type": { color: "text.secondary" } }}>
      {icon}
      <Typography sx={{ flex: 1, minWidth: 0 }} variant="subtitle2">{label}</Typography>
      <ChevronRightRoundedIcon sx={{ color: "text.secondary", fontSize: size.iconMd }} />
    </ButtonBase>
  );
}
