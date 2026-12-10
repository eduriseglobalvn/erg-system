import { useState } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { ErgButton, ErgDialog, ErgTextField } from "@/components/erg-mui";
import type { StudentPet } from "@/features/elearning/student-pet/api/student-pet-api";
import { PetFigure } from "@/features/elearning/student-pet/components/pet-art";
import { HATCH_WARMTH, PET_NAME_MAX, STARTER_SPECIES } from "@/features/elearning/student-pet/pet-model";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";

type Props = { open: boolean; pet: StudentPet; saving: boolean; onClose: () => void; onChoose: (species: string, name: string | null) => void };

function hatchSummary(stats: StudentPet["hatchStats"]): string {
  if (!stats) return `Trứng đã đủ ${HATCH_WARMTH} nấc.`;
  const average = stats.averageScore == null ? "" : `, điểm trung bình ${stats.averageScore.toLocaleString("vi-VN")}`;
  const early = stats.early > 0 ? `, ${stats.early} bài nộp sớm` : "";
  return `Bạn đã nộp đúng hạn ${stats.onTime} bài${average}${early}.`;
}

/**
 * Shown once the egg hatches and no species is chosen yet; the choice is final. Also shown to a student whose old species
 * has no 3D counterpart (the backend cleared it): the PET keeps its name, EXP and seeds.
 */
export function PetChooseDialog({ open, pet, saving, onClose, onChoose }: Props) {
  const [species, setSpecies] = useState<string>(STARTER_SPECIES[0].key);
  const [name, setName] = useState(pet.name ?? "");
  const chosen = STARTER_SPECIES.find((s) => s.key === species) ?? STARTER_SPECIES[0];
  // A name or EXP before any choice means the old species was retired, not a fresh hatch.
  const again = Boolean(pet.name) || pet.growth > 0;
  return (
    <ErgDialog
      open={open}
      onClose={onClose}
      title={again ? "PET có hình mới, chọn lại loài nhé" : "Trứng nở rồi!"}
      description={again
        ? "Loài cũ của bạn không còn trong bộ hình mới. Tên, EXP, giai đoạn và hạt giữ nguyên. Chọn rồi thì không đổi được."
        : `${hatchSummary(pet.hatchStats)} Chọn bạn đồng hành, chọn rồi thì không đổi được.`}
      actions={<ErgButton loading={saving} onClick={() => onChoose(species, name.trim() || null)}>Chọn {chosen.name.toLowerCase()}</ErgButton>}
    >
      <Box role="radiogroup" aria-label="Loài PET" sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(3, minmax(0, 1fr))", sm: "repeat(4, minmax(0, 1fr))" }, gap: 1 }}>
        {STARTER_SPECIES.map((s) => {
          const selected = s.key === species;
          return (
            <ButtonBase
              key={s.key}
              role="radio"
              aria-checked={selected}
              onClick={() => setSpecies(s.key)}
              sx={{
                flexDirection: "column",
                gap: 0.5,
                py: 1,
                borderRadius: `${tokens.radius.card}px`,
                border: "1px solid",
                borderColor: selected ? "primary.main" : "divider",
                bgcolor: selected ? tokens.color.primarySofter : "background.paper",
                boxShadow: selected ? tokens.shadow.focus : "none",
              }}
            >
              <PetFigure hatched species={s.key} stage={again ? pet.stage : 1} size={96} />
              <Typography variant="body2" sx={{ fontWeight: selected ? tokens.type.label.fontWeight : undefined }}>{s.name}</Typography>
            </ButtonBase>
          );
        })}
      </Box>
      <Stack sx={{ mt: 2 }}>
        <ErgTextField
          label="Đặt tên (không bắt buộc)"
          value={name}
          onChange={(e) => setName(e.target.value.slice(0, PET_NAME_MAX))}
          helperText={`${name.length}/${PET_NAME_MAX} ký tự`}
        />
      </Stack>
    </ErgDialog>
  );
}
