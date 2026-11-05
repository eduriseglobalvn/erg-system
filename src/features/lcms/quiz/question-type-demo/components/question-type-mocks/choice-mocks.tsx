import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { useState } from "react";

const blue = "var(--erg-blue)";

const choiceSx = (active: boolean) => ({
  bgcolor: active ? "var(--erg-blue-light)" : "background.paper",
  border: 1,
  borderColor: active ? blue : "divider",
  borderRadius: 1,
  color: active ? blue : "text.primary",
  transition: "border-color 150ms, background-color 150ms",
  "&:hover": active ? undefined : { borderColor: "info.main" },
  "&:focus-visible": { outline: "2px solid var(--erg-blue-ring)" },
});

export function SingleChoiceMock() {
  const [selected, setSelected] = useState("gmail");
  const choices = [
    ["gmail", "Gmail là dịch vụ email phổ biến"],
    ["bluetooth", "Bluetooth dùng để gửi email chuẩn"],
    ["zip", "Tệp ZIP luôn là email"],
    ["browser", "Trình duyệt không liên quan email"],
  ];

  return (
    <Box sx={{ display: "grid", gap: 1.5 }}>
      {choices.map(([id, label]) => (
        <ChoiceButton key={id} active={selected === id} shape="radio" onClick={() => setSelected(id)}>
          {label}
        </ChoiceButton>
      ))}
    </Box>
  );
}

export function MultipleResponseMock() {
  const [selected, setSelected] = useState(["compress", "format"]);
  const choices = [
    ["compress", "Nén ảnh trước khi nộp"],
    ["format", "Dùng đúng định dạng được yêu cầu"],
    ["rename", "Đặt tên file rõ ràng"],
    ["random", "Tải file bất kỳ lên hệ thống"],
  ];

  return (
    <Box sx={{ display: "grid", gap: 1.5 }}>
      {choices.map(([id, label]) => (
        <ChoiceButton
          key={id}
          active={selected.includes(id)}
          shape="checkbox"
          onClick={() =>
            setSelected((current) =>
              current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
            )
          }
        >
          {label}
        </ChoiceButton>
      ))}
    </Box>
  );
}

export function TrueFalseMock() {
  const [selected, setSelected] = useState("true");

  return (
    <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { sm: "repeat(2, 1fr)" } }}>
      {[
        ["true", "Đúng"],
        ["false", "Sai"],
      ].map(([id, label]) => (
        <ButtonBase
          key={id}
          onClick={() => setSelected(id)}
          sx={[choiceSx(selected === id), { minHeight: 96, px: 2.5 }]}
          type="button"
        >
          <Typography variant="h6">{label}</Typography>
        </ButtonBase>
      ))}
    </Box>
  );
}

function ChoiceButton({
  active,
  shape,
  children,
  onClick,
}: {
  active: boolean;
  shape: "radio" | "checkbox";
  children: string;
  onClick: () => void;
}) {
  return (
    <ButtonBase
      onClick={onClick}
      sx={[choiceSx(active), { gap: 1.5, justifyContent: "flex-start", minHeight: 56, px: 2, textAlign: "left" }]}
      type="button"
    >
      <Box
        component="span"
        sx={{
          bgcolor: "background.paper",
          border: 1,
          borderColor: active ? blue : "divider",
          borderRadius: shape === "radio" ? "50%" : 1,
          display: "grid",
          flexShrink: 0,
          height: 28,
          placeItems: "center",
          width: 28,
        }}
      >
        {active ? <Box component="span" sx={{ bgcolor: blue, borderRadius: shape === "radio" ? "50%" : 0.5, height: 14, width: 14 }} /> : null}
      </Box>
      <Typography component="span" variant="body1">{children}</Typography>
    </ButtonBase>
  );
}
