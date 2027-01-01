import { createRoute, lazyRouteComponent } from "@tanstack/react-router";

import { authedRoute, permissionStaticData, rootRoute } from "@/routes/portals/route-shared";

// Pathless layouts: desktop pages render in the sidebar shell, phone pages (/ams/m/*) in the full-screen frame.
const amsShellRoute = createRoute({
  getParentRoute: () => authedRoute,
  id: "_amsShell",
  component: lazyRouteComponent(() => import("@/features/ams/components/ams-shell"), "default"),
});

const amsMobileRoute = createRoute({
  getParentRoute: () => authedRoute,
  id: "_amsMobile",
  component: lazyRouteComponent(() => import("@/features/ams/components/ams-mobile-frame"), "AmsMobileFrame"),
});

// Same screens as /teacher/timekeeping, reached from the AMS sidebar; the phone uses them through the shell dock.
const timekeepingRoutes = (
  [
    ["", "AmsTimekeepingHomePage"],
    ["/punch", "AmsTimekeepingPunchPage"],
    ["/timesheet", "AmsTimekeepingTimesheetPage"],
    ["/requests", "AmsTimekeepingRequestsPage"],
  ] as const
).map(([suffix, name]) =>
  createRoute({
    getParentRoute: () => amsShellRoute,
    path: `/ams/timekeeping${suffix}`,
    staticData: permissionStaticData(`/ams/timekeeping${suffix}`, "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/timekeeping-pages"), name),
  }),
);

const desktopRoutes = [
  createRoute({
    getParentRoute: () => amsShellRoute,
    path: "/ams",
    staticData: permissionStaticData("/ams", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/ams-dashboard-page"), "AmsDashboardPage"),
  }),
  createRoute({
    getParentRoute: () => amsShellRoute,
    path: "/ams/assets",
    staticData: permissionStaticData("/ams/assets", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/asset-list-page"), "AssetListPage"),
  }),
  createRoute({
    getParentRoute: () => amsShellRoute,
    path: "/ams/assets/bulk-edit",
    staticData: permissionStaticData("/ams/assets/bulk-edit", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/asset-bulk-edit-page"), "AssetBulkEditPage"),
  }),
  createRoute({
    getParentRoute: () => amsShellRoute,
    path: "/ams/assets/$assetId",
    staticData: permissionStaticData("/ams/assets/$assetId", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/asset-detail-page"), "AssetDetailPage"),
  }),
  createRoute({
    getParentRoute: () => amsShellRoute,
    path: "/ams/lots/new",
    staticData: permissionStaticData("/ams/lots/new", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/purchase-lot-page"), "PurchaseLotPage"),
  }),
  createRoute({
    getParentRoute: () => amsShellRoute,
    path: "/ams/labels",
    staticData: permissionStaticData("/ams/labels", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/qr-labels-page"), "QrLabelsPage"),
  }),
  createRoute({
    getParentRoute: () => amsShellRoute,
    path: "/ams/labels/$jobId",
    staticData: permissionStaticData("/ams/labels/$jobId", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/print-job-page"), "PrintJobPage"),
  }),
  createRoute({
    getParentRoute: () => amsShellRoute,
    path: "/ams/onboard",
    staticData: permissionStaticData("/ams/onboard", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/onboard-page"), "OnboardPage"),
  }),
  createRoute({
    getParentRoute: () => amsShellRoute,
    path: "/ams/capture/$sessionId",
    staticData: permissionStaticData("/ams/capture/$sessionId", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/serial-capture-page"), "SerialCapturePage"),
  }),
  createRoute({
    getParentRoute: () => amsShellRoute,
    path: "/ams/schools",
    staticData: permissionStaticData("/ams/schools", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/school-list-page"), "SchoolListPage"),
  }),
  createRoute({
    getParentRoute: () => amsShellRoute,
    path: "/ams/schools/$schoolId",
    staticData: permissionStaticData("/ams/schools/$schoolId", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/school-detail-page"), "SchoolDetailPage"),
  }),
  createRoute({
    getParentRoute: () => amsShellRoute,
    path: "/ams/schools/$schoolId/rooms/$roomId",
    staticData: permissionStaticData("/ams/schools/$schoolId/rooms/$roomId", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/lab-map-page"), "LabMapPage"),
  }),
  createRoute({
    getParentRoute: () => amsShellRoute,
    path: "/ams/handover/new",
    staticData: permissionStaticData("/ams/handover/new", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/handover-wizard-page"), "HandoverWizardPage"),
  }),
  createRoute({
    getParentRoute: () => amsShellRoute,
    path: "/ams/contracts",
    staticData: permissionStaticData("/ams/contracts", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/contract-list-page"), "ContractListPage"),
  }),
  createRoute({
    getParentRoute: () => amsShellRoute,
    path: "/ams/movements",
    staticData: permissionStaticData("/ams/movements", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/movement-list-page"), "MovementListPage"),
  }),
  createRoute({
    getParentRoute: () => amsShellRoute,
    path: "/ams/minutes",
    staticData: permissionStaticData("/ams/minutes", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/minutes-list-page"), "MinutesListPage"),
  }),
  createRoute({
    getParentRoute: () => amsShellRoute,
    path: "/ams/maintenance",
    staticData: permissionStaticData("/ams/maintenance", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/maintenance-page"), "MaintenancePage"),
  }),
  createRoute({
    getParentRoute: () => amsShellRoute,
    path: "/ams/audit",
    staticData: permissionStaticData("/ams/audit", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/audit-page"), "AuditPage"),
  }),
  createRoute({
    getParentRoute: () => amsShellRoute,
    path: "/ams/depreciation",
    staticData: permissionStaticData("/ams/depreciation", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/depreciation-page"), "DepreciationPage"),
  }),
  createRoute({
    getParentRoute: () => amsShellRoute,
    path: "/ams/investment",
    staticData: permissionStaticData("/ams/investment", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/investment-page"), "InvestmentPage"),
  }),
  createRoute({
    getParentRoute: () => amsShellRoute,
    path: "/ams/sheets",
    staticData: permissionStaticData("/ams/sheets", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/sheets-page"), "SheetsPage"),
  }),
  createRoute({
    getParentRoute: () => amsShellRoute,
    path: "/ams/roles",
    staticData: permissionStaticData("/ams/roles", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/roles-page"), "RolesPage"),
  }),
  createRoute({
    getParentRoute: () => amsShellRoute,
    path: "/ams/catalog",
    staticData: permissionStaticData("/ams/catalog", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/catalog-page"), "CatalogPage"),
  }),
  createRoute({
    getParentRoute: () => amsShellRoute,
    path: "/ams/activity-log",
    staticData: permissionStaticData("/ams/activity-log", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/activity-log-page"), "ActivityLogPage"),
  }),
];

const mobileRoutes = [
  createRoute({
    getParentRoute: () => amsMobileRoute,
    path: "/ams/m",
    staticData: permissionStaticData("/ams/m", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/mobile-home-page"), "MobileHomePage"),
  }),
  createRoute({
    getParentRoute: () => amsMobileRoute,
    path: "/ams/m/tasks",
    staticData: permissionStaticData("/ams/m/tasks", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/mobile-tasks-page"), "MobileTasksPage"),
  }),
  createRoute({
    getParentRoute: () => amsMobileRoute,
    path: "/ams/m/tasks/$taskId",
    staticData: permissionStaticData("/ams/m/tasks/$taskId", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/mobile-task-detail-page"), "MobileTaskDetailPage"),
  }),
  createRoute({
    getParentRoute: () => amsMobileRoute,
    path: "/ams/m/search",
    staticData: permissionStaticData("/ams/m/search", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/mobile-search-page"), "MobileSearchPage"),
  }),
  createRoute({
    getParentRoute: () => amsMobileRoute,
    path: "/ams/m/sync",
    staticData: permissionStaticData("/ams/m/sync", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/mobile-sync-page"), "MobileSyncPage"),
  }),
  createRoute({
    getParentRoute: () => amsMobileRoute,
    path: "/ams/m/menu",
    staticData: permissionStaticData("/ams/m/menu", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/mobile-menu-page"), "MobileMenuPage"),
  }),
  createRoute({
    getParentRoute: () => amsMobileRoute,
    path: "/ams/m/scan",
    staticData: permissionStaticData("/ams/m/scan", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/mobile-scan-page"), "MobileScanPage"),
  }),
  createRoute({
    getParentRoute: () => amsMobileRoute,
    path: "/ams/m/a/$assetId",
    staticData: permissionStaticData("/ams/m/a/$assetId", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/mobile-asset-page"), "MobileAssetPage"),
  }),
  createRoute({
    getParentRoute: () => amsMobileRoute,
    path: "/ams/m/a/$assetId/report",
    staticData: permissionStaticData("/ams/m/a/$assetId/report", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/mobile-report-page"), "MobileReportPage"),
  }),
  createRoute({
    getParentRoute: () => amsMobileRoute,
    path: "/ams/m/move",
    staticData: permissionStaticData("/ams/m/move", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/mobile-move-page"), "MobileMovePage"),
  }),
  createRoute({
    getParentRoute: () => amsMobileRoute,
    path: "/ams/m/school/$schoolId",
    staticData: permissionStaticData("/ams/m/school/$schoolId", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/mobile-school-page"), "MobileSchoolPage"),
  }),
  createRoute({
    getParentRoute: () => amsMobileRoute,
    path: "/ams/m/install/$movementId",
    staticData: permissionStaticData("/ams/m/install/$movementId", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/mobile-install-page"), "MobileInstallPage"),
  }),
  createRoute({
    getParentRoute: () => amsMobileRoute,
    path: "/ams/m/sign/$movementId",
    staticData: permissionStaticData("/ams/m/sign/$movementId", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/mobile-sign-page"), "MobileSignPage"),
  }),
  createRoute({
    getParentRoute: () => amsMobileRoute,
    path: "/ams/m/audit",
    staticData: permissionStaticData("/ams/m/audit", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/mobile-audit-rooms-page"), "MobileAuditRoomsPage"),
  }),
  createRoute({
    getParentRoute: () => amsMobileRoute,
    path: "/ams/m/audit/$roundId/$roomId",
    staticData: permissionStaticData("/ams/m/audit/$roundId/$roomId", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/mobile-audit-scan-page"), "MobileAuditScanPage"),
  }),
  createRoute({
    getParentRoute: () => amsMobileRoute,
    path: "/ams/m/labels/$jobId",
    staticData: permissionStaticData("/ams/m/labels/$jobId", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/mobile-label-pair-page"), "MobileLabelPairPage"),
  }),
  createRoute({
    getParentRoute: () => amsMobileRoute,
    path: "/ams/m/label/$token",
    staticData: permissionStaticData("/ams/m/label/$token", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/mobile-label-onboard-page"), "MobileLabelOnboardPage"),
  }),
  createRoute({
    getParentRoute: () => amsMobileRoute,
    path: "/ams/m/onboard/$roomId",
    staticData: permissionStaticData("/ams/m/onboard/$roomId", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/mobile-onboard-room-page"), "MobileOnboardRoomPage"),
  }),
];

// Printed on every label (`https://ams.erg.edu.vn/t/{token}`): public, the page itself tells signed-in phones from strangers.
export const amsPublicRoutes = [
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/t/$token",
    staticData: permissionStaticData("/t/$token", "AMS"),
    component: lazyRouteComponent(() => import("@/features/ams/pages/label-entry-page"), "LabelEntryPage"),
  }),
];

/** Children of `_authed`. */
export const amsRoutes = [amsShellRoute.addChildren([...desktopRoutes, ...timekeepingRoutes]), amsMobileRoute.addChildren(mobileRoutes)];
