import type { MouseEvent } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import FileText from "@mui/icons-material/Article";
import type { CurriculumContentItem, CurriculumTarget } from "@/features/lcms/admin-operations/utils/learning-resource-curriculum-view-model";
import { SmallBadge, StatusBadge } from "./learning-resource-curriculum-explorer-badges";
import { resourcePalette, roleIcon, roleTone, targetsEqual } from "./learning-resource-curriculum-explorer-model";

export function EnterpriseContentGrid({
  items,
  selectedTarget,
  onOpenContent,
  onSelectContent,
}: {
  items: CurriculumContentItem[];
  selectedTarget?: CurriculumTarget | null;
  onOpenContent: (item: CurriculumContentItem) => void;
  onSelectContent: (item: CurriculumContentItem) => void;
}) {
  if (!items.length) {
    return (
      <Box sx={{ alignItems: "center", bgcolor: "background.default", display: "flex", height: "100%", justifyContent: "center", minHeight: 320, p: 4, textAlign: "center" }}>
        <Box sx={{ maxWidth: 384 }}>
          <Box component="span" sx={{ bgcolor: resourcePalette.blueSoft, border: 1, borderColor: resourcePalette.blueBorder, borderRadius: 2, color: resourcePalette.blue, display: "grid", height: 48, mx: "auto", placeItems: "center", width: 48 }}>
            <FileText />
          </Box>
          <Typography variant="subtitle2" component="h3" sx={{ color: "text.primary", fontWeight: "fontWeightBold", mt: 1.5 }}>Chưa có nội dung</Typography>
          <Typography variant="body2" sx={{ color: "text.secondary", mt: 0.5 }}>Thêm bài giảng, bài tập hoặc tài liệu từ thanh công cụ phía trên.</Typography>
        </Box>
      </Box>
    );
  }

  return (
    <Box sx={{ bgcolor: "background.default", height: "100%", overflowY: "auto", p: 2.5, scrollbarGutter: "stable" }}>
      <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))" }}>
        {items.map((item) => (
          <ContentCard
            key={item.id}
            item={item}
            selected={targetsEqual(selectedTarget, item.target)}
            onClick={() => onSelectContent(item)}
            onOpen={() => onOpenContent(item)}
          />
        ))}
      </Box>
    </Box>
  );
}

export function ContentCard({
  item,
  selected,
  onClick,
  onContextMenu,
  onOpen,
}: {
  item: CurriculumContentItem;
  selected?: boolean;
  onClick: () => void;
  onContextMenu?: (event: MouseEvent<HTMLDivElement>) => void;
  onOpen: () => void;
}) {
  const tone = roleTone(item.kind);

  return (
    <Box
      role="button"
      tabIndex={0}
      aria-selected={selected}
      sx={{
        bgcolor: selected ? "info.light" : "background.paper",
        border: 1,
        borderColor: selected ? resourcePalette.blue : tone.border,
        borderRadius: 2,
        boxShadow: selected ? `0 0 0 3px ${resourcePalette.blueSoft}` : "none",
        cursor: "pointer",
        minHeight: 188,
        p: 2,
        position: "relative",
        textAlign: "left",
        transition: "background-color 0.15s, border-color 0.15s, box-shadow 0.15s",
        "&:hover": { bgcolor: selected ? "info.light" : "action.hover", borderColor: "primary.main", boxShadow: 2 },
        "&:focus": { outline: "none" },
        "&:focus-visible": { outline: 2, outlineColor: "primary.main" },
      }}
      onClick={onClick}
      onContextMenu={onContextMenu}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onClick();
        }
      }}
    >
      {selected ? <Box component="span" sx={{ bgcolor: resourcePalette.blue, borderRadius: "8px 0 0 8px", bottom: 0, left: 0, position: "absolute", top: 0, width: 4 }} aria-hidden="true" /> : null}
      <Box sx={{ alignItems: "flex-start", display: "flex", gap: 1.5 }}>
        <Box component="span" sx={{ bgcolor: tone.background, border: 1, borderColor: tone.border, borderRadius: 2, color: tone.foreground, display: "grid", flexShrink: 0, height: 36, placeItems: "center", width: 36 }}>
          {roleIcon(item.kind)}
        </Box>
        <Box component="span" sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="subtitle2" component="span" sx={{ color: "text.primary", display: "-webkit-box", fontWeight: "fontWeightBold", overflow: "hidden", WebkitBoxOrient: "vertical", WebkitLineClamp: 2 }}>{item.title}</Typography>
          <Box component="span" sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, mt: 0.5 }}>
            <SmallBadge label={item.sourceLabel} tone={item.kind === "exercise" ? "red" : "blue"} />
            {item.fileType ? <SmallBadge label={item.fileType} tone="neutral" /> : null}
          </Box>
        </Box>
      </Box>
      <Typography variant="caption" component="div" sx={{ color: "text.secondary", display: "-webkit-box", minHeight: 40, mt: 1.5, overflow: "hidden", WebkitBoxOrient: "vertical", WebkitLineClamp: 2 }}>
        {item.description || item.meta.join(" / ") || item.typeLabel}
      </Typography>
      <Box sx={{ alignItems: "center", display: "flex", gap: 1, justifyContent: "space-between", mt: 1 }}>
        <StatusBadge status={item.status} />
        <Typography variant="caption" noWrap sx={{ color: "text.secondary", fontWeight: "fontWeightMedium" }}>{item.questionCount ? `${item.questionCount} câu` : item.fileType ?? item.typeLabel}</Typography>
      </Box>
      <Box
        component="button"
        type="button"
        sx={{
          alignItems: "center",
          bgcolor: tone.background,
          border: 0,
          borderRadius: 2,
          color: tone.foreground,
          cursor: "pointer",
          display: "inline-flex",
          font: "inherit",
          fontWeight: "fontWeightBold",
          height: 32,
          mt: 1.5,
          px: 1.5,
          typography: "caption",
        }}
        onClick={(event) => {
          event.stopPropagation();
          onOpen();
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            event.stopPropagation();
            onOpen();
          }
        }}
      >
        {item.actionLabel}
      </Box>
    </Box>
  );
}
