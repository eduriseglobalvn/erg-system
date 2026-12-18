import Box from "@mui/material/Box";
import InputBase from "@mui/material/InputBase";
import { useState } from "react";

import { clampDuration } from "@/features/games/teacher/room-settings";

/** The play time as a number that can be typed; the value is clamped when the field is left or Enter is pressed. */
export function MinutesInput({ value, onChange, variant }: { value: number; onChange: (minutes: number) => void; variant: "h6" | "h3" }) {
  // null: not being edited, the field shows `value`.
  const [text, setText] = useState<string | null>(null);
  const commit = () => {
    if (text) onChange(clampDuration(Number(text)));
    setText(null);
  };
  return (
    <Box component="span" sx={{ display: "inline-flex", alignItems: "baseline", gap: 0.75, typography: variant }}>
      <InputBase
        value={text ?? String(value)}
        onChange={(event) => setText(event.target.value.replace(/\D/g, "").slice(0, 2))}
        onFocus={(event) => event.target.select()}
        onBlur={commit}
        onKeyDown={(event) => { if (event.key === "Enter") (event.target as HTMLInputElement).blur(); }}
        inputProps={{ inputMode: "numeric", "aria-label": "Số phút chơi", style: { textAlign: "center", padding: 0 } }}
        sx={{ font: "inherit", color: "inherit", width: "2.6ch", borderBottom: "1px dashed currentColor" }}
      />
      <span>phút</span>
    </Box>
  );
}
