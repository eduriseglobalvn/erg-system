import Box from "@mui/material/Box";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import type { ReactNode } from "react";

import { ErgPageHeader } from "@/components/erg-mui/erg-page-header";
import { useAccessConsole } from "@/features/iam/components/access-console-context";
import { useAccessCatalog, useAccessOverview, useAccessScreens } from "@/features/iam/hooks/use-iam-queries";
import type { AccessTab } from "@/features/iam/lib/access-search";
import { formatCount } from "@/features/iam/lib/access-text";
import { indexCatalog } from "@/features/iam/lib/role-draft";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const AUDIT_TAB = "audit-log";

function TabLabel({ count, label }: { count?: number; label: string }) {
  return (
    <Box component="span" sx={{ alignItems: "center", display: "inline-flex", gap: 0.75 }}>
      {label}
      {count === undefined ? null : (
        <Box component="span" sx={{ bgcolor: t.color.divider, borderRadius: `${t.radius.chip}px`, color: t.color.textSecondary, px: 1, py: "1px", ...t.type.noteMedium }}>
          {formatCount(count)}
        </Box>
      )}
    </Box>
  );
}

/** Title, the tab's own buttons, the tab bar with live counts, then the tab. */
export function AccessFrame({ actions, children }: { actions?: ReactNode; children: ReactNode }) {
  const { abilities, go, openAuditLog, search } = useAccessConsole();
  const overview = useAccessOverview().data;
  const catalog = useAccessCatalog().data;
  const screens = useAccessScreens().data;
  const tabs: Array<{ count?: number; label: string; value: AccessTab }> = [
    { label: "Tổng quan", value: "overview" },
    { count: overview?.members, label: "Thành viên", value: "members" },
    { count: overview?.groups, label: "Nhóm", value: "groups" },
    { count: overview?.roles.total, label: "Vai trò", value: "roles" },
    { count: catalog && indexCatalog(catalog).actionCount, label: "Danh mục quyền", value: "permissions" },
    { count: screens?.length, label: "Màn hình", value: "screens" },
  ];

  return (
    <Box sx={{ minHeight: "100%" }}>
      <ErgPageHeader
        description="Ai được làm gì, ở đâu. Mỗi dòng là một lượt cấp quyền: người hoặc nhóm, vai trò, phạm vi."
        primaryAction={actions}
        title="Quản lý truy cập"
      />
      <Tabs
        aria-label="Các phần của quản lý truy cập"
        onChange={(_, value: AccessTab | typeof AUDIT_TAB) => (value === AUDIT_TAB ? openAuditLog() : go({ tab: value }))}
        scrollButtons="auto"
        sx={{ borderBottom: 1, borderColor: "divider", mb: 2.5 }}
        value={search.tab ?? "overview"}
        variant="scrollable"
      >
        {tabs.map((tab) => <Tab key={tab.value} label={<TabLabel count={tab.count} label={tab.label} />} value={tab.value} />)}
        {abilities.readAudit ? <Tab label="Nhật ký" value={AUDIT_TAB} /> : null}
      </Tabs>
      {children}
    </Box>
  );
}
