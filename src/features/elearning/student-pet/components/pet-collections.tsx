import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import VisibilityOffRoundedIcon from "@mui/icons-material/VisibilityOffRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import LockRoundedIcon from "@mui/icons-material/LockRounded";

import { ErgButton } from "@/components/erg-mui";
import { PetFigure } from "@/features/elearning/student-pet/components/pet-art";
import { PetPreviewDialog } from "@/features/elearning/student-pet/components/pet-preview-dialog";
import { Row } from "@/features/elearning/student-pet/components/pet-growth";
import { Meter, OwnedTick, panel, RarityChip } from "@/features/elearning/student-pet/components/pet-shop-kit";
import { EGG_ODDS, isTet, petName, PET_SPECIES, PETS_SHOWN, TET_SPECIES, TIER_LABELS, TIER_PAINT, tierOf, tierPaint, YEAR_SPECIES, type MyPet, type PetTier } from "@/features/elearning/student-pet/pet-model";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";

const TIERS: PetTier[] = ["S", "A", "B", "C"];

/** How a species of this tier is got. */
const howToGet = (tier: PetTier, tet = false) =>
  tet ? "Chỉ có trong trứng Tết" : tier === "S" ? "Chỉ có trong trứng ngẫu nhiên" : `Trứng ${TIER_LABELS[tier]} hoặc trứng ngẫu nhiên`;

/** One species' chance in a random (or Tết) egg without an event: the rarity's odds shared evenly, "2,5%". */
const speciesOdds = (tier: PetTier, tet = false) => `${(EGG_ODDS[tier] / (tet ? TET_SPECIES : YEAR_SPECIES).filter((s) => s.tier === tier).length).toLocaleString("vi-VN", { maximumFractionDigits: 2 })}%`;

/**
 * Every species by rarity, the rarest first; tap one to see it move and what each level gives.
 * Above them the PETs the student has, each with its show or hide; its picture opens it, where it can be made the one raised.
 * collected: species ever hatched. pets: `myPets`, two shown at most. The PET being raised is shown at its own level and outfit.
 */
export function PetCollection({ collected, pets, worn, busy, onShow, onRaise }: { collected: readonly string[]; pets: readonly MyPet[]; worn: readonly string[]; busy: boolean; onShow: (id: string | null, shown: boolean) => void; onRaise: (id: string) => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const [near, setNear] = useState<MyPet | null>(null);
  const have = PET_SPECIES.filter((s) => collected.includes(s.key)).length;
  const shown = PET_SPECIES.find((s) => s.key === open);
  const mine = pets.find((p) => p.id === null);
  const own = shown !== undefined && shown.key === mine?.species;
  const onScreen = pets.filter((p) => p.shown).length;
  const full = onScreen >= PETS_SHOWN;
  return (
    <Stack spacing={2.5}>
      {pets.length > 0 ? <Stack spacing={1.25} sx={panel}>
        <Stack direction="row" spacing={1} sx={{ alignItems: "baseline", justifyContent: "space-between" }}>
          <Typography variant="subtitle1" component="h2">PET của bạn</Typography>
          <Typography sx={{ ...tokens.type.smallStrong, color: "primary.main" }}>Đang hiện {onScreen} / {PETS_SHOWN}</Typography>
        </Stack>
        <Typography sx={{ ...tokens.type.small, color: "text.secondary" }}>{full ? `Đã đủ ${PETS_SHOWN} con trên màn hình. Ẩn một con để hiện con khác.` : `Chọn nhiều nhất ${PETS_SHOWN} con để hiện trên màn hình.`} Bấm vào hình để đổi con đang nuôi.</Typography>
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(3, minmax(0, 1fr))", sm: "repeat(auto-fill, minmax(132px, 1fr))" }, gap: { xs: 1, sm: 1.25 } }}>
          {pets.map((p) => (
            <Stack key={p.id ?? "raised"} sx={{ alignItems: "center", gap: 0.5, p: 1, borderRadius: `${tokens.radius.card}px`, border: "2px solid", borderColor: p.shown ? "primary.main" : "divider", background: tierPaint(tierOf(p.species) ?? "C").tint }}>
              <ButtonBase aria-label={`Xem ${petName(p)} của bạn`} onClick={() => setNear(p)} sx={{ width: "100%", flexDirection: "column", borderRadius: `${tokens.radius.control}px` }}>
                <Box sx={{ opacity: p.shown ? 1 : 0.6 }}><PetFigure hatched species={p.species} stage={6} size={84} view="loop" /></Box>
                <Typography noWrap sx={{ ...tokens.type.label, maxWidth: "100%" }}>{petName(p)}</Typography>
                <Typography sx={{ ...tokens.type.micro, color: "text.secondary" }}>{p.id === null ? "Đang nuôi" : `Cấp ${p.stage}`}</Typography>
              </ButtonBase>
              <Button fullWidth variant="outlined" size="small" disabled={busy || (!p.shown && full)} aria-label={`${p.shown ? "Ẩn" : "Hiện"} ${petName(p)}`} startIcon={p.shown ? <VisibilityOffRoundedIcon /> : <VisibilityRoundedIcon />} onClick={() => onShow(p.id, !p.shown)} sx={{ bgcolor: "background.paper" }}>{p.shown ? "Ẩn" : "Hiện"}</Button>
            </Stack>
          ))}
        </Box>
      </Stack> : null}
      <Stack spacing={1.25} sx={panel}>
        <Stack direction="row" spacing={1} sx={{ alignItems: "baseline", justifyContent: "space-between" }}>
          <Typography variant="subtitle1" component="h2">Bộ sưu tập PET</Typography>
          <Typography sx={tokens.type.smallStrong}>Đã có {have} / {PET_SPECIES.length}</Typography>
        </Stack>
        <Meter value={have} max={PET_SPECIES.length} label="PET đã sưu tập" tone="level" />
        <Typography sx={{ ...tokens.type.small, color: "text.secondary" }}>Bấm vào một PET để xem nó cử động. Loài đã nở một lần là ở lại đây mãi.</Typography>
      </Stack>
      {TIERS.map((tier) => {
        const species = PET_SPECIES.filter((s) => s.tier === tier);
        return (
          <Stack key={tier} spacing={1.25}>
            <Stack direction="row" sx={{ alignItems: "center", flexWrap: "wrap", columnGap: 1, rowGap: 0.5 }}>
              <RarityChip rarity={TIER_PAINT[tier]} label={TIER_LABELS[tier]} />
              <Typography sx={tokens.type.smallStrong}>{species.filter((s) => collected.includes(s.key)).length} / {species.length}</Typography>
              <Typography sx={{ ...tokens.type.note, color: "text.secondary" }}>{howToGet(tier)}</Typography>
            </Stack>
            <Box component="ul" sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(3, minmax(0, 1fr))", sm: "repeat(auto-fill, minmax(132px, 1fr))" }, gap: { xs: 1, sm: 1.25 }, m: 0, p: 0, listStyle: "none" }}>
              {species.map((s) => {
                const got = collected.includes(s.key);
                const mineNow = s.key === mine?.species;
                return (
                  <Stack component="li" key={s.key} spacing={0.5}>
                    <ButtonBase aria-label={`Xem ${s.name}, ${TIER_LABELS[tier]}, ${got ? "đã có" : "chưa có"}`} onClick={() => setOpen(s.key)}
                      sx={{ position: "relative", flex: 1, width: "100%", flexDirection: "column", justifyContent: "flex-start", gap: 0.25, p: 1, borderRadius: `${tokens.radius.card}px`, border: "1px solid", borderColor: got ? tierPaint(tier).edge : "divider", background: got ? tierPaint(tier).tint : undefined, bgcolor: got ? undefined : "background.paper", overflow: "hidden" }}>
                      <Box sx={{ opacity: got ? 1 : 0.72 }}><PetFigure hatched species={s.key} stage={6} size={92} view="loop" /></Box>
                      <Typography sx={{ ...tokens.type.label, color: got ? "text.primary" : "text.secondary" }}>{s.name}</Typography>
                      <Typography sx={{ ...tokens.type.micro, color: "text.secondary" }}>{got ? (mineNow ? "Đang nuôi" : "Đã có") : isTet(s.key) ? "Chưa có · trứng Tết" : "Chưa có"}</Typography>
                      <Box component="span" sx={{ position: "absolute", top: 6, right: 6, color: "text.secondary", lineHeight: 0 }}>{got ? <OwnedTick /> : <LockRoundedIcon sx={{ fontSize: tokens.size.iconSm }} />}</Box>
                    </ButtonBase>
                  </Stack>
                );
              })}
            </Box>
          </Stack>
        );
      })}
      {shown ? (
        <PetPreviewDialog key={shown.key} open title={shown.name} species={shown.key} stage={own && mine ? mine.stage : 6} worn={own ? worn : []} onClose={() => setOpen(null)}>
          <Row left="Độ hiếm" right={TIER_LABELS[shown.tier]} strong />
          <Row left="Cách có" right={howToGet(shown.tier, isTet(shown.key))} strong />
          <Row left={isTet(shown.key) ? "Tỷ lệ trong trứng Tết" : "Tỷ lệ trong trứng ngẫu nhiên"} right={speciesOdds(shown.tier, isTet(shown.key))} strong />
          <Row left="Bộ sưu tập" right={collected.includes(shown.key) ? (own ? "Đang nuôi" : "Đã có") : "Chưa có"} strong />
        </PetPreviewDialog>
      ) : null}
      {near ? (
        <PetPreviewDialog key={near.id} open title={petName(near)} species={near.species} stage={near.stage} worn={near.id === null ? worn : []} onClose={() => setNear(null)}
          actions={near.id === null ? undefined : <ErgButton loading={busy} onClick={() => { if (near.id) onRaise(near.id); setNear(null); }}>Nuôi con này</ErgButton>}>
          <Typography sx={{ ...tokens.type.small, color: "text.secondary" }}>{near.id === null ? "Bạn đang nuôi con này: nó nhận EXP, biết đói và thưởng XP." : "Nuôi con này thì nó nhận EXP từ bài bạn nộp. Con đang nuôi giữ nguyên cấp, đổi lại lúc nào cũng được."}</Typography>
        </PetPreviewDialog>
      ) : null}
    </Stack>
  );
}
