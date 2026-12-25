import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { ErgButton, ErgDialog } from "@/components/erg-mui";
import { PetFigure } from "@/features/elearning/student-pet/components/pet-art";
import { PetSpeciesPicker } from "@/features/elearning/student-pet/components/pet-species-picker";
import { HAND_IN_EXP_MAX, PET_SPECIES, PRACTICE_EXP_PER_DAY, speciesName, STAGE_BONUS, STAGE_FROM, STAGE_UNLOCKS, tierOf, viNumber } from "@/features/elearning/student-pet/pet-model";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";

/** warmth: "12/30 câu đúng". mine: the hatched PET, whose species opens first with its level marked. */
type Props = { open: boolean; warmth: string; mine?: { species: string; stage: number; name: string } | null; onClose: () => void; onDoAssignments: () => void };

const STEPS = [
  "Mỗi câu làm đúng làm trứng ấm thêm. Trứng đầu tiên cần 30 câu đúng là nở",
  "Thú đầu tiên: chọn 1 trong 4 thú Sử thi. Trứng sau nở ra thú theo hệ và độ hiếm của trứng",
  "Đặt tên. Chọn rồi không đổi được",
  "Chăm PET lên 6 cấp, cấp càng cao thưởng XP càng nhiều",
];

const grid = (columns: Record<string, string>) => ({ display: "grid", gridTemplateColumns: columns, gap: 1 });
const card = { alignItems: "center", textAlign: "center", p: 1, bgcolor: "background.paper", border: "1px solid", borderColor: "divider", borderRadius: `${tokens.radius.card}px` } as const;

/** Board 06, opened from "Xem các PET" on the egg panel: pick a species on top, see its 6 levels below. */
export function PetCollectionDialog({ open, warmth, mine, onClose, onDoAssignments }: Props) {
  const [species, setSpecies] = useState<string>(mine?.species ?? PET_SPECIES[0].key);
  return (
    <ErgDialog
      open={open}
      onClose={onClose}
      maxWidth="lg"
      title={mine ? `${mine.name} lên cấp thế nào?` : "Trứng của bạn sẽ nở ra PET nào?"}
      description="Thú đầu tiên bạn chọn trong 4 thú Sử thi, các trứng sau nở ra thú theo hệ và độ hiếm của trứng."
      actions={(
        <>
          <Button variant="text" onClick={onClose}>Đóng</Button>
          <ErgButton onClick={onDoAssignments}>{mine ? "Làm bài để PET lên cấp" : `Làm bài để ấp tiếp · ${warmth}`}</ErgButton>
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
            <Typography variant="subtitle2" component="h3">{PET_SPECIES.length} loài PET</Typography>
            <Typography variant="body2" color="text.secondary">Bấm vào một loài để xem 6 cấp của nó. Thú đầu tiên chọn trong 4 thú Sử thi, các loài khác nở từ trứng ở Cửa hàng.</Typography>
          </Stack>
          <PetSpeciesPicker value={species} onChange={setSpecies} stage={1} size={64} />
        </Stack>

        <Stack spacing={1}>
          <Stack direction="row" spacing={1.25} sx={{ alignItems: "baseline", flexWrap: "wrap" }}>
            <Typography variant="subtitle2" component="h3">6 cấp của {speciesName(species)}</Typography>
            <Typography variant="body2" color="text.secondary">Nở ra là có hình hoàn chỉnh. Lên cấp thì PET to hơn và thưởng XP nhiều hơn; loài nào cũng lên cấp nhanh như nhau.</Typography>
          </Stack>
          <Box aria-live="polite" sx={grid({ xs: "repeat(3, minmax(0, 1fr))", sm: "repeat(6, minmax(0, 1fr))" })}>
            {STAGE_UNLOCKS.map((unlock, i) => {
              const legend = i === STAGE_UNLOCKS.length - 1;
              const here = mine?.species === species && mine.stage === i + 1;
              return (
                <Stack key={STAGE_FROM[i]} spacing={0.375} aria-current={here ? "step" : undefined} sx={{ ...card, ...(legend ? { bgcolor: "text.primary", borderColor: "text.primary", color: "background.paper" } : null), ...(here ? { outline: "2px solid", outlineColor: "primary.main" } : null) }}>
                  <PetFigure hatched species={species} stage={i + 1} size={76} view="poster" />
                  <Typography variant="body2" sx={{ fontWeight: tokens.type.label.fontWeight }}>Cấp {i + 1}</Typography>
                  <Typography sx={{ ...tokens.type.small, color: legend ? "grey.300" : "text.secondary" }}>{(tierOf(species) === "S" && unlock.legendary) || unlock.text}</Typography>
                  <Typography sx={{ ...tokens.type.small, color: legend ? "grey.300" : "text.secondary" }}>{here ? "PET của bạn đang ở đây" : i === 0 ? "Ngay khi nở" : `${viNumber(STAGE_FROM[i])} EXP`}</Typography>
                  <Box
                    component="span"
                    sx={{
                      ...tokens.type.smallStrong,
                      px: 1.25,
                      py: 0.25,
                      borderRadius: tokens.radius.chip,
                      bgcolor: legend ? tokens.medal.gold : tokens.color.primarySofter,
                      color: legend ? "background.paper" : "primary.dark",
                    }}
                  >
                    +{STAGE_BONUS[i]}% XP
                  </Box>
                </Stack>
              );
            })}
          </Box>
          <Typography variant="body2" color="text.secondary">
            <b>EXP</b>: mỗi bài nộp cộng điểm hệ 10 × 2 (tối đa {HAND_IN_EXP_MAX}, tính lần nộp đầu); tự ôn mỗi câu đúng +1, tối đa {PRACTICE_EXP_PER_DAY} mỗi ngày. Không bao giờ tụt cấp. Thưởng XP tắt khi PET đói hoặc buồn. Khi admin tạm đóng PET (mùa thi), PET ẩn đi, trứng không nở, PET không đói; mở lại không bị trừ gì.
          </Typography>
        </Stack>
      </Stack>
    </ErgDialog>
  );
}
