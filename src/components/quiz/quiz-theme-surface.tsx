import Box, { type BoxProps } from "@mui/material/Box";
import type { CSSProperties } from "react";

import { getQuizThemeStyle, resolveQuizTheme } from "@/domain/quiz/quiz-themes";
import type { Quiz, Theme } from "@/domain/quiz/types";

type QuizThemeLike = {
  themeId?: string;
  theme?: Partial<Theme> | null;
};

// Remaining BoxProps (sx, and the plain-CSS hook class callers pass) go straight to the Box.
export function QuizThemeSurface({
  quiz,
  style,
  children,
  ...boxProps
}: Omit<BoxProps, "style"> & {
  quiz: Pick<Quiz, "themeId" | "theme"> | QuizThemeLike;
  style?: CSSProperties;
}) {
  const resolvedTheme = resolveQuizTheme(quiz.themeId, quiz.theme);

  return (
    <Box {...boxProps} style={{ ...getQuizThemeStyle(resolvedTheme), ...style }}>
      {children}
    </Box>
  );
}
