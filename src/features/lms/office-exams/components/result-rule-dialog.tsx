import { useState } from "react";
import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgSelect, ErgTextField } from "@/components/erg-mui/erg-form";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { foldSearchText } from "@/domain/formatters/search-text";
import type { GradableProperty } from "@/features/lms/office-exams/catalog/office-catalog";
import { colorFromOffice, colorToOffice, fillHint, fillPath, inPoints, isColor, matchProperty, namedByText, OPERATORS, parseLength, parseValue, plainLabel, sayCheck, sayLength, slotFilled, slotLabel, slotsOf, STANDARD_COLORS } from "@/features/lms/office-exams/office-exam-rules";
import type { ResultCheck } from "@/features/lms/office-exams/office-exam-types";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const OTHER_COLOR = "other";
const CUSTOM_COLOR = 1;
const YES_NO = [{ value: "true", label: "Có" }, { value: "false", label: "Không" }];
type Operator = NonNullable<ResultCheck["op"]> | "eq";
const operatorsFor = (type: GradableProperty["type"]) =>
  OPERATORS.filter(({ value }) => value === "eq" || value === "ne" || (value === "contains" || value === "lacks" ? type === "text" : type === "number"));

type ResultRuleDialogProps = { catalog: GradableProperty[]; initial?: ResultCheck; onClose: () => void; onSave: (check: ResultCheck) => void };

const BY_TEXT_HELP: Record<string, string> = { "Bảng số": "chữ ở ô đầu tiên của bảng", "Slide số": "tiêu đề slide", "Trang tính số": "tên trang tính", "Đoạn số": "vài chữ đầu của đoạn" };
/** The name first: on a phone the group is what gets cut off. */
const optionLabel = (option: GradableProperty) => `${plainLabel(option.label)} · ${option.group}`;

/** What must be true in the finished file. A suggestion may use a path outside the list: it is kept, only its value and reason change. */
export function ResultRuleDialog({ catalog, initial, onClose, onSave }: ResultRuleDialogProps) {
  const found = initial ? matchProperty(initial.path, catalog) : null;
  const outside = Boolean(initial && !found);
  const [property, setProperty] = useState<GradableProperty | null>(found?.property ?? null);
  const [slots, setSlots] = useState<Record<string, string>>(found?.values ?? {});
  const [op, setOp] = useState<Operator>(initial?.op ?? "eq");
  const [value, setValue] = useState(initial ? String(initial.value) : "");
  const [hint, setHint] = useState(initial?.hint ?? "");

  const type = property?.type ?? (typeof initial?.value === "boolean" ? "bool" : typeof initial?.value === "number" ? "number" : "text");
  const path = property ? fillPath(property.path, slots) : outside ? initial!.path : "";
  const slotsOk = property ? slotsOf(property.path).every((slot) => slotFilled(property.path, slot, slots[slot])) : outside;
  const length = inPoints(property);
  const choice = property?.choices?.find((item) => String(item.value) === value);
  const parsed = property?.type === "choice" ? choice?.value ?? null : value === "" ? null : length ? parseLength(value) : parseValue(value, type === "text" && property?.path.endsWith(".Value2") && /^-?\d+([.,]\d+)?$/.test(value.trim()) ? "number" : type);
  const autoHint = !property || !slotsOk ? "" : op === "lacks" ? (value ? `Vẫn còn “${value}”.` : "") : fillHint(property.hint, slots);
  const check: ResultCheck | null = path && slotsOk && parsed !== null ? { path, ...(op === "eq" ? {} : { op }), value: parsed, hint: hint.trim() || autoHint } : null;

  const pick = (next: GradableProperty | null) => {
    setProperty(next);
    setOp("eq");
    setValue(next?.type === "bool" ? "true" : isColor(next) ? "0" : "");
  };
  const standard = STANDARD_COLORS.some((item) => String(item.value) === value);
  const note = property && /[=]/.test(plainLabel(property.label)) ? plainLabel(property.label) : undefined;
  const options = property?.type === "choice" ? (property.choices ?? []).map((item) => ({ value: String(item.value), label: item.label })) : type === "bool" ? YES_NO : null;
  return (
    <ErgDialog
      actions={<><ErgButton onClick={onClose} variant="text">Huỷ</ErgButton><ErgButton disabled={!check?.hint} form="office-result-rule" type="submit">{initial ? "Lưu điều kiện" : "Thêm điều kiện"}</ErgButton></>}
      description="App đọc file học sinh đã làm và so với điều kiện này."
      onClose={onClose}
      open
      title={initial ? "Sửa điều kiện kết quả" : "Thêm điều kiện kết quả"}
    >
      <Stack component="form" id="office-result-rule" onSubmit={(event) => { event.preventDefault(); if (check?.hint) onSave(check); }} spacing={2}>
        {outside ? <Typography sx={{ color: "text.secondary" }} variant="body2">Điều kiện này lấy từ gợi ý, đối tượng được giữ nguyên.</Typography> : (
          <Autocomplete
            autoHighlight
            getOptionKey={(option) => option.path}
            filterOptions={(all, { inputValue }) => { const words = property && inputValue === optionLabel(property) ? [] : foldSearchText(inputValue).split(" "); return all.filter((option) => { const text = foldSearchText(optionLabel(option)); return words.every((word) => text.includes(word)); }); }}
            getOptionLabel={optionLabel}
            groupBy={(option) => option.group}
            noOptionsText="Không có mục phù hợp"
            onChange={(_, next) => pick(next)}
            options={catalog}
            renderInput={(params) => <ErgTextField {...params} autoFocus={!initial} label="Kiểm tra cái gì" placeholder="Gõ để tìm, ví dụ: in đậm" />}
            renderOption={({ key, ...props }, option) => <li key={key} {...props}>{plainLabel(option.label)}</li>}
            value={property}
          />
        )}
        {property && slotsOf(property.path).length ? (
          <Stack direction={{ sm: "row" }} spacing={2}>
            {slotsOf(property.path).map((slot) => (
              <ErgTextField helperText={namedByText(property.path, slot) ? `Gõ ${BY_TEXT_HELP[slotLabel(property, slot)] ?? "chữ"}, hoặc số thứ tự` : undefined} key={slot} label={namedByText(property.path, slot) ? slotLabel(property, slot).replace(/ số$/, "") : slotLabel(property, slot)} onChange={(event) => setSlots({ ...slots, [slot]: event.target.value })} placeholder={slot === "range" ? "Ví dụ: B2:D8" : undefined} slotProps={{ htmlInput: { inputMode: (slot === "n" || slot === "m") && !namedByText(property.path, slot) ? "numeric" : "text" } }} value={slots[slot] ?? ""} />
            ))}
          </Stack>
        ) : null}
        {property || outside ? (
          <>
            <Stack direction={{ sm: "row" }} spacing={2}>
              <ErgSelect label="So sánh" onChange={(event) => setOp(event.target.value as Operator)} options={operatorsFor(type)} sx={{ maxWidth: { sm: 170 } }} value={op} />
              {options ? <ErgSelect label="Giá trị" onChange={(event) => setValue(event.target.value)} options={options} value={options.some((item) => item.value === value) ? value : ""} /> : isColor(property) ? (
                <>
                  <ErgSelect label="Màu" onChange={(event) => setValue(event.target.value === OTHER_COLOR ? String(CUSTOM_COLOR) : event.target.value)} options={[...STANDARD_COLORS.map((item) => ({ label: item.label, value: String(item.value) })), { label: "Màu khác…", value: OTHER_COLOR }]} value={standard ? value : OTHER_COLOR} />
                  {standard ? null : <ErgTextField label="Chọn màu" onChange={(event) => setValue(String(colorToOffice(event.target.value)))} slotProps={{ inputLabel: { shrink: true } }} type="color" value={colorFromOffice(Number(value) || 0)} />}
                </>
              ) : (
                <ErgTextField error={value !== "" && parsed === null} helperText={value !== "" && parsed === null ? (length ? "Ghi như: 3 cm, 1 inch hoặc 12 pt" : "Nhập một số") : length ? (typeof parsed === "number" ? `= ${sayLength(parsed)}` : "Ghi như: 3 cm, 1 inch hoặc 12 pt") : note} label="Giá trị" onChange={(event) => setValue(event.target.value)} value={value} />
              )}
            </Stack>
            <ErgTextField helperText={autoHint ? "Để trống thì dùng câu gợi ý sẵn" : undefined} label="Lý do hiện cho học sinh khi sai" onChange={(event) => setHint(event.target.value)} placeholder={autoHint} slotProps={{ inputLabel: { shrink: true } }} value={hint} />
          </>
        ) : null}
        {check ? (
          <Box sx={{ bgcolor: "background.default", borderRadius: `${t.radius.control}px`, p: 1.5 }}>
            <Typography sx={{ color: "text.secondary" }} variant="caption">App sẽ chấm</Typography>
            <Typography sx={{ overflowWrap: "anywhere" }} variant="subtitle2">{sayCheck(check, catalog)}</Typography>
          </Box>
        ) : null}
      </Stack>
    </ErgDialog>
  );
}
