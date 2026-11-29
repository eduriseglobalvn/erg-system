import Box from "@mui/material/Box";
import DialogActions from "@mui/material/DialogActions";
import Typography from "@mui/material/Typography";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import type { CreateExerciseStep } from "./types";

export function CreateExerciseFooter({
  selectedCount,
  activeStep,
  editing,
  onPick,
  onSetup,
  handleSubmit,
  onClose,
}: {
  selectedCount: number;
  activeStep: CreateExerciseStep;
  editing: boolean;
  onPick: () => void;
  onSetup: () => void;
  handleSubmit: () => void;
  onClose: () => void;
}) {
  return (
    <DialogActions
      sx={{
        px: { xs: 2, sm: 3 },
        py: 1.5,
        borderTop: 1,
        borderColor: "divider",
        gap: 1,
      }}
    >
      <Typography variant="body2" sx={{ flex: 1, color: selectedCount ? "text.primary" : "text.secondary" }}>
        {selectedCount ? `Đã chọn ${selectedCount} câu` : "Chưa chọn câu nào"}
      </Typography>

      <Box sx={{ display: "flex", gap: 1 }}>
        {activeStep === "pick" ? (
          <>
            <ErgButton type="button" variant="text" onClick={onClose}>
              Hủy
            </ErgButton>
            <ErgButton
              type="button"
              variant="contained"
              disabled={selectedCount === 0}
              onClick={onSetup}
              endIcon={<ArrowForwardIcon fontSize="small" />}
            >
              Tiếp tục
            </ErgButton>
          </>
        ) : (
          <>
            <ErgButton type="button" variant="text" onClick={onPick}>
              Quay lại
            </ErgButton>
            <ErgButton type="button" variant="contained" onClick={() => handleSubmit()}>
              {editing ? "Lưu thay đổi" : "Tạo bài tập"}
            </ErgButton>
          </>
        )}
      </Box>
    </DialogActions>
  );
}
