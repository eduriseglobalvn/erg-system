import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { PetFigure } from "@/features/elearning/student-pet/components/pet-art";
import { type PetTier, speciesName, TIER_LABELS, YEAR_SPECIES } from "@/features/elearning/student-pet/pet-model";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";

/** only: the other species show but cannot be picked (the first, free choice). */
type Props = { value: string; onChange: (species: string) => void; stage: number; size: number; only?: readonly string[] };

const TIERS: PetTier[] = ["C", "B", "A", "S"];

/** Every species but the Tết ones as one radio group, in rows by rarity; the legendary row is dark so its glow shows. */
export function PetSpeciesPicker({ value, onChange, stage, size, only }: Props) {
  return (
    <Stack role="radiogroup" aria-label="Loài PET" spacing={1.5}>
      {TIERS.map((tier) => {
        const species = YEAR_SPECIES.filter((s) => s.tier === tier);
        const dark = tier === "S";
        return (
          <Stack key={tier} spacing={0.75}>
            <Typography sx={{ ...tokens.type.label, color: "text.secondary", textTransform: "uppercase" }}>{TIER_LABELS[tier]} · {species.length} loài</Typography>
            {only && species.some((s) => !only.includes(s.key)) ? <Typography variant="body2" color="text.secondary">Thú đầu tiên: chọn 1 trong 4 thú {only.map(speciesName).join(", ")}</Typography> : null}
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(3, minmax(0, 1fr))", sm: `repeat(${dark ? 6 : 4}, minmax(0, 1fr))` }, gap: 1 }}>
              {species.map((s) => {
                const selected = s.key === value;
                const locked = only != null && !only.includes(s.key);
                return (
                  <ButtonBase
                    key={s.key}
                    role="radio"
                    aria-checked={selected}
                    disabled={locked}
                    onClick={() => onChange(s.key)}
                    sx={{
                      flexDirection: "column",
                      gap: 0.5,
                      px: 0.5,
                      py: 1,
                      textAlign: "center",
                      opacity: locked ? 0.45 : 1,
                      borderRadius: `${tokens.radius.card}px`,
                      border: "1px solid",
                      borderColor: selected ? "primary.main" : dark ? "text.primary" : "divider",
                      bgcolor: dark ? "text.primary" : selected ? tokens.color.primarySofter : "background.paper",
                      color: dark ? "background.paper" : "text.primary",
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
          </Stack>
        );
      })}
    </Stack>
  );
}
