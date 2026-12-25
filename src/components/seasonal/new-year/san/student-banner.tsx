/* Student overview: the yard at home. Words on the wall, the tree on the right. */
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { sanArt as C, sanStudent, sanTitleSx } from "@/themes/erg-seasonal-new-year-san";

import { GreetingLine } from "../shared/greeting-line";
import type { StudentBannerProps } from "../types";
import { Doors, Img, lightSx, Petals, TitleFont } from "./art";
import { Tree } from "./student-tree";

/** The approved lines about the cards; anything they cannot truthfully say keeps the caller's words. */
function cardLine({ state, done, total, more, detail }: StudentBannerProps) {
  if (state !== "ready" || total === 0 || more) return detail;
  if (done === 0) return "Nộp bài đầu tiên để treo tấm thiệp đỏ lên cây mai.";
  if (done < total) return `Cây mai đã có ${done} thiệp, còn ${total - done} cành đang chờ.`;
  return `Đủ ${total} thiệp đỏ. Cả nhà ra sân ngắm mai rồi!`;
}

export default function StudentBanner(props: StudentBannerProps) {
  const { time, phone, greeting, title } = props;
  const eve = time === "evening";
  const look = sanStudent(eve, phone);
  return (
    <Box component="section" data-testid="new-year-banner" data-time={time} sx={look.root}>
      <TitleFont />
      <Box sx={look.art}>
        <Box sx={look.bg}>
          <Box aria-hidden component="svg" focusable="false" preserveAspectRatio={`${phone ? "xMinYMax" : "xMidYMax"} slice`} sx={{ display: "block", height: "100%", width: "100%" }} viewBox={phone ? "470 0 730 280" : "0 0 1200 280"}>
            {phone ? <Img height={280} name={`student-ph-${eve ? "eve" : "day"}`} width={730} x={470} /> : <Img height={280} name={`student-${eve ? "eve" : "day"}`} width={1200} />}
            <Box component="polygon" fill={C.light} opacity=".3" points="560,242 686,242 760,280 520,280" sx={lightSx} />
            <Box component="g" sx={look.dim}>
              <Doors h={164} ratio={0.373} w={150} x={548} y={74} />
            </Box>
            <Petals at={[[700, 60], [830, 40], [950, 70], [590, 70]]} />
          </Box>
        </Box>
        <Tree dim={look.dim} done={props.done} items={props.items} phone={phone} prevDone={props.prevDone} sx={look.tree} total={props.total} />
      </Box>
      <Box sx={look.copy}>
        <GreetingLine font="ny-title-san" sx={[sanTitleSx, look.greeting]} text={greeting} />
        <Typography component="h2" sx={look.title}>{title}</Typography>
        <Typography component="p" sx={look.detail}>{cardLine(props)}</Typography>
      </Box>
    </Box>
  );
}
