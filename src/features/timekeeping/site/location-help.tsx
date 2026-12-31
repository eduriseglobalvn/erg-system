import HelpOutlineRoundedIcon from "@mui/icons-material/HelpOutlineRounded";
import Box from "@mui/material/Box";
import ClickAwayListener from "@mui/material/ClickAwayListener";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import { useState } from "react";

const TITLE = "Cách lấy vĩ độ, kinh độ";

const HELP = (
  <Box sx={{ display: "grid", gap: 0.5, py: 0.5 }}>
    <strong>{TITLE}</strong>
    <Box component="ol" sx={{ m: 0, pl: 2.25 }}>
      <li>Mở Google Maps, tìm trường.</li>
      <li>Trên máy tính: bấm chuột phải vào đúng cổng trường. Trên điện thoại: nhấn giữ vào điểm đó.</li>
      <li>Google Maps hiện hai số, ví dụ <strong>10.736870, 106.627142</strong>.</li>
      <li>Số <strong>đầu</strong> là vĩ độ, số <strong>sau</strong> là kinh độ.</li>
    </Box>
    <span>Ở Việt Nam, vĩ độ khoảng 8 đến 24, kinh độ khoảng 102 đến 110. Nhập xong, bấm "Mở trên Google Maps" để kiểm tra đúng trường chưa.</span>
  </Box>
);

/** The «?» beside the Maps link: hover, keyboard focus and tap all open it. */
export function LocationHelp() {
  const [open, setOpen] = useState(false);
  return (
    <ClickAwayListener onClickAway={() => setOpen(false)}>
      <Box component="span">
        <Tooltip describeChild disableTouchListener onClose={() => setOpen(false)} onOpen={() => setOpen(true)} open={open} title={HELP}>
          <IconButton
            aria-label={TITLE}
            onClick={() => setOpen(true)}
            onKeyDown={(event) => {
              // Esc closes the help only, not the dialog the field sits in.
              if (event.key === "Escape" && open) { event.stopPropagation(); setOpen(false); }
            }}
            size="small"
          >
            <HelpOutlineRoundedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>
    </ClickAwayListener>
  );
}
