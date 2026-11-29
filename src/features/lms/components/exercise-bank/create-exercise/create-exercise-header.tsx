import Box from "@mui/material/Box";
import DialogTitle from "@mui/material/DialogTitle";
import Typography from "@mui/material/Typography";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import CloseIcon from "@mui/icons-material/Close";
import { ErgButton, ErgIconButton } from "@/components/erg-mui/erg-actions";
import type { CreateExerciseStep } from "./types";

export function CreateExerciseHeader({
  editing,
  activeStep,
  onPick,
  onSetup,
  onClose,
}: {
  editing: boolean;
  activeStep: CreateExerciseStep;
  onPick: () => void;
  onSetup: () => void;
  onClose: () => void;
}) {
  return (
    <DialogTitle
      sx={{
        m: 0,
        px: { xs: 2, sm: 3 },
        py: 1.5,
        display: "flex",
        alignItems: "center",
        gap: 1,
        borderBottom: 1,
        borderColor: "divider",
      }}
    >
      <Typography variant="h6" component="h2" noWrap sx={{ flex: 1, minWidth: 0 }}>
        {editing ? "Chỉnh sửa bài tập" : "Tạo bài tập mới"}
      </Typography>

      <Box component="nav" aria-label="Các bước" sx={{ display: "flex", alignItems: "center", color: "text.secondary" }}>
        <StepButton active={activeStep === "pick"} index={1} label="Chọn câu" onClick={onPick} />
        <ChevronRightIcon fontSize="small" />
        <StepButton active={activeStep === "setup"} index={2} label="Thiết lập" onClick={onSetup} />
      </Box>

      <ErgIconButton label="Đóng" size="small" onClick={onClose}>
        <CloseIcon fontSize="small" />
      </ErgIconButton>
    </DialogTitle>
  );
}

function StepButton({ active, index, label, onClick }: { active: boolean; index: number; label: string; onClick: () => void }) {
  return (
    <ErgButton
      type="button"
      variant="text"
      size="small"
      color={active ? "primary" : "inherit"}
      aria-current={active ? "step" : undefined}
      onClick={onClick}
      sx={{ minWidth: 0, px: 1, fontWeight: active ? "fontWeightBold" : "fontWeightRegular" }}
    >
      {index}. <Box component="span" sx={{ display: { xs: "none", sm: "inline" }, ml: 0.5 }}>{label}</Box>
    </ErgButton>
  );
}
