// The speech bubbles of the PETs that stay home: the player's own in its corner, a rival's over its card.
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useEffect, useState } from "react";

import { answerOf, idleMoment, momentOf, sayOf, type Moment } from "@/features/games/sea/engine/sea-talk";
import type { SeaView } from "@/features/games/sea/engine/sea-view";

const SHOWN_MS = 3400;
/** From one line to the next when nothing happens. */
const IDLE_MS = 8500;
/** After the shell landed. */
const LANDED_MS = 900;
/** After the PET of the shooter came over and teased. */
const ANSWER_MS = 3100;
const WAITS: Partial<Record<Moment, number>> = { miss: LANDED_MS, chest: LANDED_MS, lightning: LANDED_MS, hurt: ANSWER_MS, lost: ANSWER_MS, lostAll: ANSWER_MS };

type Said = { no: number; words: string; wait: number };
type Talk = { /** The player's own PET. */ mine: string | null; rival: { id: string; words: string } | null };

/** `quiet`: something covers the sea; the line waits until it is gone. */
export function usePetTalk(view: SeaView | null, quiet: boolean): Talk {
  const [seen, setSeen] = useState<SeaView | null>(null);
  // Not everybody's PET starts with the same words.
  const [no, setNo] = useState(() => Math.floor(Math.random() * 60));
  const [mine, setMine] = useState<Said | null>(null);
  const [rival, setRival] = useState<(Said & { id: string }) | null>(null);
  const [shown, setShown] = useState({ mine: -1, rival: -1 });

  if (view && view !== seen) {
    setSeen(view);
    const moment = momentOf(seen, view);
    const answer = answerOf(seen, view, no);
    if (moment || answer) setNo(no + 1);
    if (moment) setMine({ no, words: sayOf(moment, no), wait: WAITS[moment] ?? 0 });
    if (answer) setRival({ ...answer, no, wait: ANSWER_MS });
  }

  const idle = view ? idleMoment(view) : null;
  useEffect(() => {
    if (quiet || !mine || !idle) return undefined;
    const timers = [
      setTimeout(() => setShown((now) => ({ ...now, mine: mine.no })), mine.wait),
      setTimeout(() => setShown((now) => ({ ...now, mine: -1 })), mine.wait + SHOWN_MS),
      setTimeout(() => {
        setNo((now) => now + 1);
        setMine({ no: mine.no + 1000, words: sayOf(idle, mine.no + 1), wait: 0 });
      }, mine.wait + IDLE_MS),
    ];
    return () => timers.forEach(clearTimeout);
  }, [mine, quiet, idle]);
  useEffect(() => {
    if (quiet || !rival) return undefined;
    const timers = [setTimeout(() => setShown((now) => ({ ...now, rival: rival.no })), rival.wait), setTimeout(() => setShown((now) => ({ ...now, rival: -1 })), rival.wait + SHOWN_MS)];
    return () => timers.forEach(clearTimeout);
  }, [rival, quiet]);

  return { mine: !quiet && mine && shown.mine === mine.no ? mine.words : null, rival: !quiet && rival && shown.rival === rival.no ? rival : null };
}

/** Over whatever it is put into (which needs a position). For the eyes only: what matters is in the status lines. */
export function PetBubble({ words, end = false }: { words: string; /** Ends at the right edge instead of starting at the left. */ end?: boolean }) {
  return (
    <Typography aria-hidden variant="subtitle2" component="span" sx={{ position: "absolute", bottom: "calc(100% + 10px)", [end ? "right" : "left"]: 8, zIndex: 1, px: 1.5, py: 0.5, borderRadius: "14px", whiteSpace: "nowrap", pointerEvents: "none", color: "rgba(20,30,70,1)", bgcolor: "common.white", boxShadow: "0 4px 12px rgba(8,16,40,.45)", "@media (prefers-reduced-motion: no-preference)": { animation: "sea-bubble 180ms ease-out", "@keyframes sea-bubble": { from: { opacity: 0, transform: "translateY(8px) scale(.9)" } } } }}>
      {words}
      <Box component="span" sx={{ position: "absolute", top: "100%", [end ? "right" : "left"]: 22, border: "7px solid transparent", borderTopColor: "common.white" }} />
    </Typography>
  );
}
