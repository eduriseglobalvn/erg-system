import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import type { Climber } from "@/features/games/climb/climb-model";
import { CLIMB_GAME_DISPLAY_NAME, ck } from "@/features/games/climb/climb-tokens";
import { ClimberFigure, CLIMBERS, climberKind } from "@/features/games/climb/climbers";
import { ergEnterpriseTokens as tk } from "@/themes/erg-enterprise-tokens";

type PickScreenProps = {
  playerName: string;
  questionCount: number;
  others: readonly Climber[];
  onStart: (climberId: string) => void;
};

/** Base camp: pick a climber, see who is already here, set off. */
export function PickScreen({ playerName, questionCount, others, onStart }: PickScreenProps) {
  const [picked, setPicked] = useState(CLIMBERS[0].id);
  const kind = climberKind(picked);
  return (
    <Box component="main" aria-label="Chọn nhân vật" sx={{ minHeight: ["100vh", "100dvh"], bgcolor: ck.color.page, display: "flex", justifyContent: "center", p: { xs: 2, md: 4 } }}>
      <Box sx={{ width: "100%", maxWidth: 880, display: "flex", flexDirection: "column", gap: 3 }}>
        <Box>
          <Typography variant="overline" color="text.secondary">{CLIMB_GAME_DISPLAY_NAME} · Trại xuất phát</Typography>
          <Typography variant="h5" component="h1">Chọn bạn leo núi của {playerName}</Typography>
          <Typography variant="body2" color="text.secondary">{questionCount} câu hỏi là {questionCount} bậc. Đúng thì leo một bậc, sai thì câu đó quay lại sau. Cả lớp cùng cắm cờ trên đỉnh.</Typography>
        </Box>
        <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { xs: "1fr", md: "220px 1fr" }, alignItems: "start" }}>
          <Box sx={{ bgcolor: tk.color.surface, border: "1px solid", borderColor: tk.color.border, borderRadius: `${tk.radius.card}px`, p: 3, display: "flex", flexDirection: "column", alignItems: "center", gap: 1 }}>
            <ClimberFigure kindId={picked} mood="happy" size={140} title={kind.name} />
            <Typography variant="h6" component="p">{kind.name}</Typography>
          </Box>
          <Box role="radiogroup" aria-label="Nhân vật" sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "repeat(4, minmax(0, 1fr))" } }}>
            {CLIMBERS.map((option) => {
              const selected = option.id === picked;
              return (
                <ButtonBase
                  key={option.id}
                  role="radio"
                  aria-checked={selected}
                  aria-label={option.name}
                  onClick={() => setPicked(option.id)}
                  sx={{ flexDirection: "column", gap: 0.5, p: 1, minHeight: 44, bgcolor: selected ? tk.color.primarySofter : tk.color.surface, border: "2px solid", borderColor: selected ? tk.color.primary : tk.color.border, borderRadius: `${tk.radius.card}px`, "&.Mui-focusVisible": { outline: `2px solid ${tk.color.primary}`, outlineOffset: 2 } }}
                >
                  <ClimberFigure kindId={option.id} size={64} />
                  <Typography variant="caption" sx={{ display: { xs: "none", sm: "block" } }}>{option.name}</Typography>
                </ButtonBase>
              );
            })}
          </Box>
        </Box>
        <Box sx={{ bgcolor: tk.color.surface, border: "1px solid", borderColor: tk.color.border, borderRadius: `${tk.radius.card}px`, p: 2 }}>
          <Typography variant="subtitle2" component="h2" sx={{ mb: 1 }}>{others.length} bạn đã ở trại</Typography>
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5 }}>
            {others.map((other) => (
              <Box key={other.id} sx={{ display: "flex", flexDirection: "column", alignItems: "center", width: 64 }}>
                <ClimberFigure kindId={other.climberId} size={40} />
                <Typography variant="caption" noWrap sx={{ maxWidth: "100%" }}>{other.name}</Typography>
              </Box>
            ))}
          </Box>
        </Box>
        <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
          <ErgButton size="large" onClick={() => onStart(picked)}>Bắt đầu leo</ErgButton>
        </Box>
      </Box>
    </Box>
  );
}
