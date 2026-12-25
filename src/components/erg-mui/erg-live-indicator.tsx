import { useEffect, useState } from "react";
import { type QueryKey, useQueryClient } from "@tanstack/react-query";
import Box from "@mui/material/Box";
import Tooltip from "@mui/material/Tooltip";
import { keyframes } from "@mui/material/styles";

import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const pulse = keyframes`0% { box-shadow: 0 0 0 0 ${t.color.successSoft}; } 70% { box-shadow: 0 0 0 8px rgba(22, 163, 74, 0); } 100% { box-shadow: 0 0 0 0 rgba(22, 163, 74, 0); }`;

/**
 * Refetches the active queries under `keys` every `everyMs` while the tab is visible ("Live" screens);
 * returns when the last refresh was asked for.
 */
export function useLiveRefresh(keys: readonly QueryKey[], everyMs = 30_000) {
  const queryClient = useQueryClient();
  const [at, setAt] = useState(() => new Date());
  const id = JSON.stringify(keys);
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      for (const queryKey of JSON.parse(id) as QueryKey[]) void queryClient.invalidateQueries({ queryKey });
      setAt(new Date());
    }, everyMs);
    return () => window.clearInterval(timer);
  }, [everyMs, id, queryClient]);
  return at;
}

/** Green pulsing "Trực tiếp" pill with the time of the last refresh. */
export function ErgLiveIndicator({ at }: { at: Date }) {
  const time = at.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
  return (
    <Tooltip title={`Số liệu tự cập nhật khi bạn đang mở trang. Lần gần nhất: ${time}.`}>
    <Box
      aria-label={`Trực tiếp, cập nhật lúc ${time}`}
      role="status"
      sx={{ alignItems: "center", bgcolor: t.color.successSoft, borderRadius: `${t.radius.chip}px`, color: t.color.success, display: "inline-flex", gap: 0.75, px: 1.25, py: 0.5, typography: "caption", whiteSpace: "nowrap" }}
    >
      <Box aria-hidden sx={{ animation: `${pulse} 2s infinite`, bgcolor: t.color.success, borderRadius: "50%", height: 8, width: 8, "@media (prefers-reduced-motion: reduce)": { animation: "none" } }} />
      <Box component="span" sx={{ fontWeight: "fontWeightBold" }}>Trực tiếp</Box>
      <Box component="span" sx={{ color: "text.secondary" }}>{`· ${time}`}</Box>
    </Box>
    </Tooltip>
  );
}
