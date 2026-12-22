import { useState, type CSSProperties, type ReactNode } from "react";

import { QuizSeasonArt } from "@/components/quiz/quiz-season-art";
import { useNoelTime } from "@/components/seasonal/use-noel-time";
import type { QuizSeason, QuizSeasonScene } from "@/domain/seasonal/quiz-season";
import { noelQuizSx } from "@/themes/erg-seasonal-noel-quiz";

type Slots = {
  scene?: QuizSeasonScene;
  rail?: (line: ReactNode) => ReactNode;
  ground?: ReactNode;
  arrival?: ReactNode;
  pageStyle?: CSSProperties;
};

/** Turns the optional Christmas decoration into the slots of the player's screens; none of them without it. */
export function usePlayerSeason(season: QuizSeason | undefined, { answered, total, handedIn }: { answered: number; total: number; handedIn: boolean }): Slots {
  const time = useNoelTime();
  // After a hand-in, "Làm lại" starts from the station already reached: a redo never advances the line.
  const [wasHandedIn, setWasHandedIn] = useState(false);
  if (handedIn && !wasHandedIn) setWasHandedIn(true);
  if (!season) return {};

  const reached = wasHandedIn && !handedIn && season.station ? { ...season.station, before: season.station.after, pending: false } : season.station;
  const scene: QuizSeasonScene = { name: season.name, station: reached, time };
  return {
    scene,
    rail: (line) => <QuizSeasonArt answered={answered} fallback={line} part="rail" total={total} />,
    ground: <QuizSeasonArt part="hills" season={scene} />,
    arrival: <QuizSeasonArt part="arrival" season={scene} />,
    ...(time === "evening" ? { pageStyle: { "--quiz-page-bg": noelQuizSx.nightGround } as CSSProperties } : {}),
  };
}
