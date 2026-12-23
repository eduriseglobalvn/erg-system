import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Skeleton from "@mui/material/Skeleton";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { useState, type ReactNode } from "react";
import { ErgDrawer } from "@/components/erg-mui/erg-overlays";
import type { AuditEntry, AuditOutcome } from "@/features/audit/types/audit-types";
import { formatDateTimeVi } from "@/domain/formatters/format-date";
import { auditActionLabel, auditActorRole, auditResourceLabel } from "@/features/audit/utils/audit-display";
import { maskAuditEntry } from "@/features/audit/utils/audit-masking";

const outcomeMeta: Record<AuditOutcome, { color: "success" | "error" | "warning" | "info"; label: string }> = {
  SUCCESS: { color: "success", label: "Thành công" },
  FAILURE: { color: "error", label: "Thất bại" },
  DENIED: { color: "warning", label: "Từ chối" },
  PARTIAL: { color: "info", label: "Một phần" },
};

const COLUMNS = ["Hành động", "Người thực hiện", "Kết quả", "Chức năng", "Thời gian"];

export function AuditTable({ entries, isLoading }: { entries: AuditEntry[]; isLoading: boolean }) {
  const [opened, setOpened] = useState<AuditEntry>();
  return (
    <>
      <TableContainer sx={{ minHeight: 380 }}>
        <Table size="small" stickyHeader>
          <TableHead>
            <TableRow>
              {COLUMNS.map((column) => <TableCell key={column}>{column}</TableCell>)}
            </TableRow>
          </TableHead>
          <TableBody>
            {isLoading ? <AuditTableSkeleton /> : entries.map((entry) => <AuditRow entry={entry} key={entry.id} onOpen={() => setOpened(entry)} />)}
          </TableBody>
        </Table>
      </TableContainer>
      <AuditDetailDrawer entry={opened} onClose={() => setOpened(undefined)} />
    </>
  );
}

function OutcomeChip({ outcome }: { outcome?: AuditOutcome }) {
  const meta = outcome ? outcomeMeta[outcome] : null;
  return meta ? <Chip color={meta.color} label={meta.label} size="small" variant="outlined" /> : "-";
}

/** The API returns only the actor id (name: backend issue erg-spring-boot#257), so the role recorded with the event leads. */
function Actor({ entry }: { entry: AuditEntry }) {
  const role = auditActorRole(entry);
  return (
    <>
      {role ? <Typography variant="body2">{role}</Typography> : null}
      <Typography color="text.secondary" sx={{ fontFamily: "var(--font-mono)" }} variant="caption">{entry.actorId ?? "Ẩn danh"}</Typography>
    </>
  );
}

function AuditRow({ entry, onOpen }: { entry: AuditEntry; onOpen: () => void }) {
  const safe = maskAuditEntry(entry);
  return (
    <TableRow
      hover
      onClick={onOpen}
      onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onOpen(); } }}
      sx={{ cursor: "pointer" }}
      tabIndex={0}
    >
      {/* The raw code stays one hover away for cross-checking with the backend. */}
      <TableCell sx={{ fontWeight: "fontWeightMedium" }} title={safe.action}>{auditActionLabel(safe.action)}</TableCell>
      <TableCell><Actor entry={safe} /></TableCell>
      <TableCell><OutcomeChip outcome={safe.outcome} /></TableCell>
      <TableCell>{auditResourceLabel(safe.resourceType)}</TableCell>
      <TableCell sx={{ whiteSpace: "nowrap" }}>{formatDateTimeVi(safe.occurredAt) || "-"}</TableCell>
    </TableRow>
  );
}

function Field({ children, label }: { children: ReactNode; label: string }) {
  return (
    <Box>
      <Typography color="text.secondary" variant="caption">{label}</Typography>
      <Typography component="div" variant="body2">{children}</Typography>
    </Box>
  );
}

function AuditDetailDrawer({ entry, onClose }: { entry?: AuditEntry; onClose: () => void }) {
  const safe = entry ? maskAuditEntry(entry) : undefined;
  return (
    <ErgDrawer onClose={onClose} open={Boolean(safe)} title={safe ? auditActionLabel(safe.action) : ""}>
      {safe ? (
        <Box sx={{ display: "grid", gap: 2, overflowY: "auto", px: 3, pb: 3 }}>
          <Field label="Mã hành động">{safe.action}</Field>
          <Field label="Người thực hiện"><Actor entry={safe} /></Field>
          <Field label="Kết quả"><OutcomeChip outcome={safe.outcome} /></Field>
          <Field label="Chức năng">{[auditResourceLabel(safe.resourceType), safe.resourceId].filter(Boolean).join(" · ")}</Field>
          <Field label="Thời gian">{formatDateTimeVi(safe.occurredAt) || "-"}</Field>
          <Field label="Chi tiết kỹ thuật">
            <Box component="pre" sx={{ bgcolor: "action.hover", borderRadius: 1, fontFamily: "var(--font-mono)", m: 0, mt: 0.5, overflowX: "auto", p: 1.5, typography: "caption", whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
              {JSON.stringify(safe.details, null, 2)}
            </Box>
          </Field>
        </Box>
      ) : null}
    </ErgDrawer>
  );
}

function AuditTableSkeleton() {
  return Array.from({ length: 7 }, (_, index) => (
    <TableRow key={`audit-skeleton-${index}`}>
      {COLUMNS.map((column, cell) => <TableCell key={column}><Skeleton width={cell === 0 ? "80%" : "60%"} /></TableCell>)}
    </TableRow>
  ));
}
