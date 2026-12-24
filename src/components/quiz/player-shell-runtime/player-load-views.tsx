import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";

const frameSx = { bgcolor: "background.paper", border: "1px solid", borderColor: "divider", borderRadius: 1, display: "grid", p: 4 } as const;

// The player draws its top bar, with the way back, only once the quiz is loaded: until then these views carry it.
export function PlayerLoadingView({ onBack }: { onBack?: () => void }) {
  return (
    <Box sx={{ ...frameSx, gap: 2.5 }}>
      {onBack ? (
        <Button startIcon={<ArrowBackRounded />} variant="text" onClick={onBack} sx={{ width: "fit-content" }}>
          Quay lại
        </Button>
      ) : null}
      <Box sx={{ alignItems: "center", display: "flex", gap: 2, justifyContent: "space-between" }}>
        <Skeleton variant="rounded" width={192} height={32} />
        <Skeleton variant="rounded" width={112} height={40} />
      </Box>
      <Skeleton variant="rounded" height={288} />
      <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { md: "repeat(4, 1fr)" } }}>
        {[0, 1, 2, 3].map((key) => (
          <Skeleton key={key} variant="rounded" height={48} />
        ))}
      </Box>
    </Box>
  );
}

export function PlayerErrorView({ message, onRetry, onBack }: { message: string; onRetry: () => void; onBack?: () => void }) {
  return (
    <Box sx={{ ...frameSx, borderColor: "error.main", gap: 2 }}>
      <Typography variant="body2" color="error">
        {message}
      </Typography>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5 }}>
        <Button variant="contained" color="error" onClick={onRetry}>
          Thử lại
        </Button>
        {onBack ? (
          <Button variant="outlined" onClick={onBack}>
            Quay lại
          </Button>
        ) : null}
      </Box>
    </Box>
  );
}
