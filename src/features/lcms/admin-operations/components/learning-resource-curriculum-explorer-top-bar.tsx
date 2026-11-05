import type { ChangeEvent } from "react";
import Box from "@mui/material/Box";
import type { SxProps, Theme } from "@mui/material/styles";
import BookOpen from "@mui/icons-material/AutoStories";
import ChevronLeft from "@mui/icons-material/ChevronLeft";
import ChevronRight from "@mui/icons-material/ChevronRight";
import RefreshCw from "@mui/icons-material/Refresh";
import Search from "@mui/icons-material/Search";
import { ErgButton, ErgIconButton } from "@/components/erg-mui";
import { ExplorerViewToggle, type ExplorerViewMode } from "@/components/learning-resources/explorer-ui";
import type { ContentSummary, ResourceCommandId, ResourceCommandSpec } from "@/features/lcms/admin-operations/utils/learning-resource-curriculum-view-model";
import { commandIcon, resourcePalette, uniqueCommands } from "./learning-resource-curriculum-explorer-model";
import { CompactSummary, SummaryChip } from "./learning-resource-curriculum-explorer-badges";

type BreadcrumbItem = {
  label: string;
  onClick: () => void;
};

type ResourceExplorerTopBarProps = {
  breadcrumbItems: BreadcrumbItem[];
  canGoBack: boolean;
  onBack: () => void;
  onRefresh: () => void;
  searchLabel: string;
  searchPlaceholder: string;
  searchValue: string;
  summary: ContentSummary;
  title?: string;
  onSearchChange: (value: string) => void;
};

export function ResourceExplorerTopBar({
  breadcrumbItems,
  canGoBack,
  onBack,
  onRefresh,
  searchLabel,
  searchPlaceholder,
  searchValue,
  summary,
  title,
  onSearchChange,
}: ResourceExplorerTopBarProps) {
  return (
    <Box component="header" sx={{ alignItems: "center", borderBottom: 1, borderColor: resourcePalette.border, display: "flex", flexShrink: 0, minHeight: 58, px: 2, py: 1.5 }}>
      <Box sx={{ alignItems: "center", display: "flex", gap: 1, minWidth: 0 }}>
        <ErgIconButton label="Quay lại" size="small" disabled={!canGoBack} onClick={onBack}>
          <ChevronLeft fontSize="small" />
        </ErgIconButton>
        <ErgIconButton label="Tiến tới" size="small" disabled>
          <ChevronRight fontSize="small" />
        </ErgIconButton>
        <ErgIconButton label="Tải lại" size="small" onClick={onRefresh}>
          <RefreshCw fontSize="small" />
        </ErgIconButton>
        <Box
          component="nav"
          title={title}
          sx={{ alignItems: "center", bgcolor: "background.paper", border: 1, borderColor: resourcePalette.border, borderRadius: 2, display: "flex", flex: 1, height: 36, minWidth: 0, overflow: "hidden", px: 1 }}
        >
          <BookOpen fontSize="small" sx={{ color: resourcePalette.blue, flexShrink: 0, mx: 1 }} />
          {breadcrumbItems.length ? (
            breadcrumbItems.map((item, index) => (
              <Box component="span" key={`${item.label}-${index}`} sx={{ alignItems: "center", display: "flex", minWidth: 0 }}>
                {index > 0 ? <ChevronRight fontSize="small" sx={{ color: "text.disabled", flexShrink: 0, mx: 0.5 }} /> : null}
                <Box
                  component="button"
                  type="button"
                  sx={{
                    background: "none",
                    border: 0,
                    borderRadius: 1,
                    color: index === breadcrumbItems.length - 1 ? "text.primary" : "text.secondary",
                    cursor: "pointer",
                    font: "inherit",
                    fontWeight: index === breadcrumbItems.length - 1 ? "fontWeightBold" : "fontWeightMedium",
                    minWidth: 0,
                    overflow: "hidden",
                    px: 0.75,
                    py: 0.5,
                    textAlign: "left",
                    textOverflow: "ellipsis",
                    typography: "body2",
                    whiteSpace: "nowrap",
                    "&:hover": { bgcolor: resourcePalette.blueSoft },
                  }}
                  onClick={item.onClick}
                >
                  {item.label}
                </Box>
              </Box>
            ))
          ) : (
            <Box component="span" sx={{ color: "text.secondary", fontWeight: "fontWeightMedium", typography: "body2" }}>Resources</Box>
          )}
        </Box>
        <CompactSummary summary={summary} />
        <Box component="label" sx={{ alignItems: "center", bgcolor: "background.paper", border: 1, borderColor: resourcePalette.border, borderRadius: 2, display: "flex", flexShrink: 0, height: 36, maxWidth: "28vw", px: 1.5, width: 280 }}>
          <Box component="span" sx={{ border: 0, clip: "rect(0 0 0 0)", height: 1, overflow: "hidden", position: "absolute", width: 1 }}>{searchLabel}</Box>
          <Search fontSize="small" sx={{ color: "text.secondary", mr: 1 }} />
          <Box
            component="input"
            value={searchValue}
            onChange={(event: ChangeEvent<HTMLInputElement>) => onSearchChange(event.target.value)}
            placeholder={searchPlaceholder}
            type="text"
            sx={{ background: "transparent", border: 0, color: "text.primary", flex: 1, font: "inherit", minWidth: 0, outline: "none", typography: "body2", "&::placeholder": { color: "text.disabled" } }}
          />
        </Box>
      </Box>
      <Box sx={{ display: "none" }}>
        <SummaryChip label="Level" value={summary.levels} tone="blue" />
        <SummaryChip label="Chủ đề" value={summary.topics} tone="blue" />
        <SummaryChip label="Bài giảng" value={summary.lectures} tone="blue" />
        <SummaryChip label="Tài liệu" value={summary.documents} tone="neutral" />
        <SummaryChip label="Bài tập" value={summary.exercises} tone="red" />
      </Box>
    </Box>
  );
}

type ResourceToolbarProps = {
  commands: ResourceCommandSpec[];
  viewMode: ExplorerViewMode;
  onCommand: (id: ResourceCommandId) => void;
  onViewModeChange: (mode: ExplorerViewMode) => void;
};

export function ResourceToolbar({ commands, viewMode, onCommand, onViewModeChange }: ResourceToolbarProps) {
  const visibleCommands = uniqueCommands(commands).filter((command) => command.enabled);
  const primaryCommand = visibleCommands.find((command) => command.tone === "primary");
  const secondaryCommands = visibleCommands.filter((command) => command.id !== primaryCommand?.id);

  return (
    <Box sx={{ alignItems: "center", bgcolor: "background.paper", borderBottom: 1, borderColor: resourcePalette.border, display: "flex", flexShrink: 0, gap: 1, height: 48, px: 2 }}>
      {primaryCommand ? <CommandButton command={primaryCommand} onCommand={onCommand} primary /> : null}
      <Box sx={{ alignItems: "center", display: "flex", flex: 1, gap: 0.5, minWidth: 0, overflow: "hidden" }}>
        {secondaryCommands.map((command) => (
          <CommandButton key={command.id} command={command} onCommand={onCommand} />
        ))}
      </Box>
      <ExplorerViewToggle viewMode={viewMode} onViewModeChange={onViewModeChange} />
    </Box>
  );
}

const toneSx: Record<string, SxProps<Theme>> = {
  blue: { bgcolor: resourcePalette.blueSoft, color: resourcePalette.blue },
  red: { bgcolor: resourcePalette.redSoft, color: "error.main", "&:hover": { bgcolor: resourcePalette.redBorder } },
  neutral: { color: "text.secondary" },
  danger: { color: "error.dark", "&:hover": { bgcolor: resourcePalette.redSoft } },
};

export function CommandButton({
  command,
  primary = false,
  onCommand,
}: {
  command: ResourceCommandSpec;
  primary?: boolean;
  onCommand: (id: ResourceCommandId) => void;
}) {
  const isPrimary = command.tone === "primary";
  return (
    <ErgButton
      variant={isPrimary ? "contained" : "text"}
      size="small"
      disabled={!command.enabled}
      onClick={() => onCommand(command.id)}
      title={command.label}
      startIcon={commandIcon(command.id)}
      sx={[{ flexShrink: 0, minWidth: primary ? 118 : undefined, whiteSpace: "nowrap" }, ...(isPrimary ? [] : [toneSx[command.tone] ?? toneSx.neutral])] as SxProps<Theme>}
    >
      {command.label}
    </ErgButton>
  );
}
