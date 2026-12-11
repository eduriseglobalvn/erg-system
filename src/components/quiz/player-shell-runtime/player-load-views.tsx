import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";

const frameSx = { bgcolor: "background.paper", border: "1px solid", borderColor: "divider", borderRadius: 1, display: "grid", p: 4 } as const;

export function PlayerLoadingView() {
  return (
    <Box sx={{ ...frameSx, gap: 2.5 }}>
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

export function PlayerErrorView({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Box sx={{ ...frameSx, borderColor: "error.main", gap: 2 }}>
      <Typography variant="body2" color="error">
        {message}
      </Typography>
      <Button variant="contained" color="error" onClick={onRetry} sx={{ width: "fit-content" }}>
        Thử lại
      </Button>
    </Box>
  );
}
