import Box from "@mui/material/Box";
import type { ReactNode } from "react";

import { ErgButton, ErgDialog, ErgTextField } from "@/components/erg-mui";

/** Whole VND from what was typed ("12.000.000" or "12000000"); null when empty, NaN when not a number. */
export function parseVnd(text: string): number | null {
  const digits = text.replace(/[.\s,đ]/g, "");
  if (!digits) return null;
  return /^\d+$/.test(digits) ? Number(digits) : Number.NaN;
}

/** A whole number in a range; null when empty, NaN when outside it. */
export function parseCount(text: string, min: number, max: number): number | null {
  if (!text.trim()) return null;
  const value = Number(text);
  return Number.isInteger(value) && value >= min && value <= max ? value : Number.NaN;
}

/** Dialog with a column of fields, Cancel and one Save. Server errors surface through the global mutation toast. */
export function AmsFormDialog({
  children,
  description,
  extraAction,
  loading,
  onClose,
  onSubmit,
  open,
  submitDisabled,
  submitLabel = "Lưu",
  title,
}: {
  children: ReactNode;
  description?: ReactNode;
  /** A secondary action on the left, such as Delete. */
  extraAction?: ReactNode;
  loading?: boolean;
  onClose: () => void;
  onSubmit: () => void;
  open: boolean;
  submitDisabled?: boolean;
  submitLabel?: string;
  title: ReactNode;
}) {
  return (
    <ErgDialog
      actions={
        <>
          {extraAction ? <Box sx={{ mr: "auto" }}>{extraAction}</Box> : null}
          <ErgButton onClick={onClose} variant="text">Hủy</ErgButton>
          <ErgButton disabled={submitDisabled} loading={loading} onClick={onSubmit} variant="contained">{submitLabel}</ErgButton>
        </>
      }
      description={description}
      onClose={onClose}
      open={open}
      title={title}
    >
      <Box sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 0.5 }}>{children}</Box>
    </ErgDialog>
  );
}

/** Date input (yyyy-MM-dd) with the label kept above the native picker. */
export function AmsDateField({ label, onChange, value, disabled }: { label: string; onChange: (value: string) => void; value: string; disabled?: boolean }) {
  return (
    <ErgTextField disabled={disabled} label={label} onChange={(e) => onChange(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} type="date" value={value} />
  );
}

/** Money input in whole VND. */
export function AmsMoneyField({ label, onChange, value, disabled, helperText }: { label: string; onChange: (value: string) => void; value: string; disabled?: boolean; helperText?: string }) {
  const bad = Number.isNaN(parseVnd(value));
  return (
    <ErgTextField
      disabled={disabled}
      error={bad}
      helperText={bad ? "Chỉ nhập số, đơn vị đồng" : helperText}
      label={label}
      onChange={(e) => onChange(e.target.value)}
      slotProps={{ htmlInput: { inputMode: "numeric" } }}
      value={value}
    />
  );
}
