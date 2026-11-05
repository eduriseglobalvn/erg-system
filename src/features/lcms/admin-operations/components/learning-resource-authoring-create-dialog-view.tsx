import X from "@mui/icons-material/Close";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { alpha } from "@mui/material/styles";
import { ErgButton, ErgIconButton } from "@/components/erg-mui/erg-actions";
import { defaultStatusForOption } from "@/features/lcms/admin-operations/components/learning-resource-authoring-utils";
import { RESOURCE_BORDER, RESOURCE_RED_BORDER, RESOURCE_RED_SOFT } from "./learning-resource-authoring-create-dialog-config";
import { ExerciseFields, LectureFields, ResourceFields, TaxonomyFields } from "./learning-resource-authoring-create-dialog-fields";
import {
  ContentTypePicker,
  getContextBreadcrumbText,
  ModeIcon,
  StatusField,
} from "./learning-resource-authoring-create-dialog-presentation";
import type { useTaxonomyCreateDialogController } from "./learning-resource-authoring-create-dialog-controller";

export function TaxonomyCreateDialogView({ controller }: { controller: ReturnType<typeof useTaxonomyCreateDialogController> }) {
  const {
    availableOptions,
    canSubmit,
    contextLabel,
    description,
    draftLevelId,
    draftLevelOptions,
    draftSubject,
    draftSubjectId,
    draftTopicId,
    draftTopicOptions,
    effectiveOption,
    error,
    exerciseQuery,
    filteredExercises,
    handleLectureTitleChange,
    handleSubjectChange,
    handleSubmit,
    isTaxonomyMode,
    itemType,
    label,
    onClose,
    open,
    resourceFileType,
    resourceTotalSlides,
    resourceUrl,
    saving,
    selectedExerciseIds,
    selectedNode,
    selectedSubject,
    setDescription,
    setDraftLevelId,
    setExerciseQuery,
    setLabel,
    setResourceFileType,
    setResourceTotalSlides,
    setResourceUrl,
    setSelectedExerciseIds,
    setSelectedOption,
    setSlidesUrl,
    setStatus,
    setStep,
    slidesUrl,
    status,
    step,
    subjects,
    submitHint,
    submitLabel,
    taxonomyMode,
    taxonomyRole,
    title,
  } = controller;

  if (!open) return null;

  const breadcrumbText = getContextBreadcrumbText({
    contextLabel,
    draftLevelId,
    draftLevelOptions,
    draftSubject,
    draftTopicId,
    draftTopicOptions,
    itemType,
    mode: taxonomyMode,
    selectedNode,
  });

  return (
    <Box sx={{ alignItems: "center", display: "flex", inset: 0, justifyContent: "center", overflowY: "auto", position: "fixed", px: 2, py: 5, zIndex: 100 }}>
      <ButtonBase
        type="button"
        aria-label="Đóng popup tạo mới"
        sx={{ bgcolor: (theme) => alpha(theme.palette.common.black, 0.5), cursor: "default", inset: 0, position: "fixed" }}
        onClick={() => {
          if (!saving) onClose();
        }}
      />
      <Box
        component="form"
        role="dialog"
        aria-modal="true"
        aria-labelledby="resource-create-title"
        sx={{
          bgcolor: "background.paper",
          border: 1,
          borderColor: RESOURCE_BORDER,
          borderRadius: 2,
          boxShadow: 24,
          display: "flex",
          flexDirection: "column",
          maxHeight: "min(840px, calc(100dvh - 80px))",
          maxWidth: effectiveOption === "exercise" ? 900 : 680,
          my: "auto",
          overflow: "hidden",
          position: "relative",
          width: "100%",
        }}
        onSubmit={handleSubmit}
      >
        <Stack
          component="header"
          direction="row"
          spacing={2}
          sx={{ alignItems: "center", borderBottom: 1, borderColor: RESOURCE_BORDER, flexShrink: 0, justifyContent: "space-between", px: 2.5, py: 1.5 }}
        >
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", minWidth: 0 }}>
            <ModeIcon taxonomyMode={taxonomyMode} option={effectiveOption} />
            <Box sx={{ minWidth: 0 }}>
              <Typography component="h2" id="resource-create-title" noWrap sx={{ fontWeight: "fontWeightBold" }} variant="subtitle1">
                {title}
              </Typography>
              {breadcrumbText ? (
                <Typography color="text.secondary" component="div" noWrap sx={{ fontWeight: "fontWeightMedium", mt: 0.25 }} variant="caption">
                  Vị trí: <Box component="span" sx={{ color: "primary.main" }}>{breadcrumbText}</Box>
                </Typography>
              ) : null}
            </Box>
          </Stack>
          <ErgIconButton label="Đóng" size="small" disabled={saving} onClick={onClose} sx={{ color: "text.secondary" }}>
            <X fontSize="small" />
          </ErgIconButton>
        </Stack>

        <Stack spacing={1.5} sx={{ flex: 1, minHeight: 0, overflowY: "auto", px: 2.5, py: 1.75, scrollbarGutter: "stable" }}>
          {step === "pick" ? (
            <ContentTypePicker
              options={availableOptions}
              onPick={(option) => {
                setSelectedOption(option);
                setStatus(defaultStatusForOption(option, false));
                setStep("details");
              }}
            />
          ) : (
            <Stack spacing={1.5}>
              {isTaxonomyMode ? (
                <TaxonomyFields
                  description={description}
                  draftLevelId={draftLevelId}
                  draftLevelOptions={draftLevelOptions}
                  draftSubjectId={draftSubjectId}
                  label={label}
                  role={taxonomyRole}
                  showLevelPicker={taxonomyMode === "topic"}
                  showSubjectPicker={taxonomyMode === "level" || taxonomyMode === "topic"}
                  subjects={subjects}
                  onDescriptionChange={setDescription}
                  onLabelChange={setLabel}
                  onLevelChange={setDraftLevelId}
                  onSubjectChange={handleSubjectChange}
                />
              ) : null}

              {!isTaxonomyMode && effectiveOption === "lecture" ? (
                <LectureFields
                  label={label}
                  slidesUrl={slidesUrl}
                  onLabelChange={handleLectureTitleChange}
                  onSlidesUrlChange={setSlidesUrl}
                />
              ) : null}

              {!isTaxonomyMode && effectiveOption === "exercise" ? (
                <ExerciseFields
                  description={description}
                  exerciseQuery={exerciseQuery}
                  exercises={filteredExercises}
                  selectedExerciseIds={selectedExerciseIds}
                  selectedNode={selectedNode}
                  selectedSubject={selectedSubject}
                  onDescriptionChange={setDescription}
                  onExerciseQueryChange={setExerciseQuery}
                  onToggleExercise={(exerciseId) =>
                    setSelectedExerciseIds((current) =>
                      current.includes(exerciseId) ? current.filter((item) => item !== exerciseId) : [...current, exerciseId],
                    )
                  }
                />
              ) : null}

              {!isTaxonomyMode && effectiveOption === "resource" ? (
                <ResourceFields
                  description={description}
                  label={label}
                  resourceFileType={resourceFileType}
                  resourceTotalSlides={resourceTotalSlides}
                  resourceUrl={resourceUrl}
                  selectedPathLabel={contextLabel}
                  onDescriptionChange={setDescription}
                  onLabelChange={setLabel}
                  onResourceFileTypeChange={setResourceFileType}
                  onResourceTotalSlidesChange={setResourceTotalSlides}
                  onResourceUrlChange={setResourceUrl}
                />
              ) : null}

              <StatusField taxonomy={isTaxonomyMode} value={status} onChange={setStatus} />
            </Stack>
          )}

          {error ? (
            <Typography
              sx={{ bgcolor: RESOURCE_RED_SOFT, border: 1, borderColor: RESOURCE_RED_BORDER, borderRadius: 2, color: "error.main", fontWeight: "fontWeightMedium", mt: 2, px: 2, py: 1.5 }}
              variant="body2"
            >
              {error}
            </Typography>
          ) : null}
        </Stack>

        <Stack
          component="footer"
          direction={{ xs: "column", sm: "row" }}
          spacing={1.5}
          sx={{ alignItems: { xs: "stretch", sm: "center" }, bgcolor: "background.default", borderTop: 1, borderColor: RESOURCE_BORDER, flexShrink: 0, justifyContent: { sm: "space-between" }, px: { xs: 2.5, sm: 3 }, py: 1.75 }}
        >
          <Typography color="text.secondary" sx={{ flex: 1, fontWeight: "fontWeightMedium", minWidth: 0 }} variant="caption">
            {submitHint}
          </Typography>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexShrink: 0, justifyContent: "flex-end" }}>
            <ErgButton type="button" variant="outlined" size="medium" disabled={saving} onClick={onClose}>
              Hủy
            </ErgButton>
            <ErgButton type="submit" variant="contained" size="medium" loading={saving} disabled={!canSubmit} sx={{ minWidth: 132 }}>
              {submitLabel}
            </ErgButton>
          </Stack>
        </Stack>
      </Box>
    </Box>
  );
}
