import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { PetFigure } from "@/features/elearning/student-pet/components/pet-art";
import type { PET_SPECIES } from "@/features/elearning/student-pet/pet-model";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";

type Props = { value: string | null; onChange: (species: string) => void; stage: number; size: number; choices: readonly (typeof PET_SPECIES)[number][] };

/** The species the student may pick, as one radio group: two a row on a phone, so all four are in sight without scrolling. */
export function PetSpeciesPicker({ value, onChange, stage, size, choices }: Props) {
  return (
    <Box role="radiogroup" aria-label="Loài PET" sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(4, minmax(0, 1fr))" }, gap: 1 }}>
      {choices.map((s) => {
        const selected = s.key === value;
        return (
          <ButtonBase
            key={s.key}
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(s.key)}
            sx={{
              flexDirection: "column",
              gap: 0.5,
              px: 0.5,
              py: 1,
              textAlign: "center",
              borderRadius: `${tokens.radius.card}px`,
              border: "1px solid",
              borderColor: selected ? "primary.main" : "divider",
              bgcolor: selected ? tokens.color.primarySofter : "background.paper",
              boxShadow: selected ? tokens.shadow.focus : "none",
              "&.Mui-focusVisible": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: 2 },
            }}
          >
            <PetFigure hatched species={s.key} stage={stage} size={size} view="loop" />
            <Typography variant="body2" sx={{ fontWeight: selected ? tokens.type.label.fontWeight : undefined }}>{s.name}</Typography>
          </ButtonBase>
        );
      })}
    </Box>
  );
}
