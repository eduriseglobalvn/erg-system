import { type ReactNode } from "react";
import CheckCircle2 from "@mui/icons-material/CheckCircleOutlined";
import Search from "@mui/icons-material/Search";

import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import InputAdornment from "@mui/material/InputAdornment";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { alpha } from "@mui/material/styles";
import { ErgTextField } from "@/components/erg-mui";
import { AppSelect } from "@/components/erg-mui/app-select";

export function AuthoringCardHeader({ children }: { children: ReactNode }) {
  return <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, px: 3, pt: 2.5 }}>{children}</Box>;
}

export function AuthoringCardTitle({ children }: { children: ReactNode }) {
  return <Typography component="div" sx={{ fontWeight: "fontWeightMedium" }} variant="subtitle1">{children}</Typography>;
}

export function AuthoringCardDescription({ children }: { children: ReactNode }) {
  return <Typography color="text.secondary" component="div" variant="body2">{children}</Typography>;
}

export function StatusSelectField({
  value,
  onChange,
  taxonomy = false,
}: {
  value: string;
  onChange: (value: string) => void;
  taxonomy?: boolean;
}) {
  return (
    <Field label="Trạng thái">
      <AppSelect value={value} onChange={(event) => onChange(event.target.value)} style={{ width: "100%" }}>
        <option value={taxonomy ? "active" : "published"}>Đã xuất bản</option>
        <option value="draft">Bản nháp</option>
        <option value="hidden">Đã ẩn</option>
      </AppSelect>
    </Field>
  );
}

export function ContentTextFields({
  titleLabel = "Tên hiển thị",
  titlePlaceholder,
  titleValue,
  onTitleChange,
  descriptionLabel = "Mô tả",
  descriptionPlaceholder,
  descriptionValue,
  onDescriptionChange,
  autoFocus = false,
}: {
  titleLabel?: string;
  titlePlaceholder?: string;
  titleValue: string;
  onTitleChange: (value: string) => void;
  descriptionLabel?: string;
  descriptionPlaceholder?: string;
  descriptionValue: string;
  onDescriptionChange: (value: string) => void;
  autoFocus?: boolean;
}) {
  return (
    <>
      <Field label={titleLabel}>
        <TextField size="small" fullWidth value={titleValue} onChange={(event) => onTitleChange(event.target.value)} placeholder={titlePlaceholder} autoFocus={autoFocus} />
      </Field>
      <Field label={descriptionLabel}>
        <ErgTextField
          compact
          multiline
          minRows={3}
          value={descriptionValue}
          onChange={(event) => onDescriptionChange(event.target.value)}
          placeholder={descriptionPlaceholder}
        />
      </Field>
    </>
  );
}

export function ContentLinkField({
  label,
  value,
  onChange,
  placeholder,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  hint?: string;
}) {
  return (
    <Field label={label}>
      <TextField size="small" fullWidth value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />
      {hint ? <Typography color="text.secondary" component="p" variant="caption">{hint}</Typography> : null}
    </Field>
  );
}

export function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return (
    <TextField
      size="small"
      fullWidth
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      slotProps={{
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <Search fontSize="small" sx={{ color: "text.secondary" }} />
            </InputAdornment>
          ),
        },
      }}
    />
  );
}

export function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <Stack
      direction="row"
      sx={{ alignItems: "center", bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: 2, justifyContent: "space-between", px: 2, py: 1.5 }}
    >
      <Typography color="text.secondary" component="span" variant="body2">{label}</Typography>
      <Typography component="span" sx={{ fontWeight: "fontWeightMedium" }} variant="body1">{value}</Typography>
    </Stack>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Box component="label" sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
      <Typography color="text.secondary" component="span" sx={{ fontWeight: "fontWeightMedium" }} variant="caption">{label}</Typography>
      {children}
    </Box>
  );
}

export function ChecklistItem({ label }: { label: string }) {
  return (
    <Stack
      direction="row"
      spacing={1.5}
      sx={{ alignItems: "center", bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: 2, px: 2, py: 1.5 }}
    >
      <CheckCircle2 color="success" fontSize="medium" />
      <Typography component="span" sx={{ fontWeight: "fontWeightMedium" }} variant="body2">{label}</Typography>
    </Stack>
  );
}

export function PublishCard({ title, value, description }: { title: string; value: number; description: string }) {
  return (
    <Card>
      <CardContent sx={{ py: 2.5 }}>
        <Typography color="text.secondary" component="div" sx={{ fontWeight: "fontWeightMedium" }} variant="caption">{title}</Typography>
        <Typography component="div" sx={{ fontWeight: "fontWeightMedium", mt: 1 }} variant="h6">{value}</Typography>
        <Typography color="text.secondary" component="p" sx={{ mt: 0.5 }} variant="body2">{description}</Typography>
      </CardContent>
    </Card>
  );
}

export function PublishStep({ icon, title, description }: { icon: ReactNode; title: string; description: string }) {
  return (
    <Box sx={{ bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: 2, p: 2 }}>
      <Box
        component="span"
        sx={{ bgcolor: (theme) => alpha(theme.palette.primary.main, 0.08), borderRadius: 2, color: "primary.main", display: "grid", height: 40, placeItems: "center", width: 40 }}
      >
        {icon}
      </Box>
      <Typography component="div" sx={{ fontWeight: "fontWeightMedium", mt: 2 }} variant="body1">{title}</Typography>
      <Typography color="text.secondary" component="p" sx={{ mt: 0.5 }} variant="body2">{description}</Typography>
    </Box>
  );
}
