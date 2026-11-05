import type { MouseEvent, ReactNode } from "react";
import Box from "@mui/material/Box";
import ChevronRight from "@mui/icons-material/ChevronRight";
import Plus from "@mui/icons-material/Add";
import type { CurriculumContentKind, CurriculumFolderRole } from "@/features/lcms/admin-operations/utils/learning-resource-curriculum-view-model";
import { resourcePalette, roleIcon, roleTone } from "./learning-resource-curriculum-explorer-model";

export function ResourceTaxonomyTree({
  children,
  empty,
  onContextMenu,
}: {
  children: ReactNode;
  empty?: ReactNode;
  onContextMenu?: (event: MouseEvent<HTMLElement>) => void;
}) {
  return (
    <Box
      component="aside"
      sx={{ bgcolor: "background.default", borderRight: 1, borderColor: resourcePalette.border, minHeight: 0, overflowY: "auto", px: 1.5, py: 1.5, scrollbarGutter: "stable" }}
      onContextMenu={onContextMenu}
    >
      <Box component="nav" sx={{ display: "flex", flexDirection: "column", gap: 0.5 }}>{children || empty}</Box>
    </Box>
  );
}

type ResourceTreeRowProps = {
  action?: ReactNode;
  countLabel?: string;
  depth?: number;
  expanded?: boolean;
  hasChildren?: boolean;
  label: string;
  role: CurriculumFolderRole | CurriculumContentKind;
  selected?: boolean;
  title?: string;
  onAction?: () => void;
  onContextMenu?: (event: MouseEvent<HTMLDivElement>) => void;
  onSelect: () => void;
  onToggle?: () => void;
};

const bareButton = { background: "none", border: 0, color: "inherit", cursor: "pointer", font: "inherit", p: 0 } as const;

export function ResourceTreeRow({
  action,
  countLabel,
  depth = 0,
  expanded,
  hasChildren,
  label,
  role,
  selected,
  title,
  onAction,
  onContextMenu,
  onSelect,
  onToggle,
}: ResourceTreeRowProps) {
  const tone = roleTone(role);

  return (
    <Box
      sx={{
        alignItems: "center",
        bgcolor: selected ? "info.light" : "transparent",
        borderRadius: 1,
        boxShadow: selected ? `inset 3px 0 0 ${tone.foreground}` : "none",
        color: selected ? tone.foreground : "text.primary",
        display: "flex",
        fontWeight: selected ? "fontWeightMedium" : "fontWeightRegular",
        gap: 0.5,
        height: 32,
        pl: `${8 + Math.min(depth, 8) * 18}px`,
        position: "relative",
        pr: 0.5,
        transition: "background-color 0.15s",
        typography: "body2",
        width: "100%",
        "&:hover": { bgcolor: selected ? "info.light" : "action.hover" },
        "&:hover [data-tree-action]": { opacity: 1 },
      }}
      onContextMenu={onContextMenu}
    >
      {hasChildren ? (
        <Box
          component="button"
          type="button"
          sx={{ ...bareButton, alignItems: "center", borderRadius: 1, color: "text.disabled", display: "grid", flexShrink: 0, height: 24, placeItems: "center", width: 20, "&:hover": { bgcolor: "action.hover" } }}
          onClick={(event: MouseEvent) => {
            event.stopPropagation();
            onToggle?.();
          }}
          aria-label={expanded ? "Thu gọn" : "Mở rộng"}
        >
          <ChevronRight fontSize="inherit" sx={{ transform: expanded ? "rotate(90deg)" : "none", transition: "transform 0.15s" }} />
        </Box>
      ) : (
        <Box component="span" sx={{ flexShrink: 0, width: 20 }} />
      )}
      <Box component="button" type="button" sx={{ ...bareButton, alignItems: "center", display: "flex", flex: 1, gap: 1, minWidth: 0, textAlign: "left" }} title={title ?? label} onClick={onSelect}>
        <Box component="span" sx={{ borderRadius: 0.5, color: tone.foreground, display: "grid", flexShrink: 0, height: 20, placeItems: "center", width: 20 }}>
          {roleIcon(role)}
        </Box>
        <Box component="span" sx={{ flex: 1, fontWeight: "fontWeightMedium", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{label}</Box>
        {countLabel ? <Box component="span" sx={{ color: "text.disabled", flexShrink: 0, fontWeight: "fontWeightMedium", pr: 0.5, typography: "caption" }}>{countLabel}</Box> : null}
      </Box>
      {action || onAction ? (
        <Box
          component="button"
          type="button"
          data-tree-action=""
          sx={{ ...bareButton, alignItems: "center", borderRadius: 1, color: "text.disabled", display: "grid", flexShrink: 0, height: 24, opacity: 0, placeItems: "center", transition: "opacity 0.15s, background-color 0.15s", width: 24, "&:hover": { bgcolor: resourcePalette.blueSoft, color: resourcePalette.blue }, "&:focus-visible": { opacity: 1 } }}
          onClick={(event: MouseEvent) => {
            event.stopPropagation();
            onAction?.();
          }}
          aria-label="Thêm bên trong"
        >
          {action ?? <Plus fontSize="inherit" />}
        </Box>
      ) : null}
    </Box>
  );
}
