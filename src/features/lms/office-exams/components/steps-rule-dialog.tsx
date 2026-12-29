import { useState } from "react";
import ArrowDownwardRoundedIcon from "@mui/icons-material/ArrowDownwardRounded";
import ArrowUpwardRoundedIcon from "@mui/icons-material/ArrowUpwardRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemText from "@mui/material/ListItemText";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { useOfficeCommands } from "./use-office-catalog";
import { ErgButton, ErgIconButton } from "@/components/erg-mui/erg-actions";
import { ErgSearchField, ErgTextField } from "@/components/erg-mui/erg-form";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { searchCommands, stepsHint } from "@/features/lms/office-exams/office-exam-rules";
import { APP_META, type OfficeApp, type OfficeStep, type StepsCheck } from "@/features/lms/office-exams/office-exam-types";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const MAX_STEPS = 10;

/** Which buttons the student has to press, for tasks whose way of working leaves no trace in the file. */
export function StepsRuleDialog({ app, initial, onClose, onSave }: { app: OfficeApp; initial?: StepsCheck; onClose: () => void; onSave: (check: StepsCheck) => void }) {
  const commands = useOfficeCommands(app);
  const [search, setSearch] = useState("");
  const [steps, setSteps] = useState<OfficeStep[]>(initial?.steps ?? []);
  const [noKeys, setNoKeys] = useState(initial?.noKeys ?? true);
  const [menu, setMenu] = useState(initial?.menu ?? false);
  const [hint, setHint] = useState(initial?.hint ?? "");
  const hits = searchCommands(commands, search);
  const autoHint = steps.length ? stepsHint({ menu, noKeys, steps }) : "";
  const swap = (index: number, by: number) => {
    const next = [...steps];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    setSteps(next);
  };
  const whereOf = (id: string) => commands.find((command) => command.id === id)?.where;
  const save = () => onSave({ path: "", value: null, hint: hint.trim() || autoHint, steps, ...(menu ? { menu } : {}), ...(noKeys ? { noKeys } : {}) });
  return (
    <ErgDialog
      actions={<><ErgButton onClick={onClose} variant="text">Huỷ</ErgButton><ErgButton disabled={steps.length === 0} onClick={save}>{initial ? "Lưu cách làm" : `Dùng ${steps.length || ""} bước này`}</ErgButton></>}
      description="Dùng khi đề bắt buộc một cách làm mà file không lưu lại dấu vết, như sao chép bằng nút thay vì phím tắt."
      maxWidth="md"
      onClose={onClose}
      open
      title={initial ? "Sửa cách làm" : "Thêm cách làm"}
    >
      <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { sm: "repeat(2, minmax(0, 1fr))" }, height: { sm: 440 } }}>
        <Box sx={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
          <Typography component="h3" sx={{ mb: 1 }} variant="subtitle2">Chọn nút của {APP_META[app].name}</Typography>
          <ErgSearchField autoFocus onChange={(event) => setSearch(event.target.value)} placeholder="Tên nút hoặc thẻ, ví dụ: paste" slotProps={{ htmlInput: { "aria-label": "Tìm nút" } }} value={search} />
          <List dense sx={{ flex: 1, maxHeight: { xs: 260, sm: "none" }, minHeight: 0, mt: 1, overflowY: "auto" }}>
            {hits.length === 0 && commands.length > 0 ? <Typography component="li" sx={{ color: "text.secondary", p: 1 }} variant="body2">Không thấy nút nào. Thử tên tiếng Anh như trên Office, ví dụ: Copy.</Typography> : null}
            {hits.map((command) => (
              <Box component="li" key={command.id}>
                <ListItemButton disabled={steps.length >= MAX_STEPS} onClick={() => setSteps([...steps, { id: command.id, name: command.name }])} sx={{ borderRadius: `${t.radius.control}px`, gap: 1 }}>
                  <ListItemText primary={command.name} secondary={command.where} />
                  {command.keys?.length ? <Typography sx={{ color: "text.secondary" }} variant="caption">{command.keys[0]}</Typography> : null}
                </ListItemButton>
              </Box>
            ))}
          </List>
        </Box>
        <Box sx={{ minHeight: 0, overflowY: { sm: "auto" } }}>
          <Typography component="h3" sx={{ mb: 1 }} variant="subtitle2">Học sinh phải bấm theo thứ tự</Typography>
          {steps.length === 0 ? <Typography sx={{ color: "text.secondary" }} variant="body2">Bấm vào nút ở danh sách bên cạnh để thêm bước.</Typography> : null}
          <Stack component="ol" spacing={1} sx={{ listStyle: "none", m: 0, p: 0 }}>
            {steps.map((step, index) => (
              <Stack component="li" direction="row" key={`${index}-${step.id}`} sx={{ alignItems: "center", border: 1, borderColor: "divider", borderRadius: `${t.radius.control}px`, pl: 1.5, py: 0.5 }}>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="subtitle2">{index + 1}. {step.name}</Typography>
                  <Typography sx={{ color: "text.secondary" }} variant="caption">{whereOf(step.id)}</Typography>
                </Box>
                <ErgIconButton disabled={index === 0} label={`Đưa ${step.name} lên`} onClick={() => swap(index, -1)} size="small"><ArrowUpwardRoundedIcon fontSize="small" /></ErgIconButton>
                <ErgIconButton disabled={index === steps.length - 1} label={`Đưa ${step.name} xuống`} onClick={() => swap(index, 1)} size="small"><ArrowDownwardRoundedIcon fontSize="small" /></ErgIconButton>
                <ErgIconButton label={`Bỏ bước ${step.name}`} onClick={() => setSteps(steps.filter((_, other) => other !== index))} size="small"><CloseRoundedIcon fontSize="small" /></ErgIconButton>
              </Stack>
            ))}
          </Stack>
          {steps.length ? <Typography sx={{ color: "text.secondary" }} variant="caption">Được làm việc khác xen giữa các bước.</Typography> : null}
          <Stack sx={{ my: 1 }}>
            <FormControlLabel control={<Checkbox checked={noKeys} onChange={(event) => setNoKeys(event.target.checked)} />} label="Không được dùng phím tắt" />
            <FormControlLabel control={<Checkbox checked={menu} onChange={(event) => setMenu(event.target.checked)} />} label="Chấp nhận cả menu chuột phải" />
          </Stack>
          <ErgTextField helperText={autoHint ? "Để trống thì dùng câu gợi ý sẵn" : undefined} label="Lý do hiện cho học sinh khi sai" multiline onChange={(event) => setHint(event.target.value)} placeholder={autoHint} slotProps={{ inputLabel: { shrink: true } }} value={hint} />
        </Box>
      </Box>
      <Alert severity="info" sx={{ mt: 2 }}>Chạy thử không kiểm tra được cách làm. Hãy tự làm bài một lần trong ERG Exam trước khi giao.</Alert>
    </ErgDialog>
  );
}
