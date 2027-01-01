import Autocomplete from "@mui/material/Autocomplete";
import { useEffect, useState } from "react";

import { ErgTextField } from "@/components/erg-mui";
import { useAmsStaff } from "@/features/ams/api/ams-query";
import type { AmsStaffRef } from "@/features/ams/api/ams-types";

/** A person on a machine: a staff account (`id` set) or a name typed by hand (`id` null). */
export interface AmsHolder {
  id: string | null;
  name: string;
}

const SEARCH_DELAY_MS = 250;

/**
 * Picks a staff account by name; a name that matches no account can still be typed (a guest, a school's teacher
 * without an account). Picking from the list is what ties the machine to the person's account.
 */
export function StaffPicker({
  helperText,
  label,
  onChange,
  value,
}: {
  helperText?: string;
  label: string;
  onChange: (holder: AmsHolder | null) => void;
  value: AmsHolder | null;
}) {
  const [text, setText] = useState(value?.name ?? "");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(text.trim()), SEARCH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [text]);
  const query = useAmsStaff(search);
  const options: AmsStaffRef[] = query.data ?? [];

  return (
    <Autocomplete<AmsStaffRef, false, false, true>
      filterOptions={(all) => all}
      freeSolo
      getOptionLabel={(option) => (typeof option === "string" ? option : option.fullName)}
      inputValue={text}
      isOptionEqualToValue={(option, picked) => typeof picked !== "string" && option.id === picked.id}
      loading={query.isFetching}
      loadingText="Đang tìm..."
      noOptionsText="Không có tài khoản nào khớp"
      onChange={(_, picked) => {
        if (picked === null) onChange(null);
        else if (typeof picked === "string") onChange(picked.trim() ? { id: null, name: picked.trim() } : null);
        else onChange({ id: picked.id, name: picked.fullName });
      }}
      onInputChange={(_, next, reason) => {
        setText(next);
        // Typing over a picked account turns it into a plain name until an account is picked again.
        if (reason === "input") onChange(next.trim() ? { id: null, name: next.trim() } : null);
      }}
      options={options}
      renderInput={(params) => (
        <ErgTextField
          {...params}
          helperText={helperText ?? (value && !value.id ? "Tên gõ tay, chưa gắn với tài khoản nhân viên nào" : undefined)}
          label={label}
        />
      )}
      renderOption={(props, option) => (
        <li {...props} key={option.id}>
          {option.fullName}
          {option.jobTitle ? ` · ${option.jobTitle}` : ""}
        </li>
      )}
      value={value?.id ? { id: value.id, fullName: value.name, jobTitle: null } : null}
    />
  );
}
