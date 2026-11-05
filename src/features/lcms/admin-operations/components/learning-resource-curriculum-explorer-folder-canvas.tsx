import type { MouseEvent } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Folder from "@mui/icons-material/Folder";
import type { ExplorerViewMode } from "@/components/learning-resources/explorer-ui";
import type { CurriculumFolder, CurriculumTarget } from "@/features/lcms/admin-operations/utils/learning-resource-curriculum-view-model";
import { MiniCount } from "./learning-resource-curriculum-explorer-badges";
import { EnterpriseList } from "./learning-resource-curriculum-explorer-list";
import { folderRoleLabel, resourcePalette, roleIcon, roleTone, targetsEqual } from "./learning-resource-curriculum-explorer-model";

type CurriculumFolderCanvasProps = {
  folders: CurriculumFolder[];
  parentFolder?: CurriculumFolder;
  selectedTarget?: CurriculumTarget | null;
  viewMode: ExplorerViewMode;
  onContextMenu?: (event: MouseEvent, folder: CurriculumFolder) => void;
  onOpenFolder: (folder: CurriculumFolder) => void;
  onSelectFolder: (folder: CurriculumFolder) => void;
};

export function CurriculumFolderCanvas({
  folders,
  parentFolder,
  selectedTarget,
  viewMode,
  onContextMenu,
  onOpenFolder,
  onSelectFolder,
}: CurriculumFolderCanvasProps) {
  const header = <FolderCanvasHeader folder={parentFolder} childCount={folders.length} />;

  if (!folders.length) {
    return (
      <Box sx={{ alignItems: "center", display: "flex", height: "100%", justifyContent: "center", minHeight: 340, p: 4, textAlign: "center" }}>
        <Box sx={{ maxWidth: 384 }}>
          <Folder sx={{ color: "text.disabled", fontSize: "3rem", mx: "auto" }} />
          <Typography variant="subtitle2" sx={{ color: "text.primary", fontWeight: "fontWeightBold", mt: 1.5 }}>Chưa có thư mục con</Typography>
          <Typography variant="body2" sx={{ color: "text.secondary", mt: 0.5 }}>Dùng thanh công cụ để tạo level hoặc chủ đề phù hợp với vị trí hiện tại.</Typography>
        </Box>
      </Box>
    );
  }

  if (viewMode === "list") {
    return (
      <EnterpriseList
        folders={folders}
        items={[]}
        selectedTarget={selectedTarget}
        onContextMenuFolder={onContextMenu}
        onOpenFolder={onOpenFolder}
        onSelectFolder={onSelectFolder}
      />
    );
  }

  return (
    <Box sx={{ bgcolor: "background.paper", display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}>
      {header}
      <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", p: 3, scrollbarGutter: "stable" }}>
        <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: "repeat(auto-fill, minmax(210px, 240px))" }}>
          {folders.map((folder) => (
            <FolderCard
              key={folder.id}
              folder={folder}
              selected={targetsEqual(selectedTarget, folder.target)}
              onClick={() => onSelectFolder(folder)}
              onContextMenu={(event) => onContextMenu?.(event, folder)}
              onDoubleClick={() => onOpenFolder(folder)}
            />
          ))}
        </Box>
      </Box>
    </Box>
  );
}

export function FolderCanvasHeader({ childCount, folder }: { childCount: number; folder?: CurriculumFolder }) {
  const role = folder?.role ?? "subject";
  const tone = roleTone(role);
  const childLabel = role === "subject" ? "level" : role === "level" ? "chủ đề" : "mục";

  return (
    <Box sx={{ alignItems: "center", bgcolor: "background.paper", borderBottom: 1, borderColor: resourcePalette.border, display: "flex", flexShrink: 0, gap: 1.5, justifyContent: "space-between", minHeight: 56, px: 3 }}>
      <Box sx={{ alignItems: "center", display: "flex", gap: 1.5, minWidth: 0 }}>
        <Box component="span" sx={{ bgcolor: tone.background, borderRadius: 1, color: tone.foreground, display: "grid", flexShrink: 0, height: 32, placeItems: "center", width: 32 }}>
          {roleIcon(role)}
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="caption" sx={{ color: "text.secondary", display: "block", fontWeight: "fontWeightBold", textTransform: "uppercase" }}>Đang mở {folderRoleLabel(role)}</Typography>
          <Typography variant="subtitle2" noWrap sx={{ color: "text.primary", fontWeight: "fontWeightBold" }}>{folder?.pathLabels.join(" / ") || "Kho học liệu"}</Typography>
        </Box>
      </Box>
      <Typography variant="caption" sx={{ color: "text.secondary", flexShrink: 0, fontWeight: "fontWeightMedium" }}>
        {childCount} {childLabel} bên trong
      </Typography>
    </Box>
  );
}

export function FolderCard({
  folder,
  selected,
  onClick,
  onContextMenu,
  onDoubleClick,
}: {
  folder: CurriculumFolder;
  selected?: boolean;
  onClick: () => void;
  onContextMenu?: (event: MouseEvent<HTMLButtonElement>) => void;
  onDoubleClick: () => void;
}) {
  const tone = roleTone(folder.role);

  return (
    <Box
      component="button"
      type="button"
      sx={{
        alignItems: "center",
        bgcolor: selected ? "info.light" : "background.paper",
        border: 1,
        borderColor: selected ? tone.foreground : resourcePalette.border,
        borderRadius: 2,
        boxShadow: selected ? `0 0 0 3px ${tone.background}` : "none",
        color: "inherit",
        cursor: "pointer",
        display: "flex",
        font: "inherit",
        gap: 1.5,
        height: 92,
        px: 2,
        textAlign: "left",
        transition: "background-color 0.15s, border-color 0.15s",
        "&:hover": { bgcolor: selected ? "info.light" : "action.hover", borderColor: resourcePalette.blueBorder },
      }}
      onClick={onClick}
      onContextMenu={onContextMenu}
      onDoubleClick={onDoubleClick}
    >
      <Box sx={{ alignItems: "center", display: "flex", flexShrink: 0 }}>
        <Box component="span" sx={{ bgcolor: tone.background, borderRadius: 2, color: tone.foreground, display: "grid", flexShrink: 0, height: 44, placeItems: "center", width: 44 }}>
          {roleIcon(folder.role)}
        </Box>
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="subtitle2" component="h3" sx={{ color: "text.primary", display: "-webkit-box", fontWeight: "fontWeightBold", overflow: "hidden", WebkitBoxOrient: "vertical", WebkitLineClamp: 2 }}>{folder.title}</Typography>
        <Typography variant="caption" noWrap component="p" sx={{ color: "text.secondary", mt: 0.5 }}>{simpleFolderCount(folder)}</Typography>
      </Box>
      <Box sx={{ display: "none" }}>
        <MiniCount label="Chủ đề" value={folder.summary.topics} tone="blue" />
        <MiniCount label="Bài giảng" value={folder.summary.lectures} tone="blue" />
        <MiniCount label="Tài liệu" value={folder.summary.documents} tone="blue" />
        <MiniCount label="Bài tập" value={folder.summary.exercises} tone="red" />
      </Box>
    </Box>
  );
}

function simpleFolderCount(folder: CurriculumFolder) {
  if (folder.role === "subject") return `${folder.summary.levels} level`;
  if (folder.role === "level") return `${folder.summary.topics} chủ đề`;
  return `${folder.summary.totalContent} học liệu`;
}
