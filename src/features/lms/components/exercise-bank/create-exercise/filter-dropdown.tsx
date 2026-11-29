import type { ChangeEvent, ReactNode } from "react";
import TextField from "@mui/material/TextField";
import type { SxProps, Theme } from "@mui/material/styles";

interface FilterDropdownProps {
  ariaLabel: string;
  value: string;
  onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  children: ReactNode;
  sx?: SxProps<Theme>;
  isFiltered?: boolean;
}

export function FilterDropdown({ ariaLabel, value, onChange, children, sx, isFiltered }: FilterDropdownProps) {
  return (
    <TextField
      select
      size="small"
      value={value}
      onChange={onChange}
      slotProps={{ htmlInput: { "aria-label": ariaLabel } }}
      sx={[
        {
          minWidth: 120,
          "& .MuiSelect-select": {
            typography: "body2",
            fontWeight: isFiltered ? "fontWeightBold" : "fontWeightRegular",
            color: isFiltered ? "primary.main" : "text.primary",
          },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {children}
    </TextField>
  );
}
