import Box from "@mui/material/Box";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import MenuItem from "@mui/material/MenuItem";
import CasinoIcon from "@mui/icons-material/Casino";
import CloseIcon from "@mui/icons-material/Close";
import { ErgButton, ErgIconButton } from "@/components/erg-mui/erg-actions";
import { ErgSearchField, ErgTextField } from "@/components/erg-mui/erg-form";
import { FilterDropdown } from "./filter-dropdown";
import type { BankQuestion, BankSubject } from "./types";

export function PickFilterBar({
  subjects,
  selectedSubjectId,
  currentSubject,
  handleSubjectChange,
  questionSearch,
  setQuestionSearch,
  selectedLevel,
  handleLevelChange,
  subjectLevels,
  selectedTopic,
  setSelectedTopic,
  availableTopics,
  selectedDifficulty,
  setSelectedDifficulty,
  hasActiveFilters,
  resetFilters,
  customPickCount,
  setCustomPickCount,
  handleCustomPick,
  displayedQuestions,
  selectedQuestionIds,
  selectAllCurrentView,
  deselectAllCurrentView,
}: {
  subjects: BankSubject[];
  selectedSubjectId: string;
  currentSubject: BankSubject | undefined;
  handleSubjectChange: (id: string) => void;
  questionSearch: string;
  setQuestionSearch: (value: string) => void;
  selectedLevel: string;
  handleLevelChange: (id: string) => void;
  subjectLevels: BankSubject["levels"];
  selectedTopic: string;
  setSelectedTopic: (id: string) => void;
  availableTopics: BankSubject["categories"];
  selectedDifficulty: string;
  setSelectedDifficulty: (value: string) => void;
  hasActiveFilters: boolean;
  resetFilters: () => void;
  customPickCount: string;
  setCustomPickCount: (value: string) => void;
  handleCustomPick: () => void;
  displayedQuestions: BankQuestion[];
  selectedQuestionIds: string[];
  selectAllCurrentView: () => void;
  deselectAllCurrentView: () => void;
}) {
  const shown = displayedQuestions.length;
  const selectedInView = displayedQuestions.filter((q) => selectedQuestionIds.includes(q.id)).length;
  const allSelected = shown > 0 && selectedInView === shown;
  const pickCount = parseInt(customPickCount, 10);

  return (
    <Box sx={{ flexShrink: 0, borderBottom: 1, borderColor: "divider", px: { xs: 2, sm: 3 }, py: 1.5, display: "grid", gap: 1 }}>
      <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1 }}>
        <FilterDropdown
          ariaLabel="Môn học"
          value={selectedSubjectId || currentSubject?.id || ""}
          onChange={(e) => handleSubjectChange(e.target.value)}
          sx={{ minWidth: 140 }}
        >
          {subjects.map((sub) => (
            <MenuItem key={sub.id} value={sub.id}>
              {sub.label}
            </MenuItem>
          ))}
        </FilterDropdown>

        <ErgSearchField
          value={questionSearch}
          onChange={(e) => setQuestionSearch(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.preventDefault();
          }}
          placeholder="Tìm câu hỏi"
          slotProps={{
            input: {
              endAdornment: questionSearch ? (
                <ErgIconButton label="Xóa tìm kiếm" size="small" onClick={() => setQuestionSearch("")}>
                  <CloseIcon fontSize="inherit" />
                </ErgIconButton>
              ) : undefined,
            },
          }}
          sx={{ flex: 1, minWidth: 180 }}
        />

        <FilterDropdown ariaLabel="Module" value={selectedLevel} onChange={(e) => handleLevelChange(e.target.value)} isFiltered={selectedLevel !== "all"}>
          <MenuItem value="all">Mọi module</MenuItem>
          {subjectLevels.map((lvl) => (
            <MenuItem key={lvl.id} value={lvl.id}>
              {lvl.label}
            </MenuItem>
          ))}
        </FilterDropdown>

        <FilterDropdown
          ariaLabel="Chủ đề"
          value={selectedTopic}
          onChange={(e) => setSelectedTopic(e.target.value)}
          isFiltered={selectedTopic !== "all"}
          sx={{ maxWidth: 200 }}
        >
          <MenuItem value="all">Mọi chủ đề</MenuItem>
          {availableTopics.map((tpc) => (
            <MenuItem key={tpc.id} value={tpc.id}>
              {tpc.label}
            </MenuItem>
          ))}
        </FilterDropdown>

        <FilterDropdown
          ariaLabel="Độ khó"
          value={selectedDifficulty}
          onChange={(e) => setSelectedDifficulty(e.target.value)}
          isFiltered={selectedDifficulty !== "all"}
        >
          <MenuItem value="all">Mọi độ khó</MenuItem>
          <MenuItem value="core">Cơ bản</MenuItem>
          <MenuItem value="stretch">Nâng cao</MenuItem>
          <MenuItem value="challenge">Thử thách</MenuItem>
        </FilterDropdown>

        {hasActiveFilters ? (
          <ErgButton variant="text" size="small" onClick={resetFilters}>
            Bỏ lọc
          </ErgButton>
        ) : null}
      </Box>

      <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
        <FormControlLabel
          sx={{ ml: -0.5, mr: 0, "& .MuiFormControlLabel-label": { typography: "body2", color: "text.secondary" } }}
          disabled={shown === 0}
          control={
            <Checkbox
              size="small"
              checked={allSelected}
              indeterminate={selectedInView > 0 && !allSelected}
              onChange={() => (allSelected ? deselectAllCurrentView() : selectAllCurrentView())}
            />
          }
          label={`Chọn tất cả ${shown} câu`}
        />

        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <ErgTextField
            compact
            fullWidth={false}
            type="number"
            value={customPickCount}
            onChange={(e) => setCustomPickCount(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleCustomPick();
              }
            }}
            placeholder="Số câu"
            slotProps={{ htmlInput: { min: 1, max: shown, "aria-label": "Số câu bốc ngẫu nhiên" } }}
            sx={{ width: 96 }}
          />
          <ErgButton
            variant="outlined"
            size="small"
            onClick={handleCustomPick}
            disabled={!(pickCount > 0)}
            startIcon={<CasinoIcon fontSize="small" />}
          >
            Bốc ngẫu nhiên
          </ErgButton>
        </Box>
      </Box>
    </Box>
  );
}
