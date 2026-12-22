import CheckRounded from "@mui/icons-material/CheckRounded";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useEffect, useState, type ReactNode } from "react";

import { NoelScenePicture } from "@/components/seasonal/noel-scene-picture";
import { NoelScriptFont } from "@/components/seasonal/noel-script-font";
import { NoelTrainArt } from "@/components/seasonal/noel-train-art";
import type { QuizSeasonScene, QuizStation } from "@/domain/seasonal/quiz-season";
import { prefersReducedMotion } from "@/lib/platform";
import { NOEL_ART } from "@/themes/erg-seasonal-noel";
import { noelQuizSx as q } from "@/themes/erg-seasonal-noel-quiz";
import { noelTrainSx as s } from "@/themes/erg-seasonal-noel-train";

type Props =
  | { part: "welcome" | "arrival"; season: QuizSeasonScene }
  | { part: "rail"; answered: number; total: number; fallback: ReactNode }
  | { part: "hills"; season: QuizSeasonScene };

// A hand-in rolls the train once; coming back to the result shows it already arrived.
const rolled = new WeakSet<QuizStation>();

function footLine({ after, pending }: QuizStation) {
  if (after.more) return `${pending ? `Đã qua ga ${after.done}. ` : ""}Đoàn tàu đang trên đường tới Ga Noel.`;
  const left = after.total - after.done;
  if (left === 0) return "Đoàn tàu đã tới Ga Noel. Bạn đã nộp hết bài.";
  const next = `Còn ${left} bài nữa là tới Ga Noel.`;
  return pending ? `Đã qua ga ${after.done}. ${next}` : next;
}

function Banner({ season, arrival }: { season: QuizSeasonScene; arrival: boolean }) {
  const { station, time, name } = season;
  const [arrived, setArrived] = useState(() => !arrival || !station?.pending || rolled.has(station) || prefersReducedMotion());
  useEffect(() => {
    if (arrival && station) rolled.add(station);
    if (arrived) return;
    // A beat at the old stop, so the roll is seen.
    const id = setTimeout(() => setArrived(true), 500);
    return () => clearTimeout(id);
  }, [arrival, arrived, station]);
  // Offline the pictures may be missing (not precached): keep the box and the words, drop everything drawn on it.
  const [broken, setBroken] = useState(false);
  const journey = station ? (arrival && arrived ? station.after : station.before) : null;
  const slot = journey && journey.total > 0 ? journey.trainSlot : 3;
  const greeting = name ? `Lên tàu thôi, ${name}!` : "Lên tàu thôi!";

  return (
    <Box data-testid={arrival ? "noel-arrival" : "noel-welcome"} sx={arrival ? q.arrival : undefined}>
      {arrival ? null : (
        <>
          <NoelScriptFont />
          <Box sx={q.greeting(time)}>{greeting}</Box>
        </>
      )}
      <Box aria-hidden onErrorCapture={() => setBroken(true)} sx={q.view(arrival, time)}>
        <Box sx={q.world(arrival)}>
          {broken ? null : (
            <>
              <NoelScenePicture time={time} />
              <Box sx={s.train(slot, arrival && arrived)}>
                <NoelTrainArt rolling={false} time={time} />
              </Box>
              {journey?.stops.map((stop) => (
                <Box component="span" data-done={stop.done} key={stop.number} sx={q.lamp(stop.slot, stop.done, stop.number === journey.done + 1)}>
                  <span>{stop.done ? <CheckRounded fontSize="small" /> : stop.number}</span>
                </Box>
              ))}
            </>
          )}
        </Box>
      </Box>
      {arrival && station ? <Typography role="status" sx={q.foot} variant="subtitle1">{footLine(station)}</Typography> : null}
    </Box>
  );
}

/** Answered questions as the train's way to the station; replaces the plain progress line. */
function Rail({ answered, total, fallback }: { answered: number; total: number; fallback: ReactNode }) {
  const [broken, setBroken] = useState(false);
  if (broken) return fallback;
  const share = total > 0 ? answered / total : 0;
  return (
    <Box aria-label="Số câu đã làm" aria-valuemax={total} aria-valuemin={0} aria-valuenow={answered} onErrorCapture={() => setBroken(true)} role="progressbar" sx={q.rail}>
      <Box sx={q.track}>
        <Box alt="" component="img" src={`${NOEL_ART}station.svg`} sx={q.station} />
        <Box alt="" component="img" data-testid="noel-loco" src={`${NOEL_ART}train.svg`} sx={q.loco(share)} />
      </Box>
    </Box>
  );
}

function Hills({ season }: { season: QuizSeasonScene }) {
  const c = q.hillColors(season.time);
  return (
    <Box aria-hidden component="svg" data-testid="noel-hills" preserveAspectRatio="xMidYMax slice" sx={q.hills} viewBox="0 0 1440 64">
      <path d="M0 36C140 2 300 12 450 32S760 50 940 20s330-6 500 6v38H0Z" fill={c.back} />
      {[70, 104, 330, 612, 640, 1010, 1290, 1322].map((x, i) => <path d="M0 0 9 14H5l8 13H-13l8-13H-9z" fill={c.pine} key={x} transform={`translate(${x} ${i % 2 ? 24 : 16}) scale(${i % 2 ? 0.8 : 1.05})`} />)}
      <path d="M0 54c200-18 400 4 640-4s420-20 800-2v16H0Z" fill={c.front} />
    </Box>
  );
}

export default function QuizNoelArt(props: Props) {
  if (props.part === "rail") return <Rail answered={props.answered} fallback={props.fallback} total={props.total} />;
  if (props.part === "hills") return <Hills season={props.season} />;
  return <Banner arrival={props.part === "arrival"} season={props.season} />;
}
