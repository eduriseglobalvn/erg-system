import Box from "@mui/material/Box";
import type { ReactNode } from "react";

import { ErgButton, ErgDialog, ErgTextField } from "@/components/erg-mui";

/**
 * Whole VND from what was typed; null when empty, NaN when not an amount. Dots, commas and spaces count only as
 * separators of thousands ("12.000.000", "12,000,000"), so "12,5" is refused instead of being read as 125.
 */
export function parseVnd(text: string): number | null {
  const typed = text.trim().replace(/\s*đ$/i, "");
  if (!typed) return null;
  if (!/^\d+$/.test(typed) && !/^\d{1,3}([.,\s]\d{3})+$/.test(typed)) return Number.NaN;
  return Number(typed.replace(/\D/g, ""));
}

/** A whole number in a range, digits only; null when empty, NaN when outside it or not plain digits. */
export function parseCount(text: string, min: number, max: number): number | null {
  if (!text.trim()) return null;
  const value = /^\d+$/.test(text.trim()) ? Number(text.trim()) : Number.NaN;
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
