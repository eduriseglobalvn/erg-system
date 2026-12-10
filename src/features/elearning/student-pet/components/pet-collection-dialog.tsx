import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { ErgButton, ErgDialog } from "@/components/erg-mui";
import { PetFigure } from "@/features/elearning/student-pet/components/pet-art";
import { HATCH_WARMTH, PET_SPECIES, speciesName, STAGE_BONUS, STAGE_FROM, STAGE_NAMES, STARTER_SPECIES, TIER_LABELS, viNumber } from "@/features/elearning/student-pet/pet-model";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";

type Props = { open: boolean; warmth: number; onClose: () => void; onDoAssignments: () => void };

const STEPS = [
  `Mỗi bài đạt trên 80% làm đầy 1 nấc. Đủ ${HATCH_WARMTH} nấc là nở`,
  `Chọn 1 trong ${STARTER_SPECIES.length} loài bên dưới`,
  "Đặt tên. Chọn rồi không đổi được",
  "Chăm PET lớn qua 6 cấp, cấp càng cao thưởng XP càng nhiều",
];

const grid = (columns: Record<string, string>) => ({ display: "grid", gridTemplateColumns: columns, gap: 1 });
const card = { alignItems: "center", textAlign: "center", p: 1, bgcolor: "background.paper", border: "1px solid", borderColor: "divider", borderRadius: `${tokens.radius.card}px` } as const;

/** Board 06, opened from "Xem các PET" on the egg panel: pick a species on top, see its 6 stages below. */
export function PetCollectionDialog({ open, warmth, onClose, onDoAssignments }: Props) {
  const [species, setSpecies] = useState<string>(STARTER_SPECIES[0].key);
  return (
    <ErgDialog
      open={open}
      onClose={onClose}
      maxWidth="lg"
      title="Trứng của bạn sẽ nở ra PET nào?"
      description="Trứng chưa biết là loài gì: lúc nở, bạn tự chọn."
      actions={(
        <>
          <Button variant="text" onClick={onClose}>Đóng</Button>
          <ErgButton onClick={onDoAssignments}>Làm bài để ấp tiếp · {warmth} / {HATCH_WARMTH} nấc</ErgButton>
        </>
      )}
    >
      <Stack spacing={2}>
        <Box component="ol" sx={{ ...grid({ xs: "1fr", sm: "repeat(4, minmax(0, 1fr))" }), ...card, alignItems: "start", textAlign: "left", m: 0, px: 1.75, listStyle: "none" }}>
          {STEPS.map((text, i) => (
            <Stack component="li" key={text} direction="row" spacing={1} sx={{ alignItems: "center", typography: "body2", color: "text.secondary" }}>
              <Box component="span" sx={{ ...tokens.type.smallStrong, flex: "none", width: 22, height: 22, borderRadius: tokens.radius.chip, bgcolor: "primary.main", color: "primary.contrastText", display: "grid", placeItems: "center" }}>{i + 1}</Box>
              <span>{text}</span>
            </Stack>
          ))}
        </Box>

        <Stack spacing={1}>
          <Stack direction="row" spacing={1.25} sx={{ alignItems: "baseline", flexWrap: "wrap" }}>
            <Typography variant="subtitle2" component="h3">{STARTER_SPECIES.length} loài có thể chọn</Typography>
            <Typography variant="body2" color="text.secondary">
              Bấm vào một loài để xem nó lớn lên thế nào. {PET_SPECIES.length - STARTER_SPECIES.length} loài hiếm hơn sẽ đến từ trứng hiếm sau này.
            </Typography>
          </Stack>
          <Box sx={grid({ xs: "repeat(4, minmax(0, 1fr))", sm: "repeat(4, minmax(0, 1fr))" })}>
            {STARTER_SPECIES.map((s) => {
              const selected = s.key === species;
              return (
                <ButtonBase
                  key={s.key}
                  aria-pressed={selected}
                  onClick={() => setSpecies(s.key)}
                  sx={{
                    ...card,
                    flexDirection: "column",
                    gap: 0.25,
                    px: 0.5,
                    borderColor: selected ? "primary.main" : "divider",
                    bgcolor: selected ? tokens.color.primarySofter : "background.paper",
                    boxShadow: selected ? tokens.shadow.focus : "none",
                    "&.Mui-focusVisible": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: 2 },
                  }}
                >
                  <PetFigure hatched species={s.key} stage={1} size={72} />
                  <Typography variant="body2" sx={{ fontWeight: tokens.type.label.fontWeight, color: selected ? "primary.dark" : "text.primary" }}>{s.name}</Typography>
                  <Typography sx={{ ...tokens.type.small, color: "text.secondary" }}>{TIER_LABELS[s.tier]}</Typography>
                </ButtonBase>
              );
            })}
          </Box>
        </Stack>

        <Stack spacing={1}>
          <Stack direction="row" spacing={1.25} sx={{ alignItems: "baseline", flexWrap: "wrap" }}>
            <Typography variant="subtitle2" component="h3">6 cấp lớn lên của {speciesName(species)}</Typography>
            <Typography variant="body2" color="text.secondary">Loài nào cũng qua đủ 6 cấp và lớn nhanh như nhau.</Typography>
          </Stack>
          <Box aria-live="polite" sx={grid({ xs: "repeat(3, minmax(0, 1fr))", sm: "repeat(6, minmax(0, 1fr))" })}>
            {STAGE_NAMES.map((name, i) => {
              const legend = i === STAGE_NAMES.length - 1;
              return (
                <Stack key={name} spacing={0.375} sx={{ ...card, ...(legend ? { bgcolor: "text.primary", borderColor: "text.primary", color: "common.white" } : null) }}>
                  <PetFigure hatched species={species} stage={i + 1} size={76} />
                  <Typography variant="body2" sx={{ fontWeight: tokens.type.label.fontWeight }}>{i + 1} · {name}</Typography>
                  <Typography sx={{ ...tokens.type.small, color: legend ? "grey.300" : "text.secondary" }}>{i === 0 ? "Ngay khi nở" : `${viNumber(STAGE_FROM[i])} EXP`}</Typography>
                  <Box
                    component="span"
                    sx={{
                      ...tokens.type.smallStrong,
                      px: 1.25,
                      py: 0.25,
                      borderRadius: tokens.radius.chip,
                      bgcolor: legend ? tokens.medal.gold : tokens.color.primarySofter,
                      color: legend ? "common.white" : "primary.dark",
                    }}
                  >
                    +{STAGE_BONUS[i]}% XP
                  </Box>
                </Stack>
              );
            })}
          </Box>
          <Typography variant="body2" color="text.secondary">
            <b>EXP</b>: mỗi bài nộp cộng điểm hệ 10 × 2 (tối đa 20, tính lần nộp đầu). Không bao giờ tụt cấp. Thưởng XP tắt khi PET đói hoặc buồn.
          </Typography>
        </Stack>
      </Stack>
    </ErgDialog>
  );
}
