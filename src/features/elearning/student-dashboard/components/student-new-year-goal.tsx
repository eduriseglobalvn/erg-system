/* "Năm 2027, mình muốn": one goal, kept only on this device. Lazy chunk, 1-3/1. */
import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import FormControlLabel from "@mui/material/FormControlLabel";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import Typography from "@mui/material/Typography";

import { useNewYearDate } from "@/components/seasonal/use-new-year-date";
import { newYearTarget } from "@/domain/seasonal/new-year-date";
import { NEW_YEAR_GOALS, readGoal, writeGoal } from "@/features/elearning/student-dashboard/utils/new-year-goal";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

export default function StudentNewYearGoal({ accountId }: { accountId: string }) {
  const year = newYearTarget(useNewYearDate());
  const [choice, setChoice] = useState(() => readGoal(accountId, year));
  const [editing, setEditing] = useState(false);
  const [pick, setPick] = useState(-1);
  if (choice === undefined || choice === -1) return null;
  const save = (next: number | null) => {
    setEditing(false);
    setChoice(writeGoal(accountId, year, next));
  };
  const chosen = choice !== null && !editing;

  return (
    <Box aria-labelledby="student-new-year-goal" component="section" sx={{ bgcolor: "background.paper", border: `1px solid ${t.color.border}`, borderRadius: `${t.radius.card}px`, p: 3 }}>
      <Typography component="h2" id="student-new-year-goal" sx={{ mb: 1 }} variant="h6">Năm {year}, mình muốn</Typography>
      {chosen ? (
        <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 0.5 }}>
          <Typography sx={{ flex: 1, minWidth: 160 }} variant="body2">Mục tiêu {year}: <b>{NEW_YEAR_GOALS[choice]}</b></Typography>
          <Button onClick={() => { setPick(choice); setEditing(true); }} variant="text">Đổi</Button>
          <Button onClick={() => { setPick(-1); save(null); }} variant="text">Xoá</Button>
        </Box>
      ) : (
        <>
          <RadioGroup aria-labelledby="student-new-year-goal" onChange={(event) => setPick(Number(event.target.value))} value={pick}>
            {NEW_YEAR_GOALS.map((goal, index) => <FormControlLabel control={<Radio size="small" />} key={goal} label={goal} sx={{ minHeight: 44 }} value={index} />)}
          </RadioGroup>
          <Box sx={{ display: "flex", gap: 1, mt: 0.5 }}>
            <Button disabled={pick < 0} onClick={() => save(pick)} sx={{ minHeight: 44 }} variant="outlined">Lưu</Button>
            {/* Skipping hides the card; cancelling an edit keeps the old goal. */}
            <Button onClick={() => (editing ? setEditing(false) : save(-1))} sx={{ minHeight: 44 }} variant="text">{editing ? "Huỷ" : "Bỏ qua"}</Button>
          </Box>
        </>
      )}
      <Typography color="text.secondary" component="p" sx={{ mt: 1 }} variant="caption">Chỉ máy này lưu mục tiêu của bạn.</Typography>
    </Box>
  );
}
