import type { MouseEvent, ReactNode } from "react";
import Box from "@mui/material/Box";
import type { SxProps, Theme } from "@mui/material/styles";
import type { CurriculumContentItem, CurriculumFolder, CurriculumTarget } from "@/features/lcms/admin-operations/utils/learning-resource-curriculum-view-model";
import { StatusBadge } from "./learning-resource-curriculum-explorer-badges";
import { folderRoleLabel, resourcePalette, roleIcon, roleTone, targetsEqual } from "./learning-resource-curriculum-explorer-model";

const gridColumns = "minmax(300px, 1fr) 124px 124px 104px 128px 104px";

const headerCell = { px: 1.5, py: 1 };
const bodyCell = { color: "text.secondary", px: 1.5, py: 1 };

function rowSx(selected: boolean): SxProps<Theme> {
  return {
    alignItems: "center",
    bgcolor: selected ? "info.light" : "background.paper",
    border: 0,
    borderBottom: 1,
    borderColor: resourcePalette.border,
    boxShadow: selected ? `inset 4px 0 0 ${resourcePalette.blue}` : "none",
    color: "inherit",
    cursor: "pointer",
    display: "grid",
    font: "inherit",
    gridTemplateColumns: gridColumns,
    minHeight: 56,
    minWidth: 880,
    position: "relative",
    textAlign: "left",
    transition: "background-color 0.15s",
    typography: "body2",
    width: "100%",
    "&:hover": { bgcolor: selected ? "info.light" : "action.hover" },
    "&:focus": { outline: "none" },
    "&:focus-visible": { outline: 2, outlineColor: "primary.main", outlineOffset: -2 },
  };
}

function IconTile({ tone, children }: { tone: ReturnType<typeof roleTone>; children: ReactNode }) {
  return (
    <Box component="span" sx={{ bgcolor: tone.background, border: 1, borderColor: tone.border, borderRadius: 1, color: tone.foreground, display: "grid", flexShrink: 0, height: 28, placeItems: "center", width: 28 }}>
      {children}
    </Box>
  );
}

export function EnterpriseList({
  folders,
  items,
  selectedTarget,
  onContextMenuContent,
  onContextMenuFolder,
  onOpenContent,
  onOpenFolder,
  onSelectContent,
  onSelectFolder,
}: {
  folders: CurriculumFolder[];
  items: CurriculumContentItem[];
  selectedTarget?: CurriculumTarget | null;
  onContextMenuContent?: (event: MouseEvent, item: CurriculumContentItem) => void;
  onContextMenuFolder?: (event: MouseEvent, folder: CurriculumFolder) => void;
  onOpenContent?: (item: CurriculumContentItem) => void;
  onOpenFolder: (folder: CurriculumFolder) => void;
  onSelectContent?: (item: CurriculumContentItem) => void;
  onSelectFolder: (folder: CurriculumFolder) => void;
}) {
  return (
    <Box sx={{ bgcolor: "background.paper", height: "100%", minHeight: 0, overflow: "hidden" }} role="grid">
      <Box
        role="row"
        sx={{ bgcolor: "action.hover", borderBottom: 1, borderColor: resourcePalette.border, color: "text.secondary", display: "grid", fontWeight: "fontWeightBold", gridTemplateColumns: gridColumns, minWidth: 880, textTransform: "uppercase", typography: "caption" }}
      >
        <Box component="span" sx={{ ...headerCell, px: 2 }}>Tên</Box>
        <Box component="span" sx={headerCell}>Phân loại</Box>
        <Box component="span" sx={headerCell}>Nguồn</Box>
        <Box component="span" sx={headerCell}>Số lượng</Box>
        <Box component="span" sx={headerCell}>Trạng thái</Box>
        <Box component="span" sx={headerCell}>Cập nhật</Box>
      </Box>
      <Box sx={{ height: "calc(100% - 33px)", overflow: "auto", scrollbarGutter: "stable" }}>
        {folders.map((folder) => {
          const tone = roleTone(folder.role);
          const selected = targetsEqual(selectedTarget, folder.target);
          return (
            <Box
              key={folder.id}
              component="button"
              type="button"
              aria-selected={selected}
              role="row"
              sx={rowSx(selected)}
              onClick={() => onSelectFolder(folder)}
              onDoubleClick={() => onOpenFolder(folder)}
              onContextMenu={(event: MouseEvent) => onContextMenuFolder?.(event, folder)}
            >
              <Box component="span" sx={{ alignItems: "center", display: "flex", gap: 1, minWidth: 0, px: 2, py: 1 }}>
                <IconTile tone={tone}>{roleIcon(folder.role)}</IconTile>
                <Box component="span" sx={{ color: "text.primary", fontWeight: "fontWeightBold", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{folder.title}</Box>
              </Box>
              <Box component="span" sx={bodyCell}>{folderRoleLabel(folder.role)}</Box>
              <Box component="span" sx={bodyCell}>Taxonomy</Box>
              <Box component="span" sx={bodyCell}>{folder.summary.totalContent} mục</Box>
              <Box component="span" sx={headerCell}><StatusBadge status={folder.status} /></Box>
              <Box component="span" sx={bodyCell}>-</Box>
            </Box>
          );
        })}
        {items.map((item) => {
          const tone = roleTone(item.kind);
          const selected = targetsEqual(selectedTarget, item.target);
          return (
            <Box
              key={item.id}
              component="button"
              type="button"
              aria-selected={selected}
              role="row"
              sx={rowSx(selected)}
              onClick={() => onSelectContent?.(item)}
              onDoubleClick={() => onOpenContent?.(item)}
              onContextMenu={(event: MouseEvent) => onContextMenuContent?.(event, item)}
            >
              <Box component="span" sx={{ alignItems: "center", display: "flex", gap: 1, minWidth: 0, px: 2, py: 1 }}>
                <IconTile tone={tone}>{roleIcon(item.kind)}</IconTile>
                <Box component="span" sx={{ minWidth: 0 }}>
                  <Box component="span" sx={{ color: "text.primary", display: "block", fontWeight: "fontWeightBold", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.title}</Box>
                  {item.description ? <Box component="span" sx={{ color: "text.secondary", display: "block", mt: 0.25, overflow: "hidden", textOverflow: "ellipsis", typography: "caption", whiteSpace: "nowrap" }}>{item.description}</Box> : null}
                </Box>
              </Box>
              <Box component="span" sx={bodyCell}>{item.typeLabel}</Box>
              <Box component="span" sx={bodyCell}>{item.sourceLabel}</Box>
              <Box component="span" sx={bodyCell}>{item.questionCount ? `${item.questionCount} câu` : item.fileType ?? ""}</Box>
              <Box component="span" sx={headerCell}><StatusBadge status={item.status} /></Box>
              <Box component="span" sx={bodyCell}>-</Box>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
