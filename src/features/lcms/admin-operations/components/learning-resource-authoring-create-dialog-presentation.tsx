import type { ReactNode } from "react";
import ChevronLeft from "@mui/icons-material/ChevronLeft";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Checkbox from "@mui/material/Checkbox";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { AppSelect } from "@/components/erg-mui/app-select";
import { ErgTextField } from "@/components/erg-mui";
import type { StudioNode, StudioSubject } from "@/features/lcms/admin-operations/types/learning-resource-authoring";
import type { TaxonomyRole } from "@/features/lcms/admin-operations/components/learning-resource-authoring-icons";
import type { ContentDialogOptionId, ExerciseLibraryItem } from "@/features/lcms/admin-operations/utils/learning-resource-content-dialog";
import { RESOURCE_BLUE, RESOURCE_BLUE_BORDER, RESOURCE_BLUE_SOFT, RESOURCE_BORDER, RESOURCE_RED, RESOURCE_RED_BORDER, RESOURCE_RED_SOFT, type ResolvedTaxonomyMode } from "./learning-resource-authoring-create-dialog-config";
import { getOptionMeta, getTaxonomyMeta } from "./learning-resource-authoring-create-dialog-model";

export type AuthoringItemType = "level" | "topic" | "lesson";

function SegmentedStrip<T extends string>({
  disabled,
  items,
  selected,
  onSelect,
}: {
  disabled?: boolean;
  items: Array<{ id: T; title: string }>;
  selected: T;
  onSelect: (id: T) => void;
}) {
  return (
    <Box sx={{ bgcolor: "action.hover", border: 1, borderColor: "divider", borderRadius: 2, display: "flex", p: 0.5 }}>
      {items.map((item) => {
        const active = selected === item.id;
        return (
          <ButtonBase
            key={item.id}
            disabled={disabled}
            onClick={() => onSelect(item.id)}
            sx={{
              bgcolor: active ? "background.paper" : "transparent",
              borderRadius: 1.5,
              boxShadow: active ? 1 : 0,
              color: active ? "primary.main" : "text.secondary",
              flex: 1,
              fontWeight: "fontWeightBold",
              justifyContent: "center",
              opacity: disabled ? 0.6 : 1,
              py: 0.75,
              transition: "color 0.15s, background-color 0.15s",
              typography: "caption",
              "&:hover": active ? undefined : { color: "text.primary" },
            }}
            type="button"
          >
            {item.title}
          </ButtonBase>
        );
      })}
    </Box>
  );
}

export function TypeSelectorStrip({
  selectedType,
  onSelectType,
  disabled,
}: {
  selectedType: AuthoringItemType;
  onSelectType: (type: AuthoringItemType) => void;
  disabled?: boolean;
}) {
  const items: Array<{ id: AuthoringItemType; title: string }> = [
    { id: "level", title: "Chặng học (Level)" },
    { id: "topic", title: "Chủ đề" },
    { id: "lesson", title: "Bài học" },
  ];

  return <SegmentedStrip disabled={disabled} items={items} selected={selectedType} onSelect={onSelectType} />;
}

export function LessonSubtypePicker({
  selected,
  onSelect,
}: {
  selected: ContentDialogOptionId;
  onSelect: (option: ContentDialogOptionId) => void;
}) {
  const options: Array<{ id: ContentDialogOptionId; title: string }> = [
    { id: "lecture", title: "Bài giảng" },
    { id: "exercise", title: "Bài tập" },
    { id: "resource", title: "Tài liệu" },
  ];

  return <SegmentedStrip items={options} selected={selected} onSelect={onSelect} />;
}

export function getContextBreadcrumbText({
  contextLabel,
  draftLevelId,
  draftLevelOptions,
  draftSubject,
  draftTopicId,
  draftTopicOptions,
  itemType,
  mode,
  selectedNode,
}: {
  contextLabel?: string;
  draftLevelId?: string;
  draftLevelOptions?: StudioNode[];
  draftSubject?: StudioSubject;
  draftTopicId?: string;
  draftTopicOptions?: StudioNode[];
  itemType?: AuthoringItemType;
  mode?: ResolvedTaxonomyMode;
  selectedNode?: StudioNode;
}) {
  if (mode === "subject") return "";

  const level = draftLevelOptions?.find(
    (item) => item.optionId === draftLevelId || item.id === draftLevelId || (selectedNode?.location.categoryId && (item.optionId === selectedNode.location.categoryId || item.id === selectedNode.location.categoryId)),
  );
  const topic = draftTopicOptions?.find(
    (item) => item.optionId === draftTopicId || item.id === draftTopicId,
  );
  const subjectName = draftSubject?.label ?? "Môn học";

  const parts: string[] = [subjectName];
  if (itemType === "level" || mode === "level") {
    // Level is direct child of subject
  } else if (itemType === "topic" || mode === "topic") {
    if (level) parts.push(level.label);
  } else {
    // lesson
    if (level) parts.push(level.label);
    if (topic) {
      parts.push(topic.label);
    } else if (selectedNode?.label && selectedNode?.sourceKind !== "category") {
      parts.push(selectedNode.label);
    } else if (contextLabel) {
      parts.push(contextLabel);
    }
  }

  return parts.join(" › ");
}

export function ContextBox(props: {
  contextLabel?: string;
  draftLevelId?: string;
  draftLevelOptions?: StudioNode[];
  draftSubject?: StudioSubject;
  draftTopicId?: string;
  draftTopicOptions?: StudioNode[];
  itemType?: AuthoringItemType;
  mode?: ResolvedTaxonomyMode;
  option?: ContentDialogOptionId | null;
  selectedNode?: StudioNode;
}) {
  const text = getContextBreadcrumbText(props);
  if (!text) return null;

  return (
    <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", color: "text.secondary" }}>
      <Typography component="span" sx={{ fontWeight: "fontWeightMedium" }} variant="caption">Vị trí:</Typography>
      <Typography color="primary" component="span" sx={{ fontWeight: "fontWeightBold" }} variant="caption">{text}</Typography>
    </Stack>
  );
}

export function HierarchyStrip({ active: _active }: { active: ContentDialogOptionId | TaxonomyRole }) {
  return null;
}

export function ContentTypePicker({ options, onPick }: { options: ContentDialogOptionId[]; onPick: (option: ContentDialogOptionId) => void }) {
  return (
    <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" }, mt: 2.5 }}>
      {options.map((option) => {
        const meta = getOptionMeta(option);
        return (
          <ButtonBase
            key={option}
            type="button"
            sx={{
              alignItems: "stretch",
              bgcolor: "background.paper",
              border: 1,
              borderColor: RESOURCE_BORDER,
              borderRadius: 2,
              display: "block",
              p: 2,
              textAlign: "left",
              transition: "border-color 0.15s, background-color 0.15s",
              "&:hover": { bgcolor: "action.hover", borderColor: RESOURCE_BLUE_BORDER },
            }}
            onClick={() => onPick(option)}
          >
            <Box component="span" sx={{ bgcolor: meta.tone === "red" ? RESOURCE_RED_SOFT : RESOURCE_BLUE_SOFT, borderRadius: 2, color: meta.tone === "red" ? RESOURCE_RED : RESOURCE_BLUE, display: "grid", height: 40, placeItems: "center", width: 40 }}>
              {meta.icon}
            </Box>
            <Typography component="span" sx={{ display: "block", fontWeight: "fontWeightBold", mt: 1.5 }} variant="body2">{meta.title}</Typography>
            <Typography color="text.secondary" component="span" sx={{ display: "block", mt: 0.5 }} variant="caption">{meta.description}</Typography>
          </ButtonBase>
        );
      })}
    </Box>
  );
}

export function SelectedOptionHeader({ canGoBack, option, onBack }: { canGoBack: boolean; option: ContentDialogOptionId; onBack: () => void }) {
  const meta = getOptionMeta(option);
  return (
    <Stack
      direction="row"
      spacing={1.5}
      sx={{ alignItems: "center", bgcolor: "background.default", border: 1, borderColor: RESOURCE_BORDER, borderRadius: 2, justifyContent: "space-between", px: 2, py: 1.5 }}
    >
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", minWidth: 0 }}>
        <Box
          component="span"
          sx={{ bgcolor: "background.paper", borderRadius: 2, color: option === "lecture" ? "#E8710A" : meta.tone === "red" ? RESOURCE_RED : RESOURCE_BLUE, display: "grid", flexShrink: 0, height: 36, placeItems: "center", width: 36 }}
        >
          {meta.icon}
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography noWrap sx={{ fontWeight: "fontWeightBold" }} variant="body2">{meta.title}</Typography>
          {option !== "lecture" ? <Typography color="text.secondary" noWrap variant="caption">{meta.description}</Typography> : null}
        </Box>
      </Stack>
      {canGoBack ? (
        <ErgButton type="button" variant="outlined" size="small" startIcon={<ChevronLeft fontSize="small" />} onClick={onBack}>
          Chọn lại
        </ErgButton>
      ) : null}
    </Stack>
  );
}

export function ExerciseOptionCard({ item, selected, onToggle }: { item: ExerciseLibraryItem; selected: boolean; onToggle: () => void }) {
  return (
    <ButtonBase
      type="button"
      sx={{
        alignItems: "stretch",
        bgcolor: selected ? RESOURCE_RED_SOFT : "background.paper",
        border: 1,
        borderColor: selected ? RESOURCE_RED_BORDER : RESOURCE_BORDER,
        borderRadius: 2,
        display: "block",
        p: 1.5,
        textAlign: "left",
        transition: "background-color 0.15s",
        "&:hover": selected ? undefined : { bgcolor: "action.hover" },
      }}
      onClick={onToggle}
    >
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "flex-start", justifyContent: "space-between" }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography noWrap sx={{ fontWeight: "fontWeightBold" }} variant="body2">{item.title}</Typography>
          <Typography color="text.secondary" component="div" noWrap sx={{ mt: 0.5 }} variant="caption">{[item.topicLabel, item.sectionLabel].filter(Boolean).join(" / ") || item.subjectLabel}</Typography>
        </Box>
        <Checkbox checked={selected} color="error" size="small" slotProps={{ input: { readOnly: true, tabIndex: -1 } }} sx={{ flexShrink: 0, p: 0 }} />
      </Stack>
      <Stack direction="row" spacing={1} sx={{ alignItems: "center", color: "text.secondary", flexWrap: "wrap", mt: 1.5, rowGap: 1 }}>
        <Box component="span" sx={{ bgcolor: "action.hover", borderRadius: 1, fontWeight: "fontWeightMedium", px: 1, py: 0.5, typography: "caption" }}>{item.quizKind === "test" ? "Test" : "Train"}</Box>
        <Typography component="span" sx={{ fontWeight: "fontWeightMedium" }} variant="caption">{item.questionCount} câu</Typography>
        <Typography component="span" sx={{ fontWeight: "fontWeightMedium" }} variant="caption">{item.durationMinutes} phút</Typography>
        {item.scopeLabel ? <Typography component="span" sx={{ fontWeight: "fontWeightMedium" }} variant="caption">{item.scopeLabel}</Typography> : null}
      </Stack>
    </ButtonBase>
  );
}

export function StatusField({ taxonomy, value, onChange }: { taxonomy?: boolean; value: string; onChange: (value: string) => void }) {
  return (
    <Field label="Trạng thái">
      <AppSelect style={{ width: "100%" }} value={value} onChange={(event) => onChange(event.target.value)}>
        <option value={taxonomy ? "active" : "published"}>Đã xuất bản</option>
        <option value="draft">Bản nháp</option>
        <option value="hidden">Đã ẩn</option>
      </AppSelect>
    </Field>
  );
}

export function ReadOnlyField({ label, value }: { label: string; value: string }) {
  return (
    <Field label={label}>
      <ErgTextField compact value={value} slotProps={{ input: { readOnly: true } }} sx={{ "& .MuiOutlinedInput-root": { bgcolor: "grey.50", color: "text.secondary" } }} />
    </Field>
  );
}

export function Field({ children, label }: { children: ReactNode; label: string }) {
  return (
    <Box component="label" sx={{ display: "grid", gap: 1 }}>
      <Typography color="text.secondary" component="span" sx={{ fontWeight: "fontWeightBold" }} variant="caption">{label}</Typography>
      {children}
    </Box>
  );
}

export function ModeIcon({ option, taxonomyMode }: { option: ContentDialogOptionId | null; taxonomyMode: ResolvedTaxonomyMode }) {
  const meta = taxonomyMode ? getTaxonomyMeta(taxonomyMode) : option ? getOptionMeta(option) : getTaxonomyMeta("subject");
  const isLecture = option === "lecture";
  return (
    <Box
      component="span"
      sx={{
        bgcolor: isLecture ? "#FFF4E5" : meta.tone === "red" ? RESOURCE_RED_SOFT : RESOURCE_BLUE_SOFT,
        border: 1,
        borderColor: isLecture ? "#FFD29B" : meta.tone === "red" ? RESOURCE_RED_BORDER : RESOURCE_BLUE_BORDER,
        borderRadius: 2,
        color: isLecture ? "#E8710A" : meta.tone === "red" ? RESOURCE_RED : RESOURCE_BLUE,
        display: "grid",
        flexShrink: 0,
        height: 44,
        placeItems: "center",
        width: 44,
      }}
    >
      {meta.icon}
    </Box>
  );
}
