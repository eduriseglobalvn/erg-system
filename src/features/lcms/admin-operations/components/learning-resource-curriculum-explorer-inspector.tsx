import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import LinkIcon from "@mui/icons-material/Link";
import { ErgButton } from "@/components/erg-mui";
import type { CurriculumContentItem, CurriculumFolder } from "@/features/lcms/admin-operations/utils/learning-resource-curriculum-view-model";
import { folderRoleLabel, resourcePalette, roleIcon, roleTone, statusLabel } from "./learning-resource-curriculum-explorer-model";

export function ResourceInspector({
  content,
  folder,
  onPrimaryAction,
}: {
  content?: CurriculumContentItem;
  folder?: CurriculumFolder;
  onPrimaryAction?: () => void;
}) {
  const targetTone = content ? roleTone(content.kind) : folder ? roleTone(folder.role) : roleTone("subject");
  const title = content?.title ?? folder?.title ?? "Chưa chọn mục";
  const description = content?.description ?? folder?.description ?? "Chọn một môn học, level, chủ đề hoặc học liệu để xem chi tiết.";

  return (
    <Box component="aside" sx={{ bgcolor: "background.default", borderLeft: 1, borderColor: resourcePalette.border, height: "100%", minHeight: 0, overflowY: "auto", p: 2, scrollbarGutter: "stable" }}>
      <Box sx={{ bgcolor: "background.paper", border: 1, borderColor: targetTone.border, borderRadius: 3, p: 2 }}>
        <Box component="span" sx={{ bgcolor: targetTone.background, border: 1, borderColor: targetTone.border, borderRadius: 2, color: targetTone.foreground, display: "grid", height: 44, placeItems: "center", width: 44 }}>
          {content ? roleIcon(content.kind) : roleIcon(folder?.role ?? "subject")}
        </Box>
        <Typography variant="subtitle1" component="h3" sx={{ color: "text.primary", fontWeight: "fontWeightBold", mt: 2 }}>{title}</Typography>
        <Typography variant="body2" sx={{ color: "text.secondary", mt: 1 }}>{description}</Typography>
        {content && onPrimaryAction ? (
          <ErgButton variant="contained" size="small" startIcon={<LinkIcon fontSize="small" />} onClick={onPrimaryAction} sx={{ mt: 2 }}>
            {content.actionLabel}
          </ErgButton>
        ) : null}
      </Box>

      <Box sx={{ display: "flex", flexDirection: "column", gap: 1, mt: 2 }}>
        {folder ? (
          <>
            <InspectorRow label="Loại" value={folderRoleLabel(folder.role)} />
            <InspectorRow label="Đường dẫn" value={folder.pathLabels.join(" / ")} />
            <InspectorRow label="Level" value={String(folder.summary.levels)} />
            <InspectorRow label="Chủ đề" value={String(folder.summary.topics)} />
            <InspectorRow label="Bài giảng" value={String(folder.summary.lectures)} />
            <InspectorRow label="Tài liệu" value={String(folder.summary.documents)} />
            <InspectorRow label="Bài tập" value={String(folder.summary.exercises)} />
            <InspectorRow label="Trạng thái" value={statusLabel(folder.status)} />
          </>
        ) : null}
        {content ? (
          <>
            <InspectorRow label="Loại" value={content.typeLabel} />
            <InspectorRow label="Nguồn" value={content.sourceLabel} />
            <InspectorRow label="Trạng thái" value={statusLabel(content.status)} />
            {content.fileType ? <InspectorRow label="Định dạng" value={content.fileType} /> : null}
            {content.questionCount ? <InspectorRow label="Số câu" value={String(content.questionCount)} /> : null}
            {content.durationMinutes ? <InspectorRow label="Thời lượng" value={`${content.durationMinutes} phút`} /> : null}
            {content.meta.map((meta) => (
              <InspectorRow key={meta} label="Metadata" value={meta} />
            ))}
          </>
        ) : null}
      </Box>
    </Box>
  );
}

export function InspectorRow({ label, value }: { label: string; value: string }) {
  return (
    <Box sx={{ alignItems: "flex-start", bgcolor: "background.paper", border: 1, borderColor: resourcePalette.border, borderRadius: 2, display: "flex", gap: 1.5, justifyContent: "space-between", px: 1.5, py: 1, typography: "body2" }}>
      <Box component="span" sx={{ color: "text.secondary", flexShrink: 0, fontWeight: "fontWeightMedium" }}>{label}</Box>
      <Box component="span" sx={{ color: "text.primary", fontWeight: "fontWeightBold", minWidth: 0, textAlign: "right" }}>{value || "-"}</Box>
    </Box>
  );
}
