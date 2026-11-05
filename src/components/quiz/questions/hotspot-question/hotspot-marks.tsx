import Box from "@mui/material/Box";

export function HotspotMarker({ x, y }: { x: number; y: number }) {
  return (
    <Box
      sx={{
        backgroundColor: "var(--quiz-accent-end)",
        border: "3px solid",
        borderColor: "common.white",
        borderRadius: "50%",
        boxShadow: 1,
        height: 20,
        left: `${x * 100}%`,
        position: "absolute",
        top: `${y * 100}%`,
        transform: "translate(-50%, -50%)",
        width: 20,
      }}
    />
  );
}

export function HotspotReviewArea({
  area,
}: {
  area: {
    shape: "rect" | "ellipse" | "polygon";
    x: number;
    y: number;
    width: number;
    height: number;
  };
}) {
  return (
    <Box
      sx={{
        // Tailwind used a 20% tint of --erg-blue.
        backgroundColor: "color-mix(in srgb, var(--erg-blue) 20%, transparent)",
        border: "1px dashed rgba(255,255,255,0.9)",
        borderRadius: area.shape === "ellipse" ? "9999px" : "0.5rem",
        height: `${area.height * 100}%`,
        left: `${area.x * 100}%`,
        position: "absolute",
        top: `${area.y * 100}%`,
        width: `${area.width * 100}%`,
      }}
    />
  );
}
