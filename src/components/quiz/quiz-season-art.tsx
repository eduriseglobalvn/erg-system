import { Component, type ComponentProps, type ReactNode } from "react";
import Box from "@mui/material/Box";

import { usePart } from "@/components/seasonal/new-year/pack";
import { quizSize } from "@/components/seasonal/new-year/shared/quiz-size";
import Art from "@/components/seasonal/quiz-noel-art";
import { useNoelTime } from "@/components/seasonal/use-noel-time";

/** A drawing that throws leaves `fallback` (the plain player), never an error page. */
class ArtBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

type Props = ComponentProps<typeof Art> & { theme?: "new-year"; phone?: boolean };

/** Today's theme, lazy. A failed chunk does not reload the page (softChunks): the player just stays plain. */
function NewYear(props: Props) {
  const quiz = usePart("quiz");
  const time = useNoelTime();
  if (props.part === "rail") return quiz ? <quiz.Rail answered={props.answered} phone={Boolean(props.phone)} time={time} total={props.total} /> : props.fallback;
  if (quiz === null) return null;
  if (props.part === "hills") return quiz ? <quiz.Ground phone={Boolean(props.season.phone)} time={props.season.time} /> : null;
  const arrival = props.part === "arrival";
  const phone = Boolean(props.season.phone);
  // Holds the drawing's place while it loads.
  if (!quiz) return <Box aria-hidden sx={quizSize(arrival ? "arrival" : "welcome", phone)} />;
  const Banner = arrival ? quiz.Arrival : quiz.Welcome;
  return <Banner season={props.season} />;
}

// The Christmas art is static on purpose: a failed lazy chunk fires vite:preloadError, which reloads the player mid-homework.
export function QuizSeasonArt(props: Props) {
  const theme = props.part === "rail" ? props.theme : props.season.theme;
  return (
    <ArtBoundary fallback={props.part === "rail" ? props.fallback : null}>
      {theme ? <NewYear {...props} /> : <Art {...props} />}
    </ArtBoundary>
  );
}
