/* Student overview: every handed-in assignment opens one of the big buds on the branch. */
import Box from "@mui/material/Box";
import { keyframes } from "@mui/material/styles";
import Typography from "@mui/material/Typography";

import { MAI_CELL, maiHalo, maiStudent, maiUrl } from "@/themes/erg-seasonal-new-year-mai";

import { GreetingLine } from "../shared/greeting-line";
import type { StudentBannerProps } from "../types";
import { Layer, once, open, Sprite, STUDENT, TitleFont, useDecoded } from "./art";

const swell = keyframes`0%{opacity:.85;transform:translate(-50%,-50%) scale(.3) rotate(-25deg)}55%{opacity:1;transform:translate(-50%,-50%) scale(1.2) rotate(4deg)}`;
const fall = keyframes`0%{opacity:0;transform:translate(-50%,-400%) rotate(160deg)}20%{opacity:1}`;

/** Six places at most; the last stays a bud while anything is still open. */
export function studentSlots(done: number, total: number) {
  const slots = Math.min(6, total);
  return { slots, open: Math.min(done, done >= total ? slots : slots - 1) };
}

export default function StudentBanner(props: StudentBannerProps) {
  const { time, phone, greeting, title, detail, next, done, total, prevDone, more, state } = props;
  const eve = time === "evening";
  const look = maiStudent(eve, phone);
  const layout = phone ? STUDENT.phone : STUDENT.desktop;
  const { slots, open: opened } = studentSlots(done, total);
  const fresh = done > prevDone ? opened - (done - prevDone) : opened;
  const ratio = phone ? 343 / 251 : 1136 / 262;
  const picture = maiUrl(`student-${eve ? "eve" : "day"}${phone ? "-ph" : ""}`);
  const reachPicture = maiUrl("student-reach");
  const decoded = useDecoded(picture, maiUrl("sprites"), ...(phone ? [] : [reachPicture]));
  return (
    <Box component="section" data-testid="new-year-banner" data-time={time} sx={look.root}>
      <TitleFont />
      {decoded && !phone ? (
        <Box aria-hidden sx={look.reach}>
          <Box component={Layer} src={reachPicture} sx={look.reachImage} />
        </Box>
      ) : null}
      {decoded ? <Box aria-hidden sx={look.art}>
        <Box component={Layer} src={picture} sx={look.picture} />
        {layout.at.slice(0, slots).map(([x, y], i) => {
          const d = layout.d;
          const [pose, rot] = STUDENT.pose[i]!;
          const delay = `${(0.45 + x! * 0.9).toFixed(2)}s`;
          const isOpen = i < opened;
          const isNew = isOpen && i >= fresh;
          return (
            <Box component="span" key={i}>
              <Box component="span" sx={{ aspectRatio: "1", background: maiHalo, left: `${x! * 100}%`, position: "absolute", top: `${y! * 100}%`, transform: "translate(-50%,-50%)", width: `${d * (isOpen ? 160 : 125)}%` }} />
              {isOpen ? (
                <>
                  {[-2.4, 0.5].map((a, j) => <Sprite cell={MAI_CELL.leaf + ((i + j) % 2)} d={d * 0.7} key={j} rot={a + i} x={x! + Math.cos(a + i) * d * 0.4} y={y! + Math.sin(a + i) * d * 0.34 * ratio} />)}
                  <Sprite cell={pose!} d={d * 1.12} data-flower={isNew ? "new" : "open"} rot={rot} sx={{ ...look.glow, ...once(isNew ? `${swell} .9s cubic-bezier(.3,.8,.3,1) both` : `${open} .6s ${delay} cubic-bezier(.2,.9,.3,1.25) backwards`) }} x={x!} y={y!} />
                  {isNew ? <Sprite cell={MAI_CELL.petal + (i % 3)} d={d * 0.2} sx={once(`${fall} 1s .45s cubic-bezier(.4,.1,.6,1) backwards`)} x={x! - d * 0.4} y={0.93} /> : null}
                </>
              ) : (
                <Sprite cell={MAI_CELL.bigBud} d={d * 1.1} data-flower="bud" rot={i % 2 ? 0.18 : -0.14} x={x!} y={y!} />
              )}
            </Box>
          );
        })}
      </Box> : null}
      <Box sx={look.copy}>
        {phone ? <Box sx={look.spacer} /> : null}
        <GreetingLine font="ny-title-mai" sx={look.greeting} text={greeting} />
        <Typography component="h2" sx={look.title}>{title}</Typography>
        {state === "ready" && total > 0 && !more ? <Typography component="p" sx={look.line}>{done >= total ? "Cả cành đã nở." : "Mỗi bài nộp, thêm một bông mai lớn nở."}</Typography> : null}
        <Typography component="p" sx={look.detail}>
          {next && state === "ready" ? `Tiếp theo: ${next.title}${next.overdue ? " · Quá hạn" : next.dueLabel ? ` · ${next.dueLabel}` : ""}` : detail}
        </Typography>
      </Box>
    </Box>
  );
}
