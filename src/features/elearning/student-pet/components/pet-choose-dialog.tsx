import { useState } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { ErgButton, ErgDialog, ErgTextField } from "@/components/erg-mui";
import type { StudentPet } from "@/features/elearning/student-pet/api/student-pet-api";
import { PetFigure } from "@/features/elearning/student-pet/components/pet-art";
import { HATCH_WARMTH, PET_NAME_MAX, PET_SPECIES } from "@/features/elearning/student-pet/pet-model";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";

type Props = { open: boolean; pet: StudentPet; saving: boolean; onClose: () => void; onChoose: (species: string, name: string | null) => void };

function hatchSummary(stats: StudentPet["hatchStats"]): string {
  if (!stats) return `Trứng đã đủ ${HATCH_WARMTH}°.`;
  const average = stats.averageScore == null ? "" : `, điểm trung bình ${stats.averageScore.toLocaleString("vi-VN")}`;
  const early = stats.early > 0 ? `, ${stats.early} bài nộp sớm` : "";
  return `Bạn đã nộp đúng hạn ${stats.onTime} bài${average}${early}.`;
}

/** Shown once the egg hatches and no species is chosen yet (design boards PetHatch / PetChoose). The choice is final. */
export function PetChooseDialog({ open, pet, saving, onClose, onChoose }: Props) {
  const [species, setSpecies] = useState<string>("owl");
  const [name, setName] = useState("");
  const chosen = PET_SPECIES.find((s) => s.key === species) ?? PET_SPECIES[0];
  return (
    <ErgDialog
      open={open}
      onClose={onClose}
      title="Trứng nở rồi!"
      description={`${hatchSummary(pet.hatchStats)} Chọn bạn đồng hành, chọn rồi thì không đổi được.`}
      actions={<ErgButton loading={saving} onClick={() => onChoose(species, name.trim() || null)}>Chọn {chosen.name.toLowerCase()}</ErgButton>}
    >
      <Box role="radiogroup" aria-label="Loài PET" sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(3, minmax(0, 1fr))", sm: "repeat(4, minmax(0, 1fr))" }, gap: 1 }}>
        {PET_SPECIES.map((s) => {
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
              <PetFigure hatched species={s.key} stage={2} size={64} />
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
