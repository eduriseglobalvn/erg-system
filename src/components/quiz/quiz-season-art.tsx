import { Component, type ComponentProps, type ReactNode } from "react";

import Art from "@/components/seasonal/quiz-noel-art";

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

// Imported statically on purpose: a failed lazy chunk fires vite:preloadError, which reloads the player mid-homework.
export function QuizSeasonArt(props: ComponentProps<typeof Art>) {
  return (
    <ArtBoundary fallback={props.part === "rail" ? props.fallback : null}>
      <Art {...props} />
    </ArtBoundary>
  );
}
