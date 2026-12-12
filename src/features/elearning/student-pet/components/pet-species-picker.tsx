import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { PetFigure } from "@/features/elearning/student-pet/components/pet-art";
import { PET_SPECIES, type PetTier, TIER_LABELS } from "@/features/elearning/student-pet/pet-model";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";

type Props = { value: string; onChange: (species: string) => void; stage: number; size: number };

const TIERS: PetTier[] = ["C", "B", "A", "S"];

/** The 18 species as one radio group, in rows by rarity; the legendary row is dark so its glow shows. */
export function PetSpeciesPicker({ value, onChange, stage, size }: Props) {
  return (
    <Stack role="radiogroup" aria-label="Loài PET" spacing={1.5}>
      {TIERS.map((tier) => {
        const species = PET_SPECIES.filter((s) => s.tier === tier);
        const dark = tier === "S";
        return (
          <Stack key={tier} spacing={0.75}>
            <Typography sx={{ ...tokens.type.label, color: "text.secondary", textTransform: "uppercase" }}>{TIER_LABELS[tier]} · {species.length} loài</Typography>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(3, minmax(0, 1fr))", sm: `repeat(${dark ? 6 : 4}, minmax(0, 1fr))` }, gap: 1 }}>
              {species.map((s) => {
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
                      borderColor: selected ? "primary.main" : dark ? "text.primary" : "divider",
                      bgcolor: dark ? "text.primary" : selected ? tokens.color.primarySofter : "background.paper",
                      color: dark ? "background.paper" : "text.primary",
                      boxShadow: selected ? tokens.shadow.focus : "none",
                      "&.Mui-focusVisible": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: 2 },
                    }}
                  >
                    <PetFigure hatched species={s.key} stage={stage} size={size} />
                    <Typography variant="body2" sx={{ fontWeight: selected ? tokens.type.label.fontWeight : undefined }}>{s.name}</Typography>
                  </ButtonBase>
                );
              })}
            </Box>
          </Stack>
        );
      })}
    </Stack>
  );
}
