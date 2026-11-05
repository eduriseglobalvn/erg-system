import { useEffect, useState, type FormEvent, type ReactNode } from "react";

import { TsForm } from "@/components/erg-mui/tanstack-form";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { alpha } from "@mui/material/styles";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import {
  updateLearningResourceAsset,
  updateLearningResourceResource,
  updateLearningResourceTaxonomy,
} from "@/features/lms/learning-resources/api/learning-resource-authoring-api";
import {
  ContentLinkField,
  ContentTextFields,
  Field,
  StatusSelectField,
} from "@/features/lcms/admin-operations/components/learning-resource-authoring-fields";
import { usePacedStateBatch } from "@/hooks/use-paced-state-batch";
import type {
  AttachedResourceItem,
  LocalContentEditTarget,
  LocalContentItem,
  TaxonomyEditTarget,
} from "@/features/lcms/admin-operations/types/learning-resource-authoring";
import { apiKindForEditTarget } from "@/features/lcms/admin-operations/utils/learning-resource-authoring-taxonomy";
import { normalizeGoogleViewerUrl } from "@/features/lcms/admin-operations/utils/learning-resource-content-dialog";

import {
  RESOURCE_DIALOG_ACTIONS_SX,
  RESOURCE_DIALOG_CONTENT_SX,
  RESOURCE_DIALOG_PAPER_SX,
  RESOURCE_DIALOG_TITLE_SX,
} from "@/features/lcms/admin-operations/components/learning-resource-authoring-dialog-styles";

function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <Typography
      sx={{ bgcolor: (theme) => alpha(theme.palette.error.main, 0.06), border: 1, borderColor: "error.main", borderRadius: 2, color: "error.main", fontWeight: "fontWeightMedium", px: 2, py: 1.5 }}
      variant="body2"
    >
      {children}
    </Typography>
  );
}

export function TaxonomyEditDialog({
  target,
  onClose,
  onSaved,
}: {
  target: TaxonomyEditTarget | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [label, setLabel] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("active");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [presentationUrl, setPresentationUrl] = useState("");
  const [pdfUrl, setPdfUrl] = useState("");
  const [externalUrl, setExternalUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const showPresentationField = Boolean(target && target.kind === "section");
  const paceStateUpdate = usePacedStateBatch();

  useEffect(() => {
    if (!target) return;
    paceStateUpdate(() => {
      setLabel(target.label);
      setDescription(target.description || "");
      setStatus(target.status || "active");
      setCoverImageUrl(target.metadata?.coverImageUrl || "");
      setPresentationUrl(target.metadata?.presentationUrl || "");
      setPdfUrl(target.metadata?.pdfUrl || "");
      setExternalUrl(target.metadata?.externalUrl || "");
      setError("");
      setSaving(false);
    });
  }, [paceStateUpdate, target]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!target) return;
    const trimmedLabel = label.trim();
    if (!trimmedLabel) {
      setError("Vui lòng nhập tên.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await updateLearningResourceTaxonomy(apiKindForEditTarget(target.kind), target.id, {
        label: trimmedLabel,
        description: description.trim(),
        status,
        metadata: {
          ...(target.metadata ?? {}),
          coverImageUrl,
          ...(showPresentationField ? { presentationUrl } : { presentationUrl: "" }),
          pdfUrl,
          externalUrl,
        },
      });
      await onSaved();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Không thể cập nhật. Vui lòng thử lại.");
    } finally {
      setSaving(false);
    }
  }

  async function handleRestore() {
    if (!target) return;
    setSaving(true);
    setError("");
    try {
      await updateLearningResourceTaxonomy(apiKindForEditTarget(target.kind), target.id, {
        label: label.trim(),
        description: description.trim(),
        status: "active",
      });
      await onSaved();
    } catch (restoreError) {
      setError(restoreError instanceof Error ? restoreError.message : "Không thể khôi phục mục này.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={Boolean(target)} onClose={onClose} fullWidth slotProps={{ paper: { sx: { ...RESOURCE_DIALOG_PAPER_SX, maxWidth: 576 } } }}>
      <DialogTitle sx={RESOURCE_DIALOG_TITLE_SX}>Sửa {target?.kind === "subject" ? "môn học" : "nội dung học liệu"}</DialogTitle>
      <TsForm onSubmit={handleSubmit}>
        <DialogContent sx={[RESOURCE_DIALOG_CONTENT_SX, { display: "flex", flexDirection: "column", gap: 2 }]}>
          <Typography color="text.secondary" component="p" variant="body2">Cập nhật tên, mô tả và trạng thái để LMS hiển thị rõ ràng hơn.</Typography>
          <ContentTextFields
            titleLabel="Tên hiển thị"
            titleValue={label}
            onTitleChange={setLabel}
            descriptionLabel="Mô tả cho giáo viên/học sinh"
            descriptionValue={description}
            onDescriptionChange={setDescription}
            autoFocus
          />
          <StatusSelectField value={status} onChange={setStatus} taxonomy />
          {false && <Box sx={{ bgcolor: "background.default", border: 1, borderColor: "divider", borderRadius: 2, p: 2 }}>
            <Typography sx={{ fontWeight: "fontWeightMedium" }} variant="body1">Thông tin hiển thị trên LMS</Typography>
            <Typography color="text.secondary" component="p" sx={{ mt: 0.5 }} variant="body2">
              Cấu trúc lưu phần mô tả và ảnh đại diện. Tài liệu thật sẽ được gắn bằng link Google Drive/Google Slides ở phần Nội dung hoặc màn Gắn link.
            </Typography>
            <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", md: "repeat(2, 1fr)" }, mt: 2 }}>
              <Field label="Ảnh bìa / thumbnail URL">
                <TextField size="small" fullWidth value={coverImageUrl} onChange={(event) => setCoverImageUrl(event.target.value)} placeholder="https://.../cover.webp" />
              </Field>
              {showPresentationField ? (
                <Field label="Link bài giảng PPT/Slides">
                  <TextField size="small" fullWidth value={presentationUrl} onChange={(event) => setPresentationUrl(event.target.value)} placeholder="https://docs.google.com/presentation/..." />
                </Field>
              ) : null}
              <Field label="Link PDF">
                <TextField size="small" fullWidth value={pdfUrl} onChange={(event) => setPdfUrl(event.target.value)} placeholder="https://.../file.pdf" />
              </Field>
              <Field label="Link ngoài">
                <TextField size="small" fullWidth value={externalUrl} onChange={(event) => setExternalUrl(event.target.value)} placeholder="https://..." />
              </Field>
            </Box>
          </Box>}
          {error ? <ErrorNote>{error}</ErrorNote> : null}
        </DialogContent>
        <DialogActions sx={RESOURCE_DIALOG_ACTIONS_SX}>
          <Button type="button" variant="outlined" onClick={onClose} disabled={saving}>Hủy</Button>
          {target?.status?.toLowerCase() === "archived" ? (
            <ErgButton type="button" variant="outlined" onClick={handleRestore} loading={saving}>
              Khôi phục
            </ErgButton>
          ) : null}
          <ErgButton
            type="submit"
            variant="contained"
            loading={saving}
            disabled={!label.trim()}
            sx={{ minWidth: 132 }}
          >
            Lưu thay đổi
          </ErgButton>
        </DialogActions>
      </TsForm>
    </Dialog>
  );
}

export function ResourceEditDialog({
  target,
  onClose,
  onSaved,
}: {
  target: AttachedResourceItem | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [status, setStatus] = useState("published");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const paceStateUpdate = usePacedStateBatch();

  useEffect(() => {
    if (!target) return;
    paceStateUpdate(() => {
      setTitle(target.title);
      setDescription(target.detail?.description || "");
      setLinkUrl(target.linkUrl || "");
      setStatus(target.asset?.status || target.status || "published");
      setSaving(false);
      setError("");
    });
  }, [paceStateUpdate, target]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!target) return;
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("Vui lòng nhập tên hiển thị.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const normalizedUrl = linkUrl.trim() ? normalizeGoogleViewerUrl(linkUrl) || linkUrl.trim() : undefined;
      await updateLearningResourceResource(target.id, {
        title: trimmedTitle,
        description: description.trim(),
        status,
        visibility: status === "hidden" ? "private" : "public",
      });
      if (target.asset?.id) {
        await updateLearningResourceAsset(target.asset.id, {
          title: trimmedTitle,
          storageUrl: normalizedUrl,
          upstreamUrl: normalizedUrl,
          status,
        });
      }
      await onSaved();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Không thể cập nhật tài liệu.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={Boolean(target)} onClose={onClose} fullWidth slotProps={{ paper: { sx: { ...RESOURCE_DIALOG_PAPER_SX, maxWidth: 576 } } }}>
      <DialogTitle sx={RESOURCE_DIALOG_TITLE_SX}>Sửa tài liệu</DialogTitle>
      <TsForm onSubmit={handleSubmit}>
        <DialogContent sx={[RESOURCE_DIALOG_CONTENT_SX, { display: "flex", flexDirection: "column", gap: 2 }]}>
          <Typography color="text.secondary" component="p" variant="body2">Cập nhật tên, link và trạng thái hiển thị của tài liệu.</Typography>
          <ContentTextFields
            titleLabel="Tên hiển thị"
            titleValue={title}
            onTitleChange={setTitle}
            descriptionLabel="Mô tả"
            descriptionValue={description}
            onDescriptionChange={setDescription}
            autoFocus
          />
          <ContentLinkField
            label="Link tài liệu"
            value={linkUrl}
            onChange={setLinkUrl}
            placeholder="https://docs.google.com/... hoặc link PDF"
          />
          <StatusSelectField value={status} onChange={setStatus} />
          {error ? <ErrorNote>{error}</ErrorNote> : null}
        </DialogContent>
        <DialogActions sx={RESOURCE_DIALOG_ACTIONS_SX}>
          <Button type="button" variant="outlined" onClick={onClose} disabled={saving}>Hủy</Button>
          <ErgButton type="submit" variant="contained" loading={saving} disabled={!title.trim()}>Lưu thay đổi</ErgButton>
        </DialogActions>
      </TsForm>
    </Dialog>
  );
}

export function LocalContentEditDialog({
  target,
  onClose,
  onSaved,
}: {
  target: LocalContentEditTarget;
  onClose: () => void;
  onSaved: (patch: Partial<LocalContentItem>) => void;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [resourceUrl, setResourceUrl] = useState("");
  const [status, setStatus] = useState("published");
  const paceStateUpdate = usePacedStateBatch();

  useEffect(() => {
    if (!target) return;
    paceStateUpdate(() => {
      setTitle(target.title);
      setDescription(target.description || "");
      setResourceUrl(target.slidesUrl || target.resourceUrl || "");
      setStatus(target.status || "published");
    });
  }, [paceStateUpdate, target]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;
    onSaved({
      title: trimmedTitle,
      description: description.trim(),
      slidesUrl: target?.kind === "lecture" ? resourceUrl.trim() : undefined,
      resourceUrl: target?.kind === "exercise" ? resourceUrl.trim() : undefined,
      status,
    });
  }

  return (
    <Dialog open={Boolean(target)} onClose={onClose} fullWidth slotProps={{ paper: { sx: { ...RESOURCE_DIALOG_PAPER_SX, maxWidth: 512 } } }}>
      <DialogTitle sx={RESOURCE_DIALOG_TITLE_SX}>Sửa {target?.kind === "exercise" ? "bài tập" : "bài giảng"}</DialogTitle>
      <TsForm onSubmit={handleSubmit}>
        <DialogContent sx={[RESOURCE_DIALOG_CONTENT_SX, { display: "flex", flexDirection: "column", gap: 2 }]}>
          <Typography color="text.secondary" component="p" variant="body2">Cập nhật nội dung hiển thị và trạng thái trong màn biên soạn.</Typography>
          <ContentTextFields
            titleLabel="Tên hiển thị"
            titleValue={title}
            onTitleChange={setTitle}
            descriptionLabel="Mô tả"
            descriptionValue={description}
            onDescriptionChange={setDescription}
            autoFocus
          />
          <ContentLinkField
            label={target?.kind === "exercise" ? "Link tham chiếu" : "Link bài giảng"}
            value={resourceUrl}
            onChange={setResourceUrl}
            placeholder="https://..."
          />
          <StatusSelectField value={status} onChange={setStatus} />
        </DialogContent>
        <DialogActions sx={RESOURCE_DIALOG_ACTIONS_SX}>
          <Button type="button" variant="outlined" onClick={onClose}>Hủy</Button>
          <ErgButton type="submit" variant="contained" disabled={!title.trim()}>Lưu thay đổi</ErgButton>
        </DialogActions>
      </TsForm>
    </Dialog>
  );
}
