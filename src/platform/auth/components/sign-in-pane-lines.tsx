import AssignmentTurnedInRoundedIcon from "@mui/icons-material/AssignmentTurnedInRounded";
import EmojiEventsRoundedIcon from "@mui/icons-material/EmojiEventsRounded";
import SchoolRoundedIcon from "@mui/icons-material/SchoolRounded";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const PANE_LINES = [
  { Icon: AssignmentTurnedInRoundedIcon, text: "Bài tập, kiểm tra và điểm số ở cùng một chỗ" },
  { Icon: SchoolRoundedIcon, text: "Tự ôn theo chủ đề, làm lại bao nhiêu lần cũng được" },
  { Icon: EmojiEventsRoundedIcon, text: "Tích XP, lên bậc và thi đua cùng lớp" },
];

/** The three lines of the sign-in pane, wide screens only. Its own chunk: every portal downloads the shell, few open this page. */
export function SignInPaneLines() {
  return (
    <Box component="ul" sx={{ display: "grid", gap: 2, listStyle: "none", m: 0, p: 0 }}>
      {PANE_LINES.map(({ Icon, text }) => (
        <Box component="li" key={text} sx={{ alignItems: "center", display: "flex", gap: 1.5 }}>
          <Box aria-hidden sx={{ bgcolor: "rgba(255,255,255,.18)", borderRadius: `${t.radius.control}px`, display: "grid", flexShrink: 0, height: 40, placeItems: "center", width: 40 }}><Icon fontSize="small" /></Box>
          <Typography component="span" variant="body1">{text}</Typography>
        </Box>
      ))}
    </Box>
  );
}
