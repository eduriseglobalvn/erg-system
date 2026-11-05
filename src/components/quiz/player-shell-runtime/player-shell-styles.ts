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
    backgroundColor: "#000088",
    boxShadow: "0 10px 24px rgba(0,0,136,0.18)",
  };
  const secondaryButtonStyle = {
    borderColor: "rgba(0,0,136,0.18)",
    backgroundColor: "rgba(255,255,255,0.72)",
    color: "#000088",
  };
  const modeBadgeStyle = isTrainingMode
    ? {
        backgroundColor: "rgba(0,0,136,0.08)",
        color: "#000088",
      }
    : {
        backgroundColor: "rgba(232,40,40,0.10)",
        color: "#b91c1c",
      };
  return { playerCardStyle, canvasStyle, headerStyle, accentButtonStyle, secondaryButtonStyle, modeBadgeStyle };
}
