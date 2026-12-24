import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";

/** Read-only view of a fully set-up school: one line per setup step, each with its own way into the wizard. */
export function SchoolSetupSummary({ onEdit, steps }: { onEdit: (step: number) => void; steps: Array<{ label: string; summary: string }> }) {
  return (
    <Paper aria-label="Tóm tắt thiết lập" component="ul" variant="outlined" sx={{ listStyle: "none", m: 0, p: 0 }}>
      {steps.map((step, index) => (
        <Box component="li" key={step.label} sx={{ alignItems: "center", borderTop: index ? "1px solid" : "none", borderColor: "divider", display: "flex", gap: 1.5, px: 2, py: 1.5 }}>
          <CheckCircleRoundedIcon color="success" fontSize="small" />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="subtitle2">{step.label}</Typography>
            <Typography color="text.secondary" variant="body2">{step.summary}</Typography>
          </Box>
          <Button aria-label={`Sửa ${step.label}`} onClick={() => onEdit(index)} size="small" variant="text">Sửa</Button>
        </Box>
      ))}
    </Paper>
  );
}
