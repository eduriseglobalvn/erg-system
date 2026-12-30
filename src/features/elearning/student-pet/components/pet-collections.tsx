import { useState } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { PetFigure } from "@/features/elearning/student-pet/components/pet-art";
import { PetPreviewDialog } from "@/features/elearning/student-pet/components/pet-preview-dialog";
import { Row } from "@/features/elearning/student-pet/components/pet-growth";
import { cardGrid } from "@/features/elearning/student-pet/components/pet-shop-shelves";
import { EGG_ODDS, HAND_IN_EXP_MAX, isTet, PET_SPECIES, PRACTICE_EXP_PER_DAY, TET_SPECIES, TIER_LABELS, YEAR_SPECIES, type ItemRarity, type PetTier } from "@/features/elearning/student-pet/pet-model";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";
import { ergPetShopTokens } from "@/themes/erg-pet-shop-tokens";

const TIERS: PetTier[] = ["S", "A", "B", "C"];
const TIER_PAINT: Record<PetTier, ItemRarity> = { C: "common", B: "rare", A: "epic", S: "legend" };

/** How a species of this tier is got. */
const howToGet = (tier: PetTier, tet = false) =>
  tet ? "Chỉ có trong trứng Tết" : tier === "S" ? "Chỉ có trong trứng ngẫu nhiên" : `Trứng ${TIER_LABELS[tier]} hoặc trứng ngẫu nhiên`;

/** One species' chance in a random (or Tết) egg without an event: the rarity's odds shared evenly, "2,5%". */
const speciesOdds = (tier: PetTier, tet = false) => `${(EGG_ODDS[tier] / (tet ? TET_SPECIES : YEAR_SPECIES).filter((s) => s.tier === tier).length).toLocaleString("vi-VN", { maximumFractionDigits: 2 })}%`;

/**
 * Every species by rarity, the rarest first; tap one to see it move and what each level gives.
 * collected: species ever hatched, kept after a release. mine: the PET being raised, shown at its own level and outfit.
 */
export function PetCollection({ collected, mine, worn }: { collected: readonly string[]; mine: { species: string; stage: number } | null; worn: readonly string[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const have = PET_SPECIES.filter((s) => collected.includes(s.key)).length;
  const shown = PET_SPECIES.find((s) => s.key === open);
  const own = shown?.key === mine?.species;
  return (
    <Stack spacing={2}>
      <Stack direction="row" spacing={1} sx={{ alignItems: "baseline", justifyContent: "space-between" }}>
        <Typography variant="subtitle1" component="h2">Bộ sưu tập PET</Typography>
        <Typography sx={{ ...tokens.type.smallStrong, color: "text.secondary" }}>Đã có {have} / {PET_SPECIES.length}</Typography>
      </Stack>
      <Typography variant="body2" color="text.secondary">
        Bấm vào một loài để xem nó cử động, hiệu ứng và 6 cấp. PET nở ra là có hình hoàn chỉnh; lên cấp thì to hơn và thưởng XP nhiều hơn. Loài nào đã nở một lần là ở lại đây mãi.
      </Typography>
      {TIERS.map((tier) => {
        const species = PET_SPECIES.filter((s) => s.tier === tier);
        const paint = ergPetShopTokens.rarity[TIER_PAINT[tier]];
        return (
          <Stack key={tier} spacing={1}>
            <Typography sx={{ ...tokens.type.label, color: "text.secondary", textTransform: "uppercase" }}>
              {TIER_LABELS[tier]} · đã có {species.filter((s) => collected.includes(s.key)).length} / {species.length} · {howToGet(tier)} (mỗi loài {speciesOdds(tier)})
            </Typography>
            <Box component="ul" sx={{ ...cardGrid, m: 0, p: 0, listStyle: "none" }}>
              {species.map((s) => {
                const got = collected.includes(s.key);
                return (
                  <Box component="li" key={s.key}>
                    <ButtonBase aria-label={`Xem ${s.name}, ${TIER_LABELS[tier]}, ${got ? "đã có" : "chưa có"}`} onClick={() => setOpen(s.key)}
                      sx={{ width: "100%", flexDirection: "column", gap: 0.5, p: 1.25, borderRadius: `${tokens.radius.card}px`, border: "2px solid", borderColor: paint.edge, bgcolor: "background.paper" }}>
                      <Box sx={{ width: "100%", display: "grid", placeItems: "center", borderRadius: `${tokens.radius.control}px`, background: `radial-gradient(circle at 50% 40%, ${paint.glow}, ${paint.bg})`, opacity: got ? 1 : 0.55 }}>
                        <PetFigure hatched species={s.key} stage={6} size={120} view="loop" />
                      </Box>
                      <Typography sx={tokens.type.smallStrong}>{s.name}</Typography>
                      <Typography sx={{ ...tokens.type.small, color: got ? "success.main" : "text.secondary" }}>{got ? (s.key === mine?.species ? "Đang nuôi" : "Đã có") : isTet(s.key) ? "Chưa có · trứng Tết" : "Chưa có"}</Typography>
                    </ButtonBase>
                  </Box>
                );
              })}
            </Box>
          </Stack>
        );
      })}
      <Typography variant="body2" color="text.secondary">
        EXP: mỗi bài nộp cộng điểm hệ 10 × 2 (tối đa {HAND_IN_EXP_MAX}, tính lần nộp đầu); tự ôn mỗi câu đúng +1, tối đa {PRACTICE_EXP_PER_DAY} mỗi ngày. Không bao giờ tụt cấp. Thưởng XP tắt khi PET đói hoặc buồn.
      </Typography>
      {shown ? (
        <PetPreviewDialog key={shown.key} open title={shown.name} species={shown.key} stage={own && mine ? mine.stage : 6} worn={own ? worn : []} onClose={() => setOpen(null)}>
          <Row left="Độ hiếm" right={TIER_LABELS[shown.tier]} strong />
          <Row left="Cách có" right={howToGet(shown.tier, isTet(shown.key))} strong />
          <Row left={isTet(shown.key) ? "Tỷ lệ trong trứng Tết" : "Tỷ lệ trong trứng ngẫu nhiên"} right={speciesOdds(shown.tier, isTet(shown.key))} strong />
          <Row left="Bộ sưu tập" right={collected.includes(shown.key) ? (own ? "Đang nuôi" : "Đã có") : "Chưa có"} strong />
        </PetPreviewDialog>
      ) : null}
    </Stack>
  );
}
