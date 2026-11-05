import { useForm } from "@tanstack/react-form";
import { useState, type FormEvent } from "react";
import Building2 from "@mui/icons-material/Apartment";
import CheckCircle2 from "@mui/icons-material/CheckCircleOutlined";
import MapPin from "@mui/icons-material/Place";
import School from "@mui/icons-material/School";
import { useMutation } from "@tanstack/react-query";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { alpha } from "@mui/material/styles";
import { TsForm, TsFormMessage } from "@/components/erg-mui/tanstack-form";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogTitle from "@mui/material/DialogTitle";
import TextField from "@mui/material/TextField";
import {
  createEducationUnit,
  type LmsEducationUnitDTO,
} from "@/features/lms/infrastructure/lms-dashboard-api";

type EducationUnitType = "system" | "school" | "center";

type CreateEducationUnitDialogProps = {
  onCreated?: (unit: LmsEducationUnitDTO) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const unitTypes: Array<{
  id: EducationUnitType;
  title: string;
  description: string;
  icon: typeof School;
  accent: "primary" | "warning";
}> = [
  {
    id: "system",
    title: "Hệ thống",
    description: "Dành cho phạm vi toàn hệ thống như ERG hoặc Hoclieu Studio.",
    icon: Building2,
    accent: "primary",
  },
  {
    id: "school",
    title: "Trường",
    description: "Dành cho cơ sở có nhiều lớp, giáo viên và học sinh theo năm học.",
    icon: School,
    accent: "primary",
  },
  {
    id: "center",
    title: "Trung tâm",
    description: "Dành cho đơn vị vận hành lớp theo ca học, khóa học hoặc điểm học.",
    icon: Building2,
    accent: "warning",
  },
];

export function CreateEducationUnitDialog({
  onCreated,
  open,
  onOpenChange,
}: CreateEducationUnitDialogProps) {
  const [selectedType, setSelectedType] = useState<EducationUnitType>("school");
  const [unitName, setUnitName] = useState("");
  const [unitCode, setUnitCode] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [address, setAddress] = useState("");
  const [description, setDescription] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const createUnitMutation = useMutation({
    mutationFn: createEducationUnit,
  });
  const form = useForm({
    defaultValues: {
      unitName,
    },
    onSubmit: () => handleCreateUnit(),
  });

  async function handleCreateUnit() {
    setErrorMessage(null);

    try {
      const created = await createUnitMutation.mutateAsync({
        address: address.trim(),
        avatarUrl: avatarUrl.trim(),
        code: unitCode.trim() || createUnitCode(unitName),
        description: description.trim(),
        email: email.trim(),
        name: unitName.trim(),
        phone: phone.trim(),
        type: selectedType,
        website: website.trim(),
      });
      onCreated?.(created);
      setAddress("");
      setAvatarUrl("");
      setDescription("");
      setEmail("");
      setPhone("");
      setWebsite("");
      setUnitCode("");
      setUnitName("");
      onOpenChange(false);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Không thể tạo cơ sở giáo dục.");
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    event.stopPropagation();
    void form.handleSubmit();
  }

  return (
    <Dialog open={open} onClose={() => onOpenChange(false)} fullWidth maxWidth={false} slotProps={{ paper: { sx: { maxWidth: 760 } } }}>
      <TsForm onSubmit={handleSubmit}>
        <Box sx={{ bgcolor: "background.default", borderBottom: 1, borderColor: "divider", px: 3, py: 2.5 }}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "flex-start", pr: 4 }}>
            <Box
              component="span"
              sx={{ bgcolor: (theme) => alpha(theme.palette.primary.main, 0.1), borderRadius: 2, color: "primary.main", display: "grid", flexShrink: 0, height: 44, placeItems: "center", width: 44 }}
            >
              <School fontSize="medium" />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <DialogTitle sx={{ p: 0 }}>Tạo cơ sở giáo dục</DialogTitle>
              <Typography color="text.secondary" component="p" variant="body2">
                Chọn loại đơn vị và nhập thông tin tối thiểu để khởi tạo cấu trúc LMS.
              </Typography>
            </Box>
          </Stack>
        </Box>

        <Box sx={{ display: "grid", gap: 2.5, px: 3, py: 2.5 }}>
          <Box component="section" sx={{ display: "grid", gap: 1.5 }}>
            <Typography color="text.secondary" component="p" sx={{ fontWeight: "fontWeightMedium" }} variant="caption">
              Loại cơ sở
            </Typography>
            <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" } }}>
              {unitTypes.map((unitType) => (
                <EducationUnitTypeCard
                  key={unitType.id}
                  active={selectedType === unitType.id}
                  unitType={unitType}
                  onSelect={() => setSelectedType(unitType.id)}
                />
              ))}
            </Box>
          </Box>

          <Box component="section" sx={{ bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: 2, display: "grid", gap: 2, p: 2 }}>
            <Stack direction="row" spacing={2} sx={{ alignItems: "flex-start", justifyContent: "space-between" }}>
              <Box>
                <Typography component="h3" sx={{ fontWeight: "fontWeightMedium" }} variant="subtitle2">
                  Thông tin cơ bản
                </Typography>
                <Typography color="text.secondary" component="p" sx={{ mt: 0.5 }} variant="body2">
                  Giữ form ngắn để admin tạo nhanh, các cấu hình nâng cao xử lý sau.
                </Typography>
              </Box>
              <Box
                component="span"
                sx={{ bgcolor: (theme) => alpha(theme.palette.primary.main, 0.08), border: 1, borderColor: "primary.main", borderRadius: 999, color: "primary.main", fontWeight: "fontWeightMedium", px: 1.25, py: 0.5, typography: "caption" }}
              >
                {selectedType === "school" ? "Trường" : "Trung tâm"}
              </Box>
            </Stack>

            <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)" } }}>
              <form.Field
                name="unitName"
                validators={{
                  onChange: ({ value }) => value.trim() ? undefined : "Tên cơ sở là bắt buộc.",
                }}
              >
                {(field) => (
                  <Box component="label" sx={{ display: "grid", gap: 0.75 }}>
                    <Typography component="span" sx={{ fontWeight: "fontWeightMedium" }} variant="body2">Tên cơ sở</Typography>
                    <TextField
                      size="small"
                      fullWidth
                      placeholder={selectedType === "school" ? "VD: ERG Alpha School" : "VD: ERG East Learning Point"}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => {
                        field.handleChange(event.target.value);
                        setUnitName(event.target.value);
                      }}
                      error={field.state.meta.errors.length > 0}
                    />
                    <TsFormMessage>{field.state.meta.errors[0]}</TsFormMessage>
                  </Box>
                )}
              </form.Field>
              <Box component="label" sx={{ display: "grid", gap: 0.75 }}>
                <Typography component="span" sx={{ fontWeight: "fontWeightMedium" }} variant="body2">Mã cơ sở</Typography>
                <TextField
                  size="small"
                  fullWidth
                  placeholder="VD: ERG-ALPHA"
                  value={unitCode}
                  onChange={(event) => setUnitCode(event.target.value)}
                />
              </Box>
              <Box component="label" sx={{ display: "grid", gap: 0.75 }}>
                <Typography component="span" sx={{ fontWeight: "fontWeightMedium" }} variant="body2">Người phụ trách</Typography>
                <TextField size="small" fullWidth placeholder="Tên quản trị viên" />
              </Box>
              <Box component="label" sx={{ display: "grid", gap: 0.75 }}>
                <Typography component="span" sx={{ fontWeight: "fontWeightMedium" }} variant="body2">Số điện thoại</Typography>
                <TextField size="small" fullWidth placeholder="09xx xxx xxx" />
              </Box>
            </Box>

            {errorMessage ? (
              <Box sx={{ bgcolor: (theme) => alpha(theme.palette.error.main, 0.06), border: 1, borderColor: "error.main", borderRadius: 2, color: "error.main", px: 1.5, py: 1 }}>
                <Typography sx={{ fontWeight: "fontWeightMedium" }} variant="body2">{errorMessage}</Typography>
              </Box>
            ) : null}

            <Stack direction="row" spacing={1.5} sx={{ alignItems: "flex-start", bgcolor: "background.default", borderRadius: 2, color: "text.secondary", p: 1.5 }}>
              <MapPin color="inherit" fontSize="small" sx={{ flexShrink: 0, mt: 0.25 }} />
              <Typography component="p" variant="body2">
                Địa chỉ, phân quyền chi tiết, lớp học và giáo viên sẽ được bổ sung trong bước cấu hình sau khi tạo.
              </Typography>
            </Stack>
          </Box>
        </Box>

        <DialogActions sx={{ bgcolor: "background.default", borderTop: 1, borderColor: "divider", px: 3, py: 2 }}>
          <Button type="button" variant="outlined" size="large" onClick={() => onOpenChange(false)}>
            Hủy
          </Button>
          <form.Subscribe selector={(state) => [state.canSubmit, state.isSubmitting]}>
            {([canSubmit, isSubmitting]) => (
              <Button type="submit" variant="contained" size="large" disabled={!canSubmit || !unitName.trim() || createUnitMutation.isPending || isSubmitting}>
                Tạo cơ sở
              </Button>
            )}
          </form.Subscribe>
        </DialogActions>
      </TsForm>
    </Dialog>
  );
}

function createUnitCode(value: string) {
  const normalized = value
    .trim()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toUpperCase();

  return normalized ? `ERG-${normalized.slice(0, 24)}` : `ERG-${Date.now()}`;
}

function EducationUnitTypeCard({
  active,
  onSelect,
  unitType,
}: {
  active: boolean;
  onSelect: () => void;
  unitType: (typeof unitTypes)[number];
}) {
  const Icon = unitType.icon;

  return (
    <ButtonBase
      type="button"
      onClick={onSelect}
      sx={{
        alignItems: "flex-start",
        bgcolor: "background.paper",
        border: 1,
        borderColor: active ? "primary.main" : "divider",
        borderRadius: 2,
        boxShadow: active ? (theme) => `0 0 0 2px ${alpha(theme.palette.primary.main, 0.25)}` : 0,
        display: "flex",
        gap: 2,
        justifyContent: "flex-start",
        minHeight: 118,
        p: 2,
        textAlign: "left",
        transition: "border-color 0.15s, box-shadow 0.15s",
        "&:hover": { borderColor: "primary.main" },
      }}
    >
      <Box
        component="span"
        sx={{
          bgcolor: (theme) => alpha(theme.palette[unitType.accent].main, 0.1),
          borderRadius: 2,
          color: `${unitType.accent}.main`,
          display: "grid",
          flexShrink: 0,
          height: 44,
          placeItems: "center",
          width: 44,
        }}
      >
        <Icon fontSize="medium" />
      </Box>
      <Box component="span" sx={{ flex: 1, minWidth: 0 }}>
        <Box component="span" sx={{ alignItems: "center", display: "flex", gap: 1 }}>
          <Typography component="span" sx={{ fontWeight: "fontWeightMedium" }} variant="subtitle1">{unitType.title}</Typography>
          {active ? <CheckCircle2 color="primary" fontSize="small" /> : null}
        </Box>
        <Typography color="text.secondary" component="span" sx={{ display: "block", mt: 0.75 }} variant="body2">
          {unitType.description}
        </Typography>
      </Box>
    </ButtonBase>
  );
}
