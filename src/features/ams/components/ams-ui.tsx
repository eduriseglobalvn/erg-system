import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import type { UseQueryResult } from "@tanstack/react-query";

import { ErgButton, ErgEmptyState, ErgErrorState, ErgLoadingSkeleton, ErgPageHeader } from "@/components/erg-mui";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

const { radius } = ergEnterpriseTokens;

/** Bordered card, no shadow (design system). `padded={false}` lets tables run edge to edge. */
export function AmsCard({
  title,
  subtitle,
  action,
  children,
  padded = true,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  padded?: boolean;
}) {
  return (
    <Box
      component="section"
      sx={{ bgcolor: "background.paper", border: "1px solid", borderColor: "divider", borderRadius: `${radius.card}px`, minWidth: 0, overflow: "hidden" }}
    >
      <Box sx={{ alignItems: "center", display: "flex", gap: 2, justifyContent: "space-between", px: 3, pt: 2.5, pb: padded ? 0 : 1.5 }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography component="h2" noWrap variant="h6">{title}</Typography>
          {subtitle ? <Typography color="text.secondary" variant="body2">{subtitle}</Typography> : null}
        </Box>
        {action ? <Box sx={{ flexShrink: 0 }}>{action}</Box> : null}
      </Box>
      <Box sx={padded ? { p: 3 } : { pt: 1 }}>{children}</Box>
    </Box>
  );
}

/** One label/value row; the value truncates instead of overflowing. */
export function AmsKeyValue({ label, value }: { label: ReactNode; value: ReactNode }) {
  return (
    <Box sx={{ alignItems: "baseline", display: "flex", gap: 2, justifyContent: "space-between", minWidth: 0, py: 0.75 }}>
      <Typography color="text.secondary" sx={{ flexShrink: 0 }} variant="body2">{label}</Typography>
      <Typography component="div" noWrap sx={{ minWidth: 0, textAlign: "right" }} variant="body2">{value ?? "—"}</Typography>
    </Box>
  );
}

/** Page wrapper: breadcrumb line, title (ErgPageHeader) and the single primary action. */
export function AmsPageFrame({
  crumb,
  title,
  description,
  actions,
  children,
}: {
  crumb?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** The page's one `contained` action (and nothing else, per ErgPageHeader). */
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <Box sx={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
      {crumb ? <Typography color="text.secondary" sx={{ mb: 0.5 }} variant="caption">{crumb}</Typography> : null}
      <ErgPageHeader description={description} primaryAction={actions} title={title} />
      {children}
    </Box>
  );
}

function isEmptyData(data: unknown): boolean {
  if (Array.isArray(data)) return data.length === 0;
  const items = (data as { items?: unknown } | null)?.items;
  return Array.isArray(items) && items.length === 0;
}

/**
 * Loading skeleton, error with retry, empty state, then the data.
 * `children` may be a node or a render function receiving the loaded data.
 */
export function AmsQueryState<T>({
  query,
  empty,
  children,
}: {
  query: Pick<UseQueryResult<T>, "data" | "isLoading" | "isError" | "refetch">;
  empty?: { title: string; description?: string; action?: ReactNode };
  children: ReactNode | ((data: T) => ReactNode);
}) {
  if (query.isLoading) return <ErgLoadingSkeleton />;
  if (query.isError || query.data === undefined) {
    return (
      <ErgErrorState
        action={<ErgButton onClick={() => void query.refetch()} variant="outlined">Thử lại</ErgButton>}
        description="Không tải được dữ liệu. Kiểm tra kết nối rồi thử lại."
        title="Có lỗi xảy ra"
      />
    );
  }
  if (empty && isEmptyData(query.data)) {
    return <ErgEmptyState action={empty.action} description={empty.description ?? ""} title={empty.title} />;
  }
  return <>{typeof children === "function" ? children(query.data) : children}</>;
}

const QR_SIZE = { sm: 32, md: 64, lg: 120 } as const;
const QR_CELLS = 7;
// Decorative pattern only: finder squares in three corners plus a fixed scatter. Not a scannable code.
const QR_ON = new Set([0, 1, 2, 4, 5, 6, 7, 9, 11, 13, 14, 15, 18, 20, 22, 24, 26, 28, 29, 30, 32, 34, 35, 37, 40, 41, 42, 44, 46, 47, 48]);

/** Decorative QR square for previews and label mock-ups. */
export function AmsQrMark({ size }: { size: keyof typeof QR_SIZE }) {
  const px = QR_SIZE[size];
  return (
    <Box
      aria-hidden
      sx={{ bgcolor: "background.paper", border: "1px solid", borderColor: "divider", display: "grid", flexShrink: 0, gridTemplateColumns: `repeat(${QR_CELLS}, 1fr)`, height: px, p: `${Math.round(px / 12)}px`, width: px }}
    >
      {Array.from({ length: QR_CELLS * QR_CELLS }, (_, i) => (
        <Box key={i} sx={{ bgcolor: QR_ON.has(i) ? "text.primary" : "transparent" }} />
      ))}
    </Box>
  );
}
