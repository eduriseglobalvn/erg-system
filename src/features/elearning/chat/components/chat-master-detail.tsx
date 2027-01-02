import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ListItemButton from "@mui/material/ListItemButton";
import Typography from "@mui/material/Typography";

import { ErgEmptyState, ErgErrorState } from "@/components/erg-mui/erg-feedback";
import { formatListTimeVi } from "@/domain/formatters/format-date";
import { ContentPendingSkeleton } from "@/routes/route-feedback";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

// Same two cards as the chat workspace.
const paneSx = { bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: `${t.radius.card}px` };

type Item = { id: string; title: string; text: string; time: string; chip?: ReactNode; avatar?: ReactNode; meta?: string; open: () => void };

/** List on the left, the picked row on the right; one pane at a time on a phone. */
export function MasterDetail({ items, detail, selectedId, loading, error, empty, emptyDescription, header, hint, onBack, onRetry }: {
  items: Item[];
  detail: ReactNode;
  selectedId: string | null;
  loading: boolean;
  error: boolean;
  empty: string;
  emptyDescription?: string;
  /** Above the rows. */
  header?: ReactNode;
  hint: string;
  onBack: () => void;
  onRetry: () => void;
}) {
  if (loading) return <ContentPendingSkeleton />;
  if (error && !items.length && !detail) {
    return <ErgErrorState action={<Button onClick={onRetry} variant="outlined">Thử lại</Button>} description="Kiểm tra mạng rồi thử lại." title="Không tải được danh sách" />;
  }
  if (!items.length && !detail) return <ErgEmptyState description={emptyDescription} title={empty} />;
  return (
    <Box sx={{
      display: "grid", gap: 1.5,
      gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "360px minmax(0, 1fr)" }, gridTemplateRows: "minmax(0, 1fr)",
      height: { xs: "75vh", md: "calc(100vh - 250px)" }, minHeight: 480,
    }}>
      {/* Phones show one pane at a time. */}
      <Box sx={{ ...paneSx, display: { xs: detail ? "none" : "block", md: "block" }, minHeight: 0, overflowY: "auto", p: 0.75 }}>
        {header}
        {items.map((item) => (
          <ListItemButton key={item.id} onClick={item.open} selected={item.id === selectedId} sx={{ alignItems: "flex-start", borderRadius: `${t.radius.control}px`, gap: 1.5, px: 1, py: 1 }}>
            {item.avatar}
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography noWrap variant="subtitle2">{item.title}</Typography>
              {item.meta ? <Typography color="text.secondary" component="p" noWrap variant="caption">{item.meta}</Typography> : null}
              <Box sx={{ alignItems: "baseline", color: "text.secondary", display: "flex", gap: 0.5 }}>
                <Typography noWrap sx={{ minWidth: 0 }} variant="body2">{item.text}</Typography>
                <Typography sx={{ flexShrink: 0 }} variant="caption">{`· ${formatListTimeVi(item.time)}`}</Typography>
              </Box>
              {item.chip}
            </Box>
          </ListItemButton>
        ))}
      </Box>
      <Box sx={{ ...paneSx, display: { xs: detail ? "flex" : "none", md: "flex" }, flexDirection: "column", minHeight: 0, minWidth: 0, overflow: "hidden" }}>
        {detail ? (
          <>
            <Button onClick={onBack} sx={{ alignSelf: "flex-start", display: { md: "none" } }} variant="text">Quay lại danh sách</Button>
            <Box sx={{ display: "grid", flex: 1, gridTemplateRows: "minmax(0, 1fr)", minHeight: 0 }}>{detail}</Box>
          </>
        ) : (
          <Typography color="text.secondary" sx={{ m: "auto", p: 2 }} variant="body2">{hint}</Typography>
        )}
      </Box>
    </Box>
  );
}
