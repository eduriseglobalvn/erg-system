import Add from "@mui/icons-material/Add";
import AutoStories from "@mui/icons-material/AutoStories";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";

import type { StudioSubject } from "@/features/lcms/admin-operations/types/learning-resource-authoring";

export function SubjectRail({
  subjects,
  selectedSubjectId,
  query,
  onSelectSubject,
  onBackToSubjects,
  onCreateSubject,
}: {
  subjects: StudioSubject[];
  selectedSubjectId?: string;
  query: string;
  onSelectSubject: (id: string) => void;
  onBackToSubjects: () => void;
  onCreateSubject?: () => void;
}) {
  const normalizedQuery = query.trim().toLocaleLowerCase("vi");
  const visibleSubjects = normalizedQuery
    ? subjects.filter((subject) => `${subject.label} ${subject.description ?? ""}`.toLocaleLowerCase("vi").includes(normalizedQuery))
    : subjects;

  return (
    <Box component="aside" sx={{ bgcolor: "background.paper", borderRight: 1, borderColor: "divider", display: "flex", flexDirection: "column", minHeight: 0 }}>
      <Box sx={{ alignItems: "center", borderBottom: 1, borderColor: "divider", display: "flex", flexShrink: 0, height: 48, justifyContent: "space-between", px: 1.5 }}>
        <Typography variant="caption" sx={{ color: "text.secondary", fontWeight: "fontWeightBold", textTransform: "uppercase" }}>Môn học</Typography>
        <Box sx={{ alignItems: "center", display: "flex", gap: 0.5 }}>
          {onCreateSubject ? (
            <Tooltip title="Tạo môn học mới">
              <IconButton size="small" color="primary" onClick={onCreateSubject} sx={{ p: 0.5 }}>
                <Add sx={{ fontSize: 18 }} />
              </IconButton>
            </Tooltip>
          ) : null}
          <Button size="small" variant="text" onClick={onBackToSubjects} sx={{ minWidth: 0, px: 0.75, fontSize: 12 }}>
            Quản lý
          </Button>
        </Box>
      </Box>
      <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", p: 1, scrollbarGutter: "stable" }}>
        {visibleSubjects.map((subject) => {
          const selected = subject.id === selectedSubjectId;
          return (
            <Box
              key={subject.id}
              component="button"
              type="button"
              sx={{
                alignItems: "center",
                bgcolor: selected ? "info.light" : "transparent",
                border: 1,
                borderColor: selected ? "primary.main" : "transparent",
                borderRadius: 2,
                color: "inherit",
                cursor: "pointer",
                display: "flex",
                font: "inherit",
                gap: 1.5,
                mb: 0.5,
                px: 1.5,
                py: 1.25,
                textAlign: "left",
                transition: "background-color 0.15s",
                width: "100%",
                "&:hover": { bgcolor: selected ? "info.light" : "action.hover" },
                "&:focus-visible": { outline: 2, outlineColor: "primary.main" },
              }}
              onClick={() => onSelectSubject(subject.id)}
            >
              <Box component="span" sx={{ bgcolor: selected ? "background.paper" : "action.hover", borderRadius: 2, color: selected ? "primary.main" : "text.secondary", display: "grid", flexShrink: 0, height: 32, placeItems: "center", width: 32 }}>
                <AutoStories fontSize="small" />
              </Box>
              <Box component="span" sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="body2" component="span" noWrap sx={{ display: "block", fontWeight: "fontWeightBold" }}>{subject.label}</Typography>
                <Typography variant="caption" component="span" sx={{ color: "text.secondary", display: "block", mt: 0.25 }}>{subject.groupCount} level · {subject.lessonCount} bài học</Typography>
              </Box>
            </Box>
          );
        })}
        {!visibleSubjects.length ? <Typography variant="caption" component="p" sx={{ color: "text.secondary", px: 1.5, py: 3, textAlign: "center" }}>Không tìm thấy môn học.</Typography> : null}
      </Box>
      {onCreateSubject ? (
        <Box sx={{ borderTop: 1, borderColor: "divider", p: 1 }}>
          <Button
            variant="outlined"
            size="small"
            fullWidth
            startIcon={<Add fontSize="small" />}
            onClick={onCreateSubject}
            sx={{
              textTransform: "none",
              fontSize: 12,
              fontWeight: 600,
              borderRadius: 1.5,
              borderColor: "#CBD5E1",
              color: "#0F6CBD",
              "&:hover": { borderColor: "#0F6CBD", bgcolor: "#F0F7FF" },
            }}
          >
            Thêm môn học
          </Button>
        </Box>
      ) : null}
    </Box>
  );
}
