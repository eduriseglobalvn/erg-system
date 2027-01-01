import Autocomplete from "@mui/material/Autocomplete";
import { useState } from "react";

import { ErgTextField } from "@/components/erg-mui/erg-form";
import { useScopeSearch } from "@/features/iam/hooks/use-iam-queries";
import type { ScopeOption, ScopeType } from "@/features/iam/types/iam-types";
import { useDebouncedValue } from "@/hooks/use-debounced-value";

const optionLabel = (option: ScopeOption) => (option.parentLabel ? `${option.label} (${option.parentLabel})` : option.label);

/** Finds a centre, school or class by name; the server does the matching. */
export function ScopeSearchField({ label, onChange, placeholder = "Tất cả", types, value }: { label: string; onChange: (next: ScopeOption | null) => void; placeholder?: string; types: ScopeType[]; value: ScopeOption | null }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  // With a picked value the box holds its label; searching for that would list only itself.
  const query = useDebouncedValue(value && text === optionLabel(value) ? "" : text.trim());
  const scopes = useScopeSearch(types, query, open);
  return (
    <Autocomplete
      filterOptions={(options) => options}
      getOptionKey={(option) => `${option.type}-${option.id}`}
      getOptionLabel={optionLabel}
      isOptionEqualToValue={(option, picked) => option.id === picked.id && option.type === picked.type}
      loading={scopes.isFetching}
      loadingText="Đang tìm..."
      noOptionsText={scopes.isError ? "Không tải được danh sách" : "Không tìm thấy"}
      onChange={(_, next) => onChange(next)}
      onClose={() => setOpen(false)}
      onInputChange={(_, next) => setText(next)}
      onOpen={() => setOpen(true)}
      open={open}
      options={scopes.data}
      renderInput={(params) => <ErgTextField {...params} compact label={label} placeholder={placeholder} slotProps={{ ...params.slotProps, inputLabel: { ...params.slotProps?.inputLabel, shrink: true } }} />}
      size="small"
      sx={{ minWidth: 220 }}
      value={value}
    />
  );
}
