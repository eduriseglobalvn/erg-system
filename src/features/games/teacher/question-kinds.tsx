import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";

import type { GameSource } from "@/features/games/game-types";
import { kindCounts } from "@/features/games/teacher/room-settings";

/** Which kinds of question of the quiz the game plays, named as in the student's homework, and which it leaves out. */
export function QuestionKinds({ source }: { source: GameSource }) {
  return (
    <Box component="ul" aria-label="Các dạng câu" sx={{ m: 0, p: 0, listStyle: "none", display: "flex", flexWrap: "wrap", gap: 0.75 }}>
      {kindCounts(source.playableByKind).map(({ label, count }) => <li key={label}><Chip size="small" color="success" label={`${label}: ${count}`} /></li>)}
      {kindCounts(source.filteredByKind).map(({ label, count }) => <li key={label}><Chip size="small" color="warning" label={`Không chơi được · ${label}: ${count}`} /></li>)}
    </Box>
  );
}
