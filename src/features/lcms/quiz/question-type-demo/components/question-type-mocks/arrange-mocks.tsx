import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import { alpha } from "@mui/material/styles";
import { useState } from "react";

const blue = "var(--erg-blue)";

export function SequenceMock() {
  const [items, setItems] = useState([
    "Xác định mục tiêu",
    "Chọn hoạt động",
    "Giao bài tập",
    "Nhận phản hồi",
  ]);

  function move(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= items.length) return;

    setItems((current) => {
      const next = [...current];
      const [item] = next.splice(index, 1);
      next.splice(targetIndex, 0, item);
      return next;
    });
  }

  return (
    <Box sx={{ display: "grid", gap: 1.5 }}>
      {items.map((item, index) => (
        <Box
          key={item}
          sx={{ alignItems: "center", bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: 1, display: "flex", gap: 1.5, p: 1.5 }}
        >
          <Typography
            component="span"
            sx={{ bgcolor: blue, borderRadius: 1, color: "common.white", display: "grid", height: 40, placeItems: "center", width: 40 }}
            variant="subtitle1"
          >
            {index + 1}
          </Typography>
          <Typography component="span" sx={{ flex: 1 }} variant="body1">{item}</Typography>
          <Button onClick={() => move(index, -1)} size="small" type="button" variant="outlined">
            Lên
          </Button>
          <Button onClick={() => move(index, 1)} size="small" type="button" variant="outlined">
            Xuống
          </Button>
        </Box>
      ))}
    </Box>
  );
}

export function MatchingMock() {
  const pairs = [
    { id: "monitoring", left: "Giám sát (Monitoring)", right: "Theo dõi tiến độ và rủi ro dự án" },
    { id: "initiation", left: "Khởi tạo (Initiation)", right: "Quyết định có theo đuổi dự án hay không" },
    { id: "execution", left: "Thực hiện (Execution)", right: "Tạo ra sản phẩm dự án" },
    { id: "close", left: "Đóng (Close)", right: "Bàn giao và đánh giá dự án" },
  ];
  const [order, setOrder] = useState(["execution", "initiation", "monitoring", "close"]);

  function rotate() {
    setOrder((current) => [...current.slice(1), current[0]!]);
  }

  const cellSx = (isCorrect: boolean) => ({
    alignItems: "center",
    bgcolor: "background.paper",
    border: 1,
    borderColor: isCorrect ? "success.main" : "error.main",
    color: isCorrect ? "success.main" : "error.main",
    display: "flex",
    gap: 1.5,
    minHeight: 64,
    px: 2,
  });

  return (
    <Box sx={{ display: "grid", gap: 2 }}>
      <Box sx={{ display: "grid", gap: 1.5 }}>
        {pairs.map((pair, rowIndex) => {
          const assignedId = order[rowIndex]!;
          const assigned = pairs.find((item) => item.id === assignedId)!;
          const originalNumber = pairs.findIndex((item) => item.id === assignedId) + 1;
          const isCorrect = assignedId === pair.id;

          return (
            <Box key={pair.id} sx={{ alignItems: "stretch", display: "grid", gridTemplateColumns: { md: "minmax(0, 0.9fr) minmax(0, 1.35fr)" } }}>
              <Typography component="div" sx={[cellSx(isCorrect), { borderRadius: "16px 0 0 16px" }]} variant="body1">
                <Typography component="span" variant="h6">{rowIndex + 1}.</Typography>
                {pair.left}
              </Typography>
              <Typography component="div" sx={[cellSx(isCorrect), { borderLeft: 0, borderRadius: "0 16px 16px 0" }]} variant="body1">
                <Typography component="span" variant="h6">{originalNumber}.</Typography>
                {assigned.right}
              </Typography>
            </Box>
          );
        })}
      </Box>
      <Box>
        <Button onClick={rotate} type="button" variant="contained">
          Đổi thử thứ tự đáp án bên phải
        </Button>
      </Box>
    </Box>
  );
}

export function DragWordsMock() {
  const words = ["an toàn", "nguồn", "cập nhật"];
  const [slots, setSlots] = useState(["an toàn", "", "cập nhật"]);

  function placeWord(word: string) {
    setSlots((current) => {
      const emptyIndex = current.findIndex((item) => !item);
      if (emptyIndex === -1) return current;
      const next = [...current];
      next[emptyIndex] = word;
      return next;
    });
  }

  return (
    <Box sx={{ display: "grid", gap: 2.5 }}>
      <Typography component="div" sx={{ bgcolor: "action.hover", borderRadius: 1, lineHeight: 2.4, p: 2.5 }} variant="h6">
        Khi tải tài liệu, hãy kiểm tra{" "}
        <WordSlot value={slots[0]} /> của file, chọn trang web đáng tin cậy và luôn{" "}
        <WordSlot value={slots[1]} /> phần mềm học tập.
      </Typography>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5 }}>
        {words.map((word) => (
          <Button key={word} onClick={() => placeWord(word)} sx={{ cursor: "grab" }} type="button" variant="outlined">
            {word}
          </Button>
        ))}
        <Button color="inherit" onClick={() => setSlots(["", "", ""])} type="button" variant="text">
          Làm lại
        </Button>
      </Box>
    </Box>
  );
}

export function DragDropMock() {
  const items = ["Broccoli", "Cookie", "Apple", "Chips"];
  const [healthy, setHealthy] = useState(["Broccoli", "Apple"]);
  const [snack, setSnack] = useState(["Cookie", "Chips"]);

  function moveTo(item: string, target: "healthy" | "snack") {
    setHealthy((current) => current.filter((entry) => entry !== item));
    setSnack((current) => current.filter((entry) => entry !== item));
    if (target === "healthy") {
      setHealthy((current) => [...current, item]);
    } else {
      setSnack((current) => [...current, item]);
    }
  }

  return (
    <Box sx={{ display: "grid", gap: 2.5 }}>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5 }}>
        {items.map((item) => (
          <Box key={item} sx={{ bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: 1, boxShadow: 1, px: 2, py: 1.5 }}>
            <Typography variant="subtitle2">{item}</Typography>
            <Box sx={{ display: "flex", gap: 1, mt: 1 }}>
              <Button color="success" onClick={() => moveTo(item, "healthy")} size="small" type="button" variant="outlined">
                Healthy
              </Button>
              <Button color="error" onClick={() => moveTo(item, "snack")} size="small" type="button" variant="outlined">
                Snack
              </Button>
            </Box>
          </Box>
        ))}
      </Box>
      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { sm: "repeat(2, 1fr)" } }}>
        <DropZone title="Healthy food" items={healthy} tone="success" />
        <DropZone title="Snack / dessert" items={snack} tone="error" />
      </Box>
    </Box>
  );
}

function WordSlot({ value }: { value: string }) {
  return (
    <Typography
      component="span"
      sx={{
        alignItems: "center",
        bgcolor: "background.paper",
        border: "1px dashed",
        borderColor: "info.main",
        borderRadius: 1,
        color: blue,
        display: "inline-flex",
        fontWeight: "fontWeightMedium",
        justifyContent: "center",
        minHeight: 44,
        minWidth: 128,
        px: 1.5,
        textAlign: "center",
      }}
      variant="inherit"
    >
      {value || "......"}
    </Typography>
  );
}

function DropZone({ title, items, tone }: { title: string; items: string[]; tone: "success" | "error" }) {
  return (
    <Box
      sx={(theme) => ({
        bgcolor: alpha(theme.palette[tone].main, 0.08),
        border: "1px dashed",
        borderColor: alpha(theme.palette[tone].main, 0.5),
        borderRadius: 1,
        minHeight: 160,
        p: 2,
      })}
    >
      <Typography color={`${tone}.main`} variant="subtitle2">
        {title}
      </Typography>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mt: 1.5 }}>
        {items.map((item) => (
          <Typography
            key={item}
            component="span"
            sx={{ bgcolor: "background.paper", borderRadius: 1, boxShadow: 1, px: 1.5, py: 1 }}
            variant="subtitle2"
          >
            {item}
          </Typography>
        ))}
      </Box>
    </Box>
  );
}
