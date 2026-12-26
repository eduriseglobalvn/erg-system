import { useState } from "react";
import Box from "@mui/material/Box";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
import Popover from "@mui/material/Popover";
import TextField from "@mui/material/TextField";
import FilterAltIcon from "@mui/icons-material/FilterAlt";
import FilterListIcon from "@mui/icons-material/FilterList";

import { ErgButton } from "@/components/erg-mui/erg-actions";

/** shortcut: the list draws at most this many values; the search box reaches the rest. */
const SHOWN = 200;

type Props = {
  label: string;
  /** Read only while the popover is open: listing a column of a whole year is not free. */
  values: () => string[];
  /** Unticked values. */
  off: ReadonlySet<string>;
  onChange: (off: ReadonlySet<string>) => void;
};

/** The filter button of one column header: a searchable tick list, like a spreadsheet's. */
export function ColumnFilter({ label, off, onChange, values }: Props) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [search, setSearch] = useState("");
  const all = anchor ? values() : [];
  const needle = search.trim().toLocaleLowerCase("vi");
  const matches = needle ? all.filter((v) => v.toLocaleLowerCase("vi").includes(needle)) : all;
  const toggle = (value: string) => {
    const next = new Set(off);
    if (!next.delete(value)) next.add(value);
    onChange(next);
  };
  const setMatches = (ticked: boolean) => {
    const next = new Set(off);
    for (const value of matches) {
      if (ticked) next.delete(value);
      else next.add(value);
    }
    onChange(next);
  };
  const active = off.size > 0;

  return (
    <>
      <IconButton
        aria-label={`Lọc ${label}`}
        aria-pressed={active}
        onClick={(event) => setAnchor(event.currentTarget)}
        size="small"
        sx={{ color: "inherit", ml: 0.25, p: 0.25, ...(active ? { bgcolor: "primary.main", "&:hover": { bgcolor: "primary.dark" } } : null), "@media print": { display: "none" } }}
      >
        {active ? <FilterAltIcon fontSize="inherit" /> : <FilterListIcon fontSize="inherit" />}
      </IconButton>
      <Popover anchorEl={anchor} anchorOrigin={{ horizontal: "left", vertical: "bottom" }} onClose={() => { setAnchor(null); setSearch(""); }} open={Boolean(anchor)}>
        <Box sx={{ display: "flex", flexDirection: "column", gap: 1, p: 1.5, width: 280 }}>
          <TextField autoFocus onChange={(event) => setSearch(event.target.value)} placeholder="Tìm giá trị" size="small" slotProps={{ htmlInput: { "aria-label": `Tìm giá trị ${label}` } }} value={search} />
          <Box sx={{ display: "flex", gap: 1 }}>
            <ErgButton onClick={() => setMatches(true)} size="small" variant="text">Chọn tất cả</ErgButton>
            <ErgButton onClick={() => setMatches(false)} size="small" variant="text">Bỏ chọn</ErgButton>
          </Box>
          <Box sx={{ display: "flex", flexDirection: "column", maxHeight: 260, overflowY: "auto" }}>
            {matches.slice(0, SHOWN).map((value) => (
              <FormControlLabel control={<Checkbox checked={!off.has(value)} onChange={() => toggle(value)} size="small" />} key={value} label={value || "(Trống)"} />
            ))}
          </Box>
          {matches.length > SHOWN ? <Box sx={{ color: "text.secondary", typography: "caption" }}>Còn {matches.length - SHOWN} giá trị, gõ để tìm.</Box> : null}
        </Box>
      </Popover>
    </>
  );
}
