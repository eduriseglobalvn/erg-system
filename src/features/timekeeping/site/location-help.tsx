import HelpOutlineRoundedIcon from "@mui/icons-material/HelpOutlineRounded";
import Box from "@mui/material/Box";
import ClickAwayListener from "@mui/material/ClickAwayListener";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import { useEffect, useState } from "react";

import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const TITLE = "Cách lấy vĩ độ, kinh độ";

const HELP = (
  <Box sx={{ display: "grid", gap: 0.5, py: 0.5 }}>
    <strong>{TITLE}</strong>
    <Box component="ol" sx={{ listStyleType: "decimal", m: 0, pl: 2.25 }}>
      <li>Mở Google Maps, tìm trường.</li>
      <li>Trên máy tính: bấm chuột phải vào đúng cổng trường. Trên điện thoại: nhấn giữ vào điểm đó.</li>
      <li>Google Maps hiện hai số, ví dụ <strong>10.736870, 106.627142</strong>.</li>
      <li>Số <strong>đầu</strong> là vĩ độ, số <strong>sau</strong> là kinh độ.</li>
    </Box>
    <span>Ở Việt Nam, vĩ độ khoảng 8 đến 24, kinh độ khoảng 102 đến 110. Nhập xong, bấm "Mở trên Google Maps" để kiểm tra đúng trường chưa.</span>
  </Box>
);

// An explanation to read, not a hint: an opaque card at small-text size that stays inside a phone screen.
const CARD = { bgcolor: "background.paper", border: 1, borderColor: "divider", boxShadow: t.shadow.float, color: "text.primary", maxWidth: "min(320px, calc(100vw - 32px))", p: 1.5, ...t.type.small };

/** The «?» beside the Maps link: hover, keyboard focus and tap all open it. */
export function LocationHelp() {
  const [open, setOpen] = useState(false);
  // Esc closes the help only, wherever the focus is: caught before the dialog the field sits in hears it.
  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") { event.stopPropagation(); setOpen(false); } };
    document.addEventListener("keydown", close, true);
    return () => document.removeEventListener("keydown", close, true);
  }, [open]);
  return (
    <ClickAwayListener onClickAway={() => setOpen(false)}>
      <Box component="span">
        <Tooltip describeChild disableTouchListener onClose={() => setOpen(false)} onOpen={() => setOpen(true)} open={open} slotProps={{ tooltip: { sx: CARD } }} title={HELP}>
          <IconButton
            aria-label={TITLE}
            onClick={() => setOpen(true)}
            size="small"
          >
            <HelpOutlineRoundedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>
    </ClickAwayListener>
  );
}
