import FilterListIcon from "@mui/icons-material/FilterList";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import Box from "@mui/material/Box";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import { useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgSearchField, ErgSelect } from "@/components/erg-mui/erg-form";
import { ergChipTabsSx } from "@/components/erg-mui/erg-tabs";

import { allExerciseFilter, difficultyLabels, type ExerciseSource, exerciseSourceLabels, type ExerciseStatus, typeLabels, uniqueExerciseValues } from "./exercise-bank-model";
import type { ExerciseBankController } from "./use-exercise-bank-controller";

type StatusFilter = ExerciseStatus | typeof allExerciseFilter;

/** Status chips, search, and the five selects; on a phone the selects open under «Bộ lọc». */
export function ExerciseBankFilters({ controller: c }: { controller: ExerciseBankController }) {
  const [open, setOpen] = useState(false);
  const tabs: Array<{ count: number; id: StatusFilter; label: string }> = [
    { count: c.totals.published, id: "published", label: "Xuất bản" },
    { count: c.totals.all, id: allExerciseFilter, label: "Tất cả" },
    { count: c.totals.draft, id: "draft", label: "Nháp" },
    { count: c.totals.archived, id: "archived", label: "Lưu trữ" },
  ];
  const selects: Array<{ label: string; labels?: Record<string, string>; onChange: (value: string) => void; value: string; values: string[] }> = [
    { label: "Mọi môn", onChange: c.setSubjectFilter, value: c.subjectFilter, values: uniqueExerciseValues(c.items, "subject") },
    { label: "Mọi cấp độ", onChange: c.setLevelFilter, value: c.levelFilter, values: uniqueExerciseValues(c.items, "level") },
    { label: "Mọi nguồn", labels: exerciseSourceLabels, onChange: (value) => c.setSourceFilter(value as "all" | ExerciseSource), value: c.sourceFilter, values: ["teacher", "shared", "system"] },
    { label: "Mọi loại", labels: typeLabels, onChange: c.setTypeFilter, value: c.typeFilter, values: ["quiz", "practice", "project", "exam"] },
    { label: "Mọi độ khó", labels: difficultyLabels, onChange: c.setDifficultyFilter, value: c.difficultyFilter, values: ["easy", "medium", "hard"] },
  ];
  const picked = selects.filter((select) => select.value !== allExerciseFilter).length;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.25 }}>
      <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1.25, justifyContent: "space-between" }}>
        <ErgSearchField onChange={(event) => c.setSearchTerm(event.target.value)} placeholder="Tìm theo bài, môn, tag" sx={{ flex: { md: "0 1 320px", xs: "1 1 100%" }, order: { md: 2, xs: 0 } }} value={c.searchTerm} />
        <Tabs aria-label="Trạng thái" onChange={(_, value: StatusFilter) => c.setStatusFilter(value)} scrollButtons={false} sx={{ ...ergChipTabsSx, maxWidth: "100%" }} value={c.statusFilter} variant="scrollable">
          {tabs.map((tab) => <Tab key={tab.id} label={`${tab.label} · ${tab.count}`} value={tab.id} />)}
        </Tabs>
        <ErgButton aria-expanded={open} onClick={() => setOpen(!open)} startIcon={<FilterListIcon />} sx={{ display: { md: "none", xs: "inline-flex" } }} variant="outlined">{picked ? `Bộ lọc · ${picked}` : "Bộ lọc"}</ErgButton>
      </Box>
      <Box sx={{ display: { md: "flex", xs: open ? "grid" : "none" }, flexWrap: "wrap", gap: 1, gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
        {selects.map((select) => (
          <ErgSelect
            key={select.label}
            onChange={(event) => select.onChange(event.target.value)}
            options={[{ label: select.label, value: allExerciseFilter }, ...select.values.map((value) => ({ label: select.labels?.[value] ?? value, value }))]}
            size="small"
            slotProps={{ htmlInput: { "aria-label": select.label } }}
            sx={{ width: { md: 168, xs: "100%" } }}
            value={select.value}
          />
        ))}
        {picked || c.searchTerm.trim() ? <ErgButton onClick={c.clearFilters} startIcon={<RestartAltIcon />} variant="text">Đặt lại</ErgButton> : null}
      </Box>
    </Box>
  );
}
