import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { alpha } from "@mui/material/styles";
import { AppSelect } from "@/components/erg-mui/app-select";
import { ErgSearchField, ErgTextField } from "@/components/erg-mui";
import { getTaxonomyIconColor, getTaxonomyIconId, taxonomyIconColorOptions, TaxonomyIcon, type TaxonomyRole } from "@/features/lcms/admin-operations/components/learning-resource-authoring-icons";
import type { StudioNode, StudioSubject } from "@/features/lcms/admin-operations/types/learning-resource-authoring";
import type { ExerciseLibraryItem } from "@/features/lcms/admin-operations/utils/learning-resource-content-dialog";
import { quickIconIdsByRole, RESOURCE_BLUE, RESOURCE_BLUE_BORDER, RESOURCE_BORDER } from "./learning-resource-authoring-create-dialog-config";
import { ExerciseOptionCard, Field, ReadOnlyField } from "./learning-resource-authoring-create-dialog-presentation";

export function TaxonomyFields({
  description,
  draftLevelId,
  draftLevelOptions,
  draftSubjectId,
  label,
  role,
  showLevelPicker,
  showSubjectPicker,
  subjects,
  onDescriptionChange,
  onLabelChange,
  onLevelChange,
  onSubjectChange,
}: {
  description: string;
  draftLevelId: string;
  draftLevelOptions: StudioNode[];
  draftSubjectId: string;
  label: string;
  role: TaxonomyRole;
  showLevelPicker: boolean;
  showSubjectPicker: boolean;
  subjects: StudioSubject[];
  onDescriptionChange: (value: string) => void;
  onLabelChange: (value: string) => void;
  onLevelChange: (value: string) => void;
  onSubjectChange: (value: string) => void;
}) {
  const titleLabel = role === "subject" ? "Tên môn học" : role === "level" ? "Tên chặng học (Level)" : "Tên chủ đề";
  const titlePlaceholder = role === "subject" ? "Ví dụ: IC3 GS6" : role === "level" ? "Ví dụ: Level 1" : "Ví dụ: Máy tính căn bản";

  return (
    <Box sx={{ display: "grid", gap: 1.5 }}>
      {showSubjectPicker ? (
        <Field label="Môn học">
          <AppSelect style={{ width: "100%" }} value={draftSubjectId} onChange={(event) => onSubjectChange(event.target.value)}>
            <option value="">Chọn môn học</option>
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.label}
              </option>
            ))}
          </AppSelect>
        </Field>
      ) : null}

      {showLevelPicker ? (
        <Field label="Level">
          <AppSelect style={{ width: "100%" }} value={draftLevelId} onChange={(event) => onLevelChange(event.target.value)} disabled={!draftSubjectId}>
            <option value="">Không phân level (trực tiếp dưới môn học)</option>
            {draftLevelOptions.map((level) => (
              <option key={level.optionId ?? level.id} value={level.optionId ?? ""}>
                {level.label}
              </option>
            ))}
          </AppSelect>
        </Field>
      ) : null}

      <TextField fullWidth size="small" label={titleLabel} value={label} onChange={(event) => onLabelChange(event.target.value)} placeholder={titlePlaceholder} autoFocus />

      <Field label="Mô tả">
        <ErgTextField
          compact
          multiline
          minRows={2}
          value={description}
          onChange={(event) => onDescriptionChange(event.target.value)}
          placeholder="Mô tả (tùy chọn)..."
        />
      </Field>
    </Box>
  );
}

export function LessonContainerFields({
  draftSubjectId,
  subjects,
  onSubjectChange,
  draftLevelId,
  draftLevelOptions,
  onLevelChange,
  draftTopicId,
  draftTopicOptions,
  onTopicChange,
}: {
  draftSubjectId: string;
  subjects: StudioSubject[];
  onSubjectChange: (value: string) => void;
  draftLevelId: string;
  draftLevelOptions: StudioNode[];
  onLevelChange: (value: string) => void;
  draftTopicId: string;
  draftTopicOptions: StudioNode[];
  onTopicChange: (value: string) => void;
}) {
  return (
    <Box sx={{ bgcolor: "background.default", border: 1, borderColor: "divider", borderRadius: 2, display: "grid", gap: 1.25, p: 1.25 }}>
      <Box sx={{ display: "grid", gap: 1.25, gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" } }}>
        <Field label="Môn học">
          <AppSelect
            style={{ width: "100%" }}
            value={draftSubjectId}
            onChange={(event) => onSubjectChange(event.target.value)}
          >
            <option value="">Chọn môn học</option>
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.label}
              </option>
            ))}
          </AppSelect>
        </Field>

        <Field label="Level">
          <AppSelect
            style={{ width: "100%" }}
            value={draftLevelId}
            onChange={(event) => onLevelChange(event.target.value)}
            disabled={!draftSubjectId}
          >
            <option value="">Không phân level</option>
            {draftLevelOptions.map((level) => (
              <option key={level.optionId ?? level.id} value={level.optionId ?? level.id}>
                {level.label}
              </option>
            ))}
          </AppSelect>
        </Field>

        <Field label="Chủ đề">
          <AppSelect
            style={{ width: "100%" }}
            value={draftTopicId}
            onChange={(event) => onTopicChange(event.target.value)}
            disabled={!draftSubjectId}
          >
            <option value="">Chủ đề chung</option>
            {draftTopicOptions.map((topic) => (
              <option key={topic.optionId ?? topic.id} value={topic.optionId ?? topic.id}>
                {topic.label}
              </option>
            ))}
          </AppSelect>
        </Field>
      </Box>
    </Box>
  );
}

export function LectureFields({
  label,
  slidesUrl,
  onLabelChange,
  onSlidesUrlChange,
}: {
  label: string;
  slidesUrl: string;
  onLabelChange: (value: string) => void;
  onSlidesUrlChange: (value: string) => void;
}) {
  return (
    <Box sx={{ display: "grid", gap: 1.5, pt: 0.5 }}>
      <Field label="Tên bài học">
        <ErgTextField compact value={label} onChange={(event) => onLabelChange(event.target.value)} placeholder="Ví dụ: Bài 01 - Khởi động và làm quen máy tính" autoFocus />
      </Field>
      <Field label="Link bài giảng (Google Slides)">
        <ErgTextField compact value={slidesUrl} onChange={(event) => onSlidesUrlChange(event.target.value)} placeholder="Dán link edit, publish hoặc embed của Google Slides" />
      </Field>
    </Box>
  );
}

export function ExerciseFields({
  description,
  exerciseQuery,
  exercises,
  selectedExerciseIds,
  selectedNode,
  selectedSubject,
  onDescriptionChange,
  onExerciseQueryChange,
  onToggleExercise,
}: {
  description: string;
  exerciseQuery: string;
  exercises: ExerciseLibraryItem[];
  selectedExerciseIds: string[];
  selectedNode?: StudioNode;
  selectedSubject?: StudioSubject;
  onDescriptionChange: (value: string) => void;
  onExerciseQueryChange: (value: string) => void;
  onToggleExercise: (exerciseId: string) => void;
}) {
  return (
    <Box sx={{ display: "grid", gap: 2 }}>
      <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", md: "minmax(0, 1fr) 180px 220px" } }}>
        <Field label="Tìm trong Quiz bank">
          <ErgSearchField value={exerciseQuery} onChange={(event) => onExerciseQueryChange(event.target.value)} placeholder="Tên quiz, chủ đề, độ khó" autoFocus />
        </Field>
        <ReadOnlyField label="Môn học" value={selectedSubject?.label ?? "Chưa chọn"} />
        <ReadOnlyField label="Chủ đề" value={selectedNode?.label ?? "Chưa chọn"} />
      </Box>

      <Field label="Ghi chú khi gắn bài tập">
        <ErgTextField
          compact
          multiline
          minRows={2}
          value={description}
          onChange={(event) => onDescriptionChange(event.target.value)}
          placeholder="Ví dụ: Giao cuối tiết hoặc dùng để luyện tập về nhà."
        />
      </Field>

      <Box sx={{ border: 1, borderColor: RESOURCE_BORDER, borderRadius: 2, overflow: "hidden" }}>
        <Stack
          direction="row"
          sx={{ alignItems: "center", bgcolor: "background.default", borderBottom: 1, borderColor: RESOURCE_BORDER, justifyContent: "space-between", px: 2, py: 1.5 }}
        >
          <Typography sx={{ fontWeight: "fontWeightBold" }} variant="body2">Bài tập từ Quiz bank</Typography>
          <Typography color="error" sx={{ fontWeight: "fontWeightBold" }} variant="caption">{selectedExerciseIds.length} đã chọn / {exercises.length} hiển thị</Typography>
        </Stack>
        <Box sx={{ display: "grid", gap: 1, maxHeight: 320, overflowY: "auto", p: 1.5, scrollbarGutter: "stable" }}>
          {exercises.length ? (
            exercises.map((item) => (
              <ExerciseOptionCard
                key={item.id}
                item={item}
                selected={selectedExerciseIds.includes(item.id)}
                onToggle={() => onToggleExercise(item.id)}
              />
            ))
          ) : (
            <Typography
              color="text.secondary"
              sx={{ bgcolor: "background.default", border: 1, borderColor: RESOURCE_BORDER, borderRadius: 2, borderStyle: "dashed", px: 2, py: 4, textAlign: "center" }}
              variant="body2"
            >
              Không có bài tập từ Quiz bank khớp với bộ lọc hiện tại.
            </Typography>
          )}
        </Box>
      </Box>
    </Box>
  );
}

export function ResourceFields({
  description,
  label,
  resourceFileType,
  resourceTotalSlides,
  resourceUrl,
  selectedPathLabel,
  onDescriptionChange,
  onLabelChange,
  onResourceFileTypeChange,
  onResourceTotalSlidesChange,
  onResourceUrlChange,
}: {
  description: string;
  label: string;
  resourceFileType: string;
  resourceTotalSlides: string;
  resourceUrl: string;
  selectedPathLabel: string;
  onDescriptionChange: (value: string) => void;
  onLabelChange: (value: string) => void;
  onResourceFileTypeChange: (value: string) => void;
  onResourceTotalSlidesChange: (value: string) => void;
  onResourceUrlChange: (value: string) => void;
}) {
  return (
    <Box sx={{ display: "grid", gap: 2 }}>
      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", md: "minmax(0, 1fr) 180px" } }}>
        <Field label="Tên hiển thị">
          <ErgTextField compact value={label} onChange={(event) => onLabelChange(event.target.value)} placeholder="Ví dụ: Tài liệu thực hành 01" autoFocus />
        </Field>
        <Field label="Loại tài liệu">
          <AppSelect style={{ width: "100%" }} value={resourceFileType} onChange={(event) => onResourceFileTypeChange(event.target.value)}>
            <option value="PDF">PDF</option>
            <option value="PPTX">Google Slides / PPTX</option>
            <option value="VIDEO">Video</option>
            <option value="AUDIO">Audio</option>
            <option value="IMAGE">Ảnh</option>
            <option value="ZIP">ZIP</option>
            <option value="HTML5">HTML5</option>
          </AppSelect>
        </Field>
      </Box>
      <Field label="Link Google Drive / Google Slides">
        <ErgTextField compact value={resourceUrl} onChange={(event) => onResourceUrlChange(event.target.value)} placeholder="Dán link share, preview hoặc embed từ Google Drive" />
        <Typography color="text.secondary" component="p" variant="caption">Link sẽ được gắn vào: {selectedPathLabel || "vị trí đang chọn"}.</Typography>
      </Field>
      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", md: "minmax(0, 1fr) 160px" } }}>
        <Field label="Mô tả ngắn">
          <ErgTextField compact multiline minRows={3} value={description} onChange={(event) => onDescriptionChange(event.target.value)} placeholder="Ghi chú cho giáo viên." />
        </Field>
        {resourceFileType === "PPTX" ? (
          <Field label="Tổng số slide">
            <ErgTextField compact value={resourceTotalSlides} onChange={(event) => onResourceTotalSlidesChange(event.target.value.replace(/[^\d]/g, ""))} inputMode="numeric" placeholder="20" />
          </Field>
        ) : null}
      </Box>
    </Box>
  );
}

export function QuickIconPicker({
  iconColor,
  iconId,
  role,
  onIconChange,
  onIconColorChange,
}: {
  iconColor: string;
  iconId: string;
  role: TaxonomyRole;
  onIconChange: (value: string) => void;
  onIconColorChange: (value: string) => void;
}) {
  const resolvedIconId = getTaxonomyIconId(iconId, role);
  const resolvedColor = getTaxonomyIconColor(iconColor, role);
  const quickColors = taxonomyIconColorOptions.filter((option) => ["#0F6CBD", "#2563EB", "#F35C6B", "#D73D50", "#475569"].includes(option.value));

  return (
    <Field label="Icon hiển thị">
      <Box sx={{ bgcolor: "background.default", border: 1, borderColor: RESOURCE_BORDER, borderRadius: 2, p: 1.5 }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
          <Box
            component="span"
            sx={{ bgcolor: "background.paper", border: 1, borderColor: RESOURCE_BORDER, borderRadius: 2, display: "grid", flexShrink: 0, height: 44, placeItems: "center", width: 44 }}
          >
            <TaxonomyIcon iconId={resolvedIconId} iconColor={resolvedColor} role={role} size="md" />
          </Box>
          <Box sx={{ display: "grid", flex: 1, gap: 1, gridTemplateColumns: "repeat(4, 1fr)" }}>
            {quickIconIdsByRole[role].map((optionId) => {
              const isSelected = resolvedIconId === getTaxonomyIconId(optionId, role);
              return (
                <ButtonBase
                  key={optionId}
                  type="button"
                  sx={{
                    bgcolor: "background.paper",
                    border: 1,
                    borderColor: isSelected ? RESOURCE_BLUE_BORDER : RESOURCE_BORDER,
                    borderRadius: 2,
                    boxShadow: isSelected ? (theme) => `0 0 0 2px ${alpha(theme.palette.primary.main, 0.25)}` : 0,
                    display: "grid",
                    height: 36,
                    placeItems: "center",
                    transition: "background-color 0.15s",
                    "&:hover": isSelected ? undefined : { bgcolor: "action.hover" },
                  }}
                  onClick={() => onIconChange(optionId)}
                  aria-label={`Chọn icon ${optionId}`}
                >
                  <TaxonomyIcon iconId={optionId} iconColor={resolvedColor} role={role} size="md" />
                </ButtonBase>
              );
            })}
          </Box>
        </Stack>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mt: 1.5 }}>
          {quickColors.map((option) => (
            <ButtonBase
              key={option.value}
              type="button"
              sx={{
                bgcolor: option.value,
                border: 1,
                borderColor: "background.paper",
                borderRadius: "50%",
                boxShadow: resolvedColor === option.value ? `0 0 0 2px white, 0 0 0 4px ${RESOURCE_BLUE}` : 1,
                height: 28,
                transition: "box-shadow 0.15s",
                width: 28,
              }}
              title={option.label}
              aria-label={`Chọn màu icon ${option.label}`}
              onClick={() => onIconColorChange(option.value)}
            />
          ))}
        </Box>
      </Box>
    </Field>
  );
}
