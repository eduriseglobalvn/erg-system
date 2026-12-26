/* The homework player at home: the tea table, a line of red cards, patterned floor tiles for progress. */
import Box from "@mui/material/Box";
import { keyframes } from "@mui/material/styles";
import Typography from "@mui/material/Typography";

import { sanArt as C, sanQuiz, sanStill } from "@/themes/erg-seasonal-new-year-san";

import { QuizRailFrame } from "../shared/quiz-rail";
import { cardWindow, quizSize } from "../shared/quiz-size";
import type { QuizListProps, QuizPart, QuizRailProps, QuizSceneProps, SeasonTime } from "../types";
import { hideBroken, src } from "./art";

const arrive = keyframes`0%{opacity:0;transform:translateY(70px) rotate(14deg)}50%{opacity:1;transform:translateY(-6px) rotate(-10deg)}70%{transform:rotate(7deg)}85%{transform:rotate(-3deg)}`;
const lay = keyframes`from{transform:translateY(-10px) scale(1.25);opacity:0}`;

const Flower = () => (
  <svg aria-hidden viewBox="-12 -12 24 24">
    {[0, 72, 144, 216, 288].map((a) => <ellipse cy="-6" fill={C.gold} key={a} rx="4.4" ry="5.8" transform={`rotate(${a})`} />)}
    <circle fill={C.yellowDeep} r="2.8" />
  </svg>
);

/** Eight cards at most, the window ending at the newest one handed in. */
function Garland({ kind, done, before, total, phone, time, caption }: { kind: "list" | "result"; done: number; before: number; total: number; phone: boolean; time: SeasonTime; caption: string }) {
  const { count, start } = cardWindow(done, total);
  return (
    <Box sx={{ ...sanQuiz.garland(time === "evening"), ...quizSize(kind === "list" ? "list" : "arrival", phone) }}>
      <img onError={hideBroken} alt="" src={src(kind === "list" ? "bx-wall" : phone ? "bx-yardph" : "bx-yard")} />
      <Box aria-hidden sx={sanQuiz.line(kind, phone)}>
        {Array.from({ length: count }, (_, i) => {
          const n = start + i + 1;
          const state = n > done ? "waiting" : n > before ? "new" : "done";
          return (
            <Box data-card={state} key={n} sx={{ ...sanQuiz.card(state, kind, phone), ...(state === "new" ? { animation: `${arrive} 1.1s ease-out backwards`, [sanStill]: { animation: "none" } } : null) }}>
              {state === "done" ? <Flower /> : state === "new" ? n : null}
            </Box>
          );
        })}
      </Box>
      <Typography component="p" role={kind === "result" ? "status" : undefined} sx={sanQuiz.caption(phone)}>{caption}</Typography>
    </Box>
  );
}

function Welcome({ season }: QuizSceneProps) {
  const number = season.station?.after.done;
  return (
    <Box data-testid="ny-welcome" data-time={season.time} sx={{ ...sanQuiz.welcome(season.time === "evening"), ...quizSize("welcome", Boolean(season.phone)) }}>
      <img onError={hideBroken} alt={number ? `Bàn trà ngày Tết, tấm thiệp số ${number} còn chờ bạn viết` : ""} src={src("bai-welcome")} />
      {/* The card is painted blank; "slice" crops it exactly like the picture's "cover". */}
      {number ? (
        <svg aria-hidden preserveAspectRatio="xMidYMax slice" viewBox="0 0 1600 430">
          <Box component="text" sx={sanQuiz.welcomeNumber(number > 9)} transform="rotate(-4 734 262)" x={number > 9 ? 740 : 732} y={number > 9 ? 290 : 298}>{number}</Box>
        </svg>
      ) : null}
    </Box>
  );
}

function Arrival({ season }: QuizSceneProps) {
  const phone = Boolean(season.phone);
  if (!season.station) {
    return (
      <Box data-testid="ny-arrival" sx={{ ...sanQuiz.garland(season.time === "evening"), ...quizSize("arrival", phone) }}>
        <img onError={hideBroken} alt="" src={src(phone ? "bx-yardph" : "bx-yard")} />
        <Typography component="p" role="status" sx={sanQuiz.caption(phone)}>Đã nộp bài</Typography>
      </Box>
    );
  }
  const { before, after } = season.station;
  const count = `${after.done}/${after.total} bài${after.more ? " gần nhất" : ""}`;
  const caption = after.done > before.done ? `Thiệp số ${after.done} đã treo lên cành: ${count} đã nộp` : `Đã nộp ${count}`;
  return (
    <Box data-testid="ny-arrival">
      <Garland before={before.done} caption={caption} done={after.done} kind="result" phone={phone} time={season.time} total={after.total} />
    </Box>
  );
}

const Rail = ({ answered, total, phone }: QuizRailProps) => (
  <QuizRailFrame answered={answered} sx={sanQuiz.rail(phone)} total={total}>
    <Box aria-hidden sx={sanQuiz.tiles(total)}>
      {Array.from({ length: total }, (_, i) => <Box key={i} sx={{ ...sanQuiz.tile(i < answered, phone), ...(i === answered - 1 ? { animation: `${lay} .32s cubic-bezier(.2,.9,.3,1.3)`, [sanStill]: { animation: "none" } } : null) }} />)}
    </Box>
    <Typography component="b" sx={sanQuiz.count}>{`${answered}/${total} câu`}</Typography>
  </QuizRailFrame>
);

const ListBand = ({ done, total, more, phone, time }: QuizListProps) => (
  <Box data-testid="ny-list-band">
    <Garland before={done} caption={`Dây thiệp của bạn: ${done}/${total} bài${more ? " gần nhất" : ""} đã nộp`} done={done} kind="list" phone={phone} time={time} total={total} />
  </Box>
);

function Ground({ time, phone }: { time: SeasonTime; phone: boolean }) {
  return (
    <Box aria-hidden data-testid="ny-ground" sx={sanQuiz.ground(time === "evening", phone)}>
      {phone ? null : (
        <>
          <Box alt="" component="img" onError={hideBroken} src={src("bx-cat")} sx={{ left: 32, width: 96 }} />
          <Box alt="" component="img" onError={hideBroken} src={src("bx-pot")} sx={{ right: 28, width: 104 }} />
        </>
      )}
    </Box>
  );
}

const quiz: QuizPart = { Welcome, Arrival, Rail, ListBand, Ground };

export default quiz;
