import Box from "@mui/material/Box";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";

import { ErgSearchField } from "@/components/erg-mui/erg-form";
import { ergChipTabsSx, ErgTabCount } from "@/components/erg-mui/erg-tabs";

/** Chips that wrap instead of scrolling: two per row below `md`. */
const filterTabsSx = {
  ...ergChipTabsSx,
  maxWidth: "100%",
  width: { xs: "100%", md: "auto" },
  minWidth: 0,
  "& .MuiTabs-flexContainer, & .MuiTabs-list": { gap: 1, flexWrap: "wrap" },
  "& .MuiTab-root": { ...ergChipTabsSx["& .MuiTab-root"], height: 44, minHeight: 44, px: { xs: 1, md: 1.75 }, flexBasis: { xs: "calc(50% - 4px)", md: "auto" } },
} as const;

type Props<K extends string, R> = {
  /** Names the tab list. */
  label: string;
  filters: readonly { key: K; label: string; matches: (row: R) => boolean }[];
  rows: readonly R[];
  filter: K;
  onFilter: (filter: K) => void;
  search: string;
  onSearch: (search: string) => void;
};

/** Counted filter chips and the name search above a list of people. */
export function FilterSearchBar<K extends string, R>({ label, filters, rows, filter, onFilter, search, onSearch }: Props<K, R>) {
  return (
    <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1, p: 2, minWidth: 0 }}>
      <Tabs aria-label={label} onChange={(_, value: K) => onFilter(value)} sx={filterTabsSx} value={filter}>
        {filters.map((item) => {
          const count = rows.filter(item.matches).length;
          return <Tab
            aria-label={`${item.label} ${count}`}
            icon={count ? <ErgTabCount count={count} /> : undefined}
            iconPosition="end"
            key={item.key}
            label={count ? item.label : `${item.label} (0)`}
            value={item.key}
          />;
        })}
      </Tabs>
      <ErgSearchField
        onChange={(event) => onSearch(event.target.value)}
        placeholder="Tìm nhân sự"
        slotProps={{ htmlInput: { "aria-label": "Tìm nhân sự" } }}
        sx={{ flexShrink: 0, ml: { md: "auto" }, width: { xs: "100%", md: 220 }, "& .MuiInputBase-root": { minHeight: 44 } }}
        value={search}
      />
    </Box>
  );
}
