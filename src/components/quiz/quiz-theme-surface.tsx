import type { CSSProperties, ReactNode } from "react";

import { playerTemplateToSurfaceVars } from "@/components/quiz/player-template-surface";
import { getQuizThemeStyle, resolveQuizTheme } from "@/domain/quiz/quiz-themes";
import type { Quiz, Theme } from "@/domain/quiz/types";
import { ERG_SCHEME_IDS } from "@/themes/erg-color-schemes";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";
import { useActiveErgScheme } from "@/themes/student-theme-store";

const c = ergEnterpriseTokens.color;

// Under a student's own scheme the quiz grounds, text and borders follow that scheme (a white card on "Tối ấm"
// is unreadable); the teacher's accent colours and corners still apply.
const schemeSurfaces: Partial<Theme> = {
  pageBackground: c.surfaceSubtle,
  playerBackground: c.surface,
  canvasBorder: c.border,
  headerBackground: c.primary,
  headerText: c.onPrimary,
  optionText: c.text,
  optionSelectedBackground: c.primarySofter,
  inputBackground: c.surfaceMuted,
  sidebarActiveBackground: c.primary,
  sidebarActiveText: c.onPrimary,
};

type QuizThemeLike = {
  themeId?: string;
  theme?: Partial<Theme> | null;
  playerTemplate?: unknown;
};

export function QuizThemeSurface({
  quiz,
  className = "",
  style,
  children,
}: {
  quiz: Pick<Quiz, "themeId" | "theme" | "playerTemplate"> | QuizThemeLike;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const scheme = useActiveErgScheme();
  // The seasonal looks are not student schemes and are light too: the teacher's own quiz colours stay.
  const studentScheme = scheme !== "light" && (ERG_SCHEME_IDS as readonly string[]).includes(scheme);
  const resolvedTheme = { ...resolveQuizTheme(quiz.themeId, quiz.theme), ...(studentScheme ? schemeSurfaces : {}) };
  // The teacher's player template wins over settings.theme wherever both set the same thing.
  const { "--quiz-page-bg": templatePageBackground, ...templateVars } = playerTemplateToSurfaceVars(quiz.playerTemplate);
  const pageBackground = studentScheme ? undefined : templatePageBackground;

  return (
    <div
      className={className}
      style={{ ...getQuizThemeStyle(resolvedTheme), ...templateVars, ...(pageBackground ? { "--quiz-page-bg": pageBackground, background: pageBackground } : {}), ...style } as CSSProperties}
    >
      {children}
    </div>
  );
}
