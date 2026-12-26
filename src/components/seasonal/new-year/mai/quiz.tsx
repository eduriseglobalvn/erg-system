/* Homework: each assignment a bud, each answer one more blossom along the progress branch. */
import Box from "@mui/material/Box";
import { keyframes } from "@mui/material/styles";
import Typography from "@mui/material/Typography";

import { MAI_CELL, maiQuiz, maiUrl } from "@/themes/erg-seasonal-new-year-mai";

import { QuizRailFrame } from "../shared/quiz-rail";
import { cardWindow, quizSize } from "../shared/quiz-size";
import type { QuizListProps, QuizPart, QuizRailProps, QuizSceneProps, SeasonTime } from "../types";
import { Layer, once, Sprite } from "./art";

const pop = keyframes`0%{transform:translate(-50%,-50%) scale(.35) rotate(-50deg)}65%{transform:translate(-50%,-50%) scale(1.35) rotate(6deg)}`;
const burst = keyframes`0%{opacity:0;transform:scale(.2) rotate(-70deg)}35%{opacity:1}70%{opacity:1;transform:scale(1.14) rotate(4deg)}`;
const shed = keyframes`70%{opacity:1;transform:scale(1.12) rotate(5deg)}to{opacity:0;transform:scale(1.4)}`;

/** Eight buds at most on the branch, the window ending just past the newest one handed in. */
function Eight({ done, total, fresh, phone, width }: { done: number; total: number; fresh?: number; phone: boolean; width: string }) {
  const { count, start } = cardWindow(done, total);
  return (
    <Box aria-hidden sx={maiQuiz.eight(phone, width)}>
      <Box component={Layer} src={maiUrl("eight")} sx={{ height: "100%", position: "absolute", width: "100%" }} />
      {Array.from({ length: count }, (_, i) => {
        const at = count > 1 ? Math.round((i * 7) / (count - 1)) : 3;
        const x = (44 + (632 * at) / 7) / 720;
        const y = (40 + [6, -5, 4, -7, 3, -4, 7, -6][at]!) / 80;
        const n = start + i + 1;
        return n <= done
          ? <Sprite cell={i % 8} d={0.1} data-flower="open" key={n} rot={((i % 3) - 1) * 0.3} sx={n === fresh ? once(`${pop} .5s .8s backwards`) : undefined} x={x} y={y - 0.03} />
          : <Sprite cell={MAI_CELL.bigBud} d={0.1} data-flower="bud" key={n} rot={i % 2 ? 0.2 : -0.2} x={x} y={y} />;
      })}
    </Box>
  );
}

function Welcome({ season }: QuizSceneProps) {
  const phone = Boolean(season.phone);
  const number = season.station?.after.done;
  return (
    <Box data-testid="ny-welcome" data-time={season.time} sx={{ ...maiQuiz.band(season.time === "evening"), ...quizSize("welcome", phone) }}>
      <Box component={Layer} src={maiUrl("welcome")} sx={{ bottom: 0, height: "100%", position: "absolute", right: 0 }} />
      <Typography component="p" sx={{ ...maiQuiz.say, ...maiQuiz.sayWelcome(phone) }}>
        {number ? <>Nụ số <b>{number}</b> đang chờ bạn.</> : season.name ? `Nụ đang chờ bạn, ${season.name}.` : "Nụ đang chờ bạn."}
      </Typography>
    </Box>
  );
}

/** The closed bud falls open into the popup's big blossom. */
function Blossom() {
  return (
    <Box aria-hidden sx={{ aspectRatio: "1", height: "78%", left: "50%", ml: "-27%", position: "absolute", top: "0", transform: "translateX(0)", "@media (min-width:600px)": { ml: 0, transform: "translateX(-50%)" }, "& img": { height: "100%", left: 0, position: "absolute", top: 0, width: "100%" } }}>
      <Box sx={{ height: "100%", ...once(`${burst} .64s .36s ease-out backwards`) }}>
        {["sepals", "petal-0", "petal-1", "petal-2", "petal-3", "petal-4", "center"].map((name) => <Layer key={name} src={maiUrl(`popup-${name}`)} />)}
      </Box>
      <Box sx={{ inset: 0, opacity: 0, position: "absolute", "& img": { objectFit: "contain" }, ...once(`${shed} .44s both`) }}>
        <Layer src={maiUrl("popup-bud")} />
      </Box>
    </Box>
  );
}

function Arrival({ season }: QuizSceneProps) {
  const phone = Boolean(season.phone);
  const eve = season.time === "evening";
  const sx = { ...maiQuiz.band(eve), ...quizSize("arrival", phone) };
  const say = { ...maiQuiz.say, ...maiQuiz.sayArrival(phone) };
  if (!season.station) {
    return (
      <Box data-testid="ny-arrival" data-time={season.time} sx={sx}>
        <Blossom />
        <Typography component="p" role="status" sx={say}>Đã nộp bài</Typography>
      </Box>
    );
  }
  const { before, after } = season.station;
  const count = `${after.done}/${after.total}`;
  return (
    <Box data-testid="ny-arrival" data-time={season.time} sx={sx}>
      <Blossom />
      <Eight done={after.done} fresh={after.done > before.done ? after.done : undefined} phone={phone} total={after.total} width={phone ? "100%" : "82%"} />
      <Typography component="p" role="status" sx={say}>{`Đã nở ${count} nụ${after.more ? " gần nhất" : ""}`}</Typography>
    </Box>
  );
}

/** Ten places (five on a phone once past ten questions), filled in proportion. */
export function railSlots(answered: number, total: number, phone: boolean) {
  const slots = phone && total > 10 ? 5 : Math.min(10, total);
  return { slots, open: total ? Math.round((answered / total) * slots) : 0 };
}

function Rail({ answered, total, phone }: QuizRailProps) {
  const { slots, open } = railSlots(answered, total, phone);
  return (
    <QuizRailFrame answered={answered} sx={maiQuiz.rail(phone)} total={total}>
      <Box aria-hidden sx={maiQuiz.track}>
        {Array.from({ length: slots }, (_, i) => {
          const at = { left: `${((i + 0.5) * 100) / slots}%`, position: "absolute", top: "50%", transform: "translate(-50%,-50%)", width: `min(48px, ${115 / slots}%)` } as const;
          return i < open
            ? <Sprite cell={i % 8} d={0} data-flower="open" key={i} sx={{ ...at, ...(i === open - 1 ? once(`${pop} .34s ease-out`) : null) }} x={0} y={0} />
            : <Sprite cell={MAI_CELL.bigBud} d={0} data-flower="bud" key={i} sx={at} x={0} y={0} />;
        })}
      </Box>
      <Typography component="b" sx={maiQuiz.count}>{`${answered}/${total} câu`}</Typography>
    </QuizRailFrame>
  );
}

function ListBand({ done, total, more, phone, time }: QuizListProps) {
  return (
    <Box data-testid="ny-list-band" data-time={time} sx={{ ...maiQuiz.band(time === "evening"), ...quizSize("list", phone) }}>
      <Typography component="p" sx={{ ...maiQuiz.say, ...maiQuiz.sayList(phone) }}>
        Bạn đã nộp <b>{`${done}/${total}`}</b>{` bài${more ? " gần nhất" : ""}`}
      </Typography>
      <Eight done={done} phone={phone} total={total} width={phone ? (more ? "40%" : "54%") : "68%"} />
    </Box>
  );
}

const Ground = ({ phone }: { time: SeasonTime; phone: boolean }) => (phone ? null : <Box aria-hidden data-testid="ny-ground" sx={maiQuiz.ground} />);

const quiz: QuizPart = { Welcome, Arrival, Rail, ListBand, Ground };

export default quiz;
