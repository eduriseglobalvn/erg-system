import { useState, type ReactNode } from "react";
import Box from "@mui/material/Box";
import { Outlet, useNavigate } from "@tanstack/react-router";

import { ERG_FULL_VIEWPORT_FALLBACK, ErgMobileDock, ergMobileDockClearance } from "@/components/portal/erg-mobile-dock";
import { AmsPunchReminder } from "@/features/ams/components/ams-punch-reminder";
import { useAmsShellModel } from "@/features/ams/components/use-ams-shell-model";

/**
 * Full-screen phone layout for /ams/m/*: no sidebar, a scroll region and the dock.
 * `topBar` is for tests and pages that render the frame themselves; the router mounts it with an <Outlet />.
 */
export function AmsMobileFrame({ children, topBar }: { children?: ReactNode; topBar?: ReactNode }) {
  const navigate = useNavigate();
  const { menuGroups, mobileDock } = useAmsShellModel();
  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <Box
      data-testid="ams-mobile-frame"
      sx={{
        bgcolor: "background.default",
        display: "flex",
        flexDirection: "column",
        height: "100dvh",
        maxWidth: "100vw",
        minHeight: "100dvh",
        ...ERG_FULL_VIEWPORT_FALLBACK,
        overflow: "hidden",
        width: "100vw",
      }}
    >
      {topBar ? <Box sx={{ flexShrink: 0 }}>{topBar}</Box> : null}
      <Box
        component="main"
        sx={{ flex: 1, minHeight: 0, overflowX: "hidden", overflowY: "auto", pb: ergMobileDockClearance(), px: 2, pt: 2 }}
      >
        {children ?? <Outlet />}
      </Box>
      <ErgMobileDock
        activeId={mobileDock.activeId}
        ariaLabel={mobileDock.ariaLabel}
        hideAt="never"
        items={mobileDock.items}
        onNavigate={(path) => void navigate({ href: path })}
        onOpenSheet={() => setSheetOpen(true)}
      />
      <AmsPunchReminder menuGroups={menuGroups} />
      {mobileDock.renderSheet({ open: sheetOpen, onClose: () => setSheetOpen(false), onNavigate: (path) => void navigate({ href: path }) })}
    </Box>
  );
}
