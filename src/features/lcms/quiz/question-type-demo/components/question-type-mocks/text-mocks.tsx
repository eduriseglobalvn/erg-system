import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { alpha } from "@mui/material/styles";
import { useState } from "react";

import { AppSelect } from "@/components/erg-mui/app-select";
import { ErgTextField } from "@/components/erg-mui/erg-form";

const blue = "var(--erg-blue)";

export function ShortAnswerMock() {
  const [value, setValue] = useState("Tệp PDF");

  return (
    <Box sx={{ display: "grid", gap: 2 }}>
      <ErgTextField
        label="Câu trả lời"
        onChange={(event) => setValue(event.target.value)}
        placeholder="Nhập câu trả lời ngắn"
        value={value}
      />
      <Typography sx={{ bgcolor: "var(--erg-blue-light)", borderRadius: 1, color: blue, px: 2, py: 1.5 }} variant="subtitle2">
        Mock keyword: hệ thống có thể chấm theo danh sách từ khóa hoặc gửi giáo viên duyệt.
      </Typography>
    </Box>
  );
}

export function NumericMock() {
  const [value, setValue] = useState("400");

  return (
    <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { sm: "1fr 160px" } }}>
      <ErgTextField onChange={(event) => setValue(event.target.value)} type="number" value={value} />
      <Typography
        color="text.secondary"
        sx={{ bgcolor: "action.hover", borderRadius: 1, display: "grid", height: 56, placeItems: "center" }}
        variant="subtitle2"
      >
        trang
      </Typography>
      <Typography
        color="success.main"
        sx={(theme) => ({
          bgcolor: alpha(theme.palette.success.main, 0.08),
          border: 1,
          borderColor: alpha(theme.palette.success.main, 0.3),
          borderRadius: 1,
          gridColumn: { sm: "span 2" },
          px: 2,
          py: 1.5,
        })}
        variant="subtitle2"
      >
        Ví dụ rule: đúng nếu giá trị nằm trong khoảng 390-410.
      </Typography>
    </Box>
  );
}

export function FillBlankMock() {
  const [first, setFirst] = useState("mật khẩu");
  const [second, setSecond] = useState("hai lớp");

  return (
    <Typography component="div" sx={{ bgcolor: "action.hover", borderRadius: 1, lineHeight: 2.2, p: 2.5 }} variant="h6">
      Để bảo vệ tài khoản học tập, em nên dùng{" "}
      <BlankInput value={first} onChange={setFirst} placeholder="..." /> mạnh và bật xác thực{" "}
      <BlankInput value={second} onChange={setSecond} placeholder="..." />.
    </Typography>
  );
}

export function SelectFromListsMock() {
  const [answers, setAnswers] = useState({ first: "Có", second: "Không", third: "Có" });

  return (
    <Box sx={{ display: "grid", gap: 1.5 }}>
      {[
        ["first", "Báo cáo tài khoản giả mạo", ["Có", "Không"]],
        ["second", "Chia sẻ mật khẩu với bạn thân", ["Có", "Không"]],
        ["third", "Kiểm tra nguồn trước khi tải file", ["Có", "Không"]],
      ].map(([id, label, options]) => (
        <Box
          key={id as string}
          component="label"
          sx={{ alignItems: "center", bgcolor: "action.hover", borderRadius: 1, display: "flex", flexWrap: "wrap", gap: 1.5, p: 2 }}
        >
          <Typography component="span" sx={{ flex: 1 }} variant="body1">{label as string}</Typography>
          <AppSelect
            value={answers[id as keyof typeof answers]}
            onChange={(event) => setAnswers((current) => ({ ...current, [id as string]: event.target.value }))}
          >
            {(options as string[]).map((option) => (
              <option key={option}>{option}</option>
            ))}
          </AppSelect>
        </Box>
      ))}
    </Box>
  );
}

export function EssayMock() {
  const [value, setValue] = useState(
    "Em sẽ bắt đầu bằng ví dụ gần gũi, sau đó cho bạn trong lớp phân nhóm thực phẩm và giải thích lý do.",
  );

  return (
    <Box sx={{ display: "grid", gap: 2 }}>
      <ErgTextField
        minRows={6}
        multiline
        onChange={(event) => setValue(event.target.value)}
        value={value}
      />
      <Box sx={{ bgcolor: "action.hover", borderRadius: 1, p: 2 }}>
        <Typography color="text.secondary" variant="subtitle2">Rubric mock</Typography>
        <Box sx={{ display: "grid", gap: 1, gridTemplateColumns: { sm: "repeat(3, 1fr)" }, mt: 1 }}>
          <Typography component="span" variant="subtitle2">Ví dụ rõ ràng: 4đ</Typography>
          <Typography component="span" variant="subtitle2">Giải thích đúng: 4đ</Typography>
          <Typography component="span" variant="subtitle2">Trình bày sạch: 2đ</Typography>
        </Box>
      </Box>
    </Box>
  );
}

function BlankInput({
  value,
  placeholder,
  onChange,
}: {
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
}) {
  return (
    <ErgTextField
      compact
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      slotProps={{ htmlInput: { sx: { color: blue, fontWeight: "fontWeightMedium", textAlign: "center" } } }}
      sx={{ mx: 0.5, minWidth: 128, verticalAlign: "middle" }}
      value={value}
    />
  );
}
