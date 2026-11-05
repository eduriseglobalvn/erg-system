import type { MouseEvent } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import type { CurriculumContentItem, CurriculumContentKind, CurriculumTarget } from "@/features/lcms/admin-operations/utils/learning-resource-curriculum-view-model";
import { ContentCard } from "./learning-resource-curriculum-explorer-grid";
import { resourcePalette, roleIcon, roleTone, targetsEqual } from "./learning-resource-curriculum-explorer-model";

type TopicContentLanesProps = {
  contentGroups: Record<CurriculumContentKind, CurriculumContentItem[]>;
  selectedTarget?: CurriculumTarget | null;
  onAddContent: (kind: CurriculumContentKind) => void;
  onOpenContent: (item: CurriculumContentItem) => void;
  onSelectContent: (item: CurriculumContentItem) => void;
  onContextMenu?: (event: MouseEvent, item: CurriculumContentItem) => void;
};

export function TopicContentLanes({
  contentGroups,
  selectedTarget,
  onAddContent,
  onOpenContent,
  onSelectContent,
  onContextMenu,
}: TopicContentLanesProps) {
  const lanes: Array<{ kind: CurriculumContentKind; title: string; description: string; action: string }> = [
    { kind: "lecture", title: "Bài giảng", description: "Google Slides hoặc PPTX dùng trên LMS.", action: "Thêm bài giảng" },
    { kind: "resource", title: "Tài liệu", description: "PDF, Drive, Video, Audio hoặc file tham khảo.", action: "Gắn tài liệu" },
    { kind: "exercise", title: "Bài tập từ Quiz bank", description: "Train/Test quiz lấy từ ngân hàng bài tập.", action: "Gắn bài tập từ Quiz bank" },
  ];

  return (
    <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "none", lg: "repeat(3, minmax(0, 1fr))" }, height: "100%", minHeight: 0, overflowY: "auto", p: 2.5, scrollbarGutter: "stable" }}>
      {lanes.map((lane) => {
        const items = contentGroups[lane.kind];
        const tone = roleTone(lane.kind);
        return (
          <Box component="section" key={lane.kind} sx={{ bgcolor: "background.paper", border: 1, borderColor: tone.border, borderRadius: 3, display: "flex", flexDirection: "column", minHeight: 420, minWidth: 0 }}>
            <Box sx={{ bgcolor: lane.kind === "exercise" ? resourcePalette.redSoft : resourcePalette.blueSoft, borderBottom: 1, borderColor: tone.border, px: 2, py: 1.5 }}>
              <Box sx={{ alignItems: "center", display: "flex", gap: 1.5, justifyContent: "space-between" }}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="subtitle2" component="h3" noWrap sx={{ color: "text.primary", fontWeight: "fontWeightBold" }}>{lane.title}</Typography>
                  <Typography variant="caption" sx={{ color: "text.secondary", display: "-webkit-box", mt: 0.25, overflow: "hidden", WebkitBoxOrient: "vertical", WebkitLineClamp: 2 }}>{lane.description}</Typography>
                </Box>
                <Box component="span" sx={{ bgcolor: "background.paper", borderRadius: 1, color: tone.foreground, fontWeight: "fontWeightBold", px: 1, py: 0.5, typography: "caption" }}>
                  {items.length}
                </Box>
              </Box>
            </Box>
            <Box sx={{ display: "flex", flex: 1, flexDirection: "column", gap: 1.5, minHeight: 0, overflowY: "auto", p: 1.5 }}>
              {items.map((item) => (
                <ContentCard
                  key={item.id}
                  item={item}
                  selected={targetsEqual(selectedTarget, item.target)}
                  onClick={() => onSelectContent(item)}
                  onContextMenu={(event) => onContextMenu?.(event, item)}
                  onOpen={() => onOpenContent(item)}
                />
              ))}
              {!items.length ? (
                <Box
                  component="button"
                  type="button"
                  onClick={() => onAddContent(lane.kind)}
                  sx={{
                    alignItems: "center",
                    bgcolor: lane.kind === "exercise" ? "#FFF9FA" : "#F8FBFF",
                    border: "1px dashed",
                    borderColor: tone.border,
                    borderRadius: 2,
                    color: tone.foreground,
                    cursor: "pointer",
                    display: "flex",
                    flexDirection: "column",
                    font: "inherit",
                    fontWeight: "fontWeightBold",
                    justifyContent: "center",
                    minHeight: 142,
                    px: 2,
                    textAlign: "center",
                    "&:hover": { bgcolor: "background.paper" },
                  }}
                >
                  {roleIcon(lane.kind)}
                  <Box component="span" sx={{ mt: 1.5 }}>{lane.action}</Box>
                </Box>
              ) : null}
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}
