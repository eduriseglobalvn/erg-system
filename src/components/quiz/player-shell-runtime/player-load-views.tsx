import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";

import { ErgButton } from "@/components/erg-mui/erg-actions";

export function PlayerLoadingView() {
  return (
    <Box sx={{ bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: 2, boxShadow: 1, display: "grid", gap: 2.5, p: 4 }}>
      <Box sx={{ alignItems: "center", display: "flex", gap: 2, justifyContent: "space-between" }}>
        <Skeleton variant="rounded" sx={{ height: 32, width: 192 }} />
        <Skeleton variant="rounded" sx={{ borderRadius: 2, height: 40, width: 112 }} />
      </Box>
      <Skeleton variant="rounded" sx={{ borderRadius: 2, height: 288, width: "100%" }} />
      <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { md: "repeat(4, 1fr)" } }}>
        {[0, 1, 2, 3].map((key) => (
          <Skeleton key={key} variant="rounded" sx={{ borderRadius: 2, height: 48 }} />
        ))}
      </Box>
    </Box>
  );
}

export function PlayerErrorView({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Box sx={{ bgcolor: "background.paper", border: 1, borderColor: "error.main", borderRadius: 2, boxShadow: 1, color: "error.main", display: "grid", gap: 2, p: 4 }}>
      <p>{message}</p>
      <ErgButton color="error" sx={{ width: "fit-content" }} variant="contained" onClick={onRetry}>
        Thử lại
      </ErgButton>
    </Box>
  );
}
