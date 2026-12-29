import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import KeyboardArrowDownRoundedIcon from "@mui/icons-material/KeyboardArrowDownRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import InputAdornment from "@mui/material/InputAdornment";
import Popover from "@mui/material/Popover";
import TextField from "@mui/material/TextField";
import { useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { foldSearchText } from "@/domain/formatters/search-text";
import { formatCount, qualityLevel, QUALITY_META, shortSchoolName } from "@/features/lcms/school-management/monitoring/monitor-model";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

type Option = { color: string; district: string; id: string; name: string; quality: string };

const Dot = ({ color }: { color: string }) => <Box aria-hidden component="span" sx={{ bgcolor: color, borderRadius: "50%", flexShrink: 0, height: 8, width: 8 }} />;

export type PickerSchool = { district?: string | null; id: string; name: string; quality?: number | null };

/** One button that opens a searchable list, best school first, so 8 and 100 schools take the same room. */
export function SchoolPicker({ onChange, schools, value, withAll = true }: { onChange: (schoolId: string | null) => void; schools: ReadonlyArray<PickerSchool>; value: string | null; /** Offers every school at once. */ withAll?: boolean }) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const everySchool: Option = { color: t.monitor.good, district: `${schools.length} trường`, id: "", name: "Tất cả trường", quality: "" };
  const options = [...(withAll ? [everySchool] : []), ...[...schools]
    .sort((a, b) => (b.quality ?? -1) - (a.quality ?? -1) || a.name.localeCompare(b.name, "vi", { numeric: true }))
    .map((school): Option => ({ color: school.quality === undefined ? t.monitor.good : QUALITY_META[qualityLevel(school.quality)].color, district: school.district ?? "", id: school.id, name: school.name, quality: school.quality == null ? "" : formatCount(school.quality) }))];
  const selected = options.find((option) => option.id === (value ?? "")) ?? everySchool;
  const close = () => setAnchor(null);

  return (
    <>
      <ErgButton
        aria-expanded={Boolean(anchor)}
        aria-haspopup="dialog"
        endIcon={<KeyboardArrowDownRoundedIcon />}
        onClick={(event) => setAnchor(event.currentTarget)}
        startIcon={<Dot color={selected.color} />}
        sx={{ maxWidth: 300 }}
        variant="outlined"
      >
        <Box component="span" sx={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{selected.id ? shortSchoolName(selected.name) : `Tất cả ${schools.length} trường`}</Box>
      </ErgButton>
      <Popover anchorEl={anchor} anchorOrigin={{ horizontal: "left", vertical: "bottom" }} onClose={close} open={Boolean(anchor)} slotProps={{ paper: { "aria-label": "Chọn trường", role: "dialog", sx: { mt: 0.75, p: 1, width: "min(340px, calc(100vw - 32px))" } } }}>
        <Autocomplete
          autoHighlight
          disableClearable
          disablePortal
          filterOptions={(list, { inputValue }) => {
            const wanted = foldSearchText(inputValue);
            return wanted ? list.filter((option) => option.id && foldSearchText(`${option.name} ${option.district}`).includes(wanted)) : list;
          }}
          getOptionKey={(option) => option.id}
          getOptionLabel={(option) => option.name}
          isOptionEqualToValue={(a, b) => a.id === b.id}
          noOptionsText="Không có trường nào khớp"
          onChange={(_, option) => { onChange(option.id || null); close(); }}
          onClose={(_, reason) => { if (reason === "escape") close(); }}
          open
          options={options}
          renderInput={(params) => (
            <TextField
              {...params}
              autoFocus
              placeholder="Tìm trường, quận"
              slotProps={{
                ...params.slotProps,
                htmlInput: { ...params.slotProps.htmlInput, "aria-label": "Tìm trường, quận" },
                input: { ...params.slotProps.input, endAdornment: null, startAdornment: <InputAdornment position="start"><SearchRoundedIcon fontSize="small" /></InputAdornment> },
              }}
            />
          )}
          renderOption={({ key, ...props }, option) => (
            <Box component="li" key={key} {...props}>
              <Box sx={{ alignItems: "center", display: "flex", gap: 1.25, width: "100%" }}>
                <Dot color={option.color} />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Box sx={{ fontWeight: "fontWeightMedium" }}>{option.name}</Box>
                  {option.district ? <Box sx={{ color: "text.secondary", ...t.type.note }}>{option.district}</Box> : null}
                </Box>
                {option.id === selected.id ? <CheckRoundedIcon color="primary" fontSize="small" /> : null}
                <Box component="span" sx={{ typography: "subtitle2" }}>{option.quality}</Box>
              </Box>
            </Box>
          )}
          size="small"
          slotProps={{ listbox: { sx: { maxHeight: 320 } }, paper: { sx: { boxShadow: "none", mt: 0.5 } }, popper: { sx: { position: "static !important", transform: "none !important", width: "100% !important" } } }}
        />
      </Popover>
    </>
  );
}
