import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

export const playerViewportClass = "lg:h-[calc(100vh-3.75rem)]";
// Two columns of equal height: question card on the left, 340px question list on the right.
export const playerGridClass = `grid gap-3 lg:grid-cols-[minmax(0,1fr)_340px] lg:grid-rows-[minmax(0,1fr)] lg:items-stretch ${playerViewportClass}`;

export function buildPlayerStyles(isTrainingMode: boolean) {
  const playerCardStyle = {
    backgroundColor: "var(--quiz-player-bg)",
    borderColor: "var(--quiz-canvas-border)",
  };
  const canvasStyle = {
    backgroundColor: "var(--quiz-player-bg)",
    borderColor: "var(--quiz-canvas-border)",
  };
  const headerStyle = {
    background: "var(--quiz-header-bg)",
    color: "var(--quiz-header-text)",
  };
  const accentButtonStyle = {
    backgroundColor: `var(--quiz-accent, ${ergEnterpriseTokens.color.primary})`,
    color: `var(--quiz-accent-contrast, ${ergEnterpriseTokens.color.onPrimary})`,
    boxShadow: ergEnterpriseTokens.shadow.sm,
  };
  const modeBadgeStyle = isTrainingMode
    ? {
        backgroundColor: ergEnterpriseTokens.statusTint.info.bg,
        color: ergEnterpriseTokens.statusTint.info.color,
      }
    : {
        backgroundColor: ergEnterpriseTokens.statusTint.error.bg,
        color: ergEnterpriseTokens.statusTint.error.color,
      };
  return { playerCardStyle, canvasStyle, headerStyle, accentButtonStyle, modeBadgeStyle };
}
