import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import HistoryRoundedIcon from "@mui/icons-material/HistoryRounded";
import DiamondRoundedIcon from "@mui/icons-material/DiamondRounded";

import type { StudentPet } from "@/features/elearning/student-pet/api/student-pet-api";
import type { StudentWallet } from "@/features/elearning/student-pet/api/student-wallet-api";
import { PetFigure } from "@/features/elearning/student-pet/components/pet-art";
import { eggArt, petMood, petName, speciesName, viNumber } from "@/features/elearning/student-pet/pet-model";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";
import { ergPetShopTokens } from "@/themes/erg-pet-shop-tokens";

/** eating: just fed, the PET plays its eat gesture. */
type Props = { pet: StudentPet; wallet: StudentWallet; eating: boolean; mobile: boolean; onHistory: () => void; onDoAssignments: () => void };

const shop = ergPetShopTokens;
const glassButton = {
  gap: 0.75, px: 1.5, py: 0.75, borderRadius: `${tokens.radius.chip}px`, bgcolor: shop.heroGlass, color: shop.heroInk,
  ...tokens.type.smallStrong, transition: `background-color ${tokens.motion.duration.fast}ms`, "&:hover": { bgcolor: shop.heroGlassHover },
} as const;

/** Counts the shown xu down to the new balance after a purchase (0.6 s); jumps straight there under reduced motion. */
function useCountTo(value: number) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = from.current;
    from.current = value;
    if (start === value || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return setShown(value);
    let frame = 0;
    const began = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - began) / 600);
      setShown(Math.round(start + (value - start) * t));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return shown;
}

/** Night-sky header of the shop: the PET on its pedestal (wearing what is being tried on), the xu balance and today's cap. */
export function PetShopHero({ pet, wallet, eating, mobile, onHistory, onDoAssignments }: Props) {
  const coins = useCountTo(wallet.coins);
  const size = mobile ? 150 : 232;
  const daily = Math.min(100, Math.round((wallet.earnedToday / Math.max(1, wallet.dailyCap)) * 100));
  return (
    <Box sx={{ background: shop.hero, color: shop.heroInk, borderRadius: `${tokens.radius.shell}px`, p: { xs: 2, sm: 3 }, overflow: "hidden" }}>
      <Stack direction="row" spacing={{ xs: 1.5, sm: 3 }} sx={{ alignItems: "center" }}>
        <Box sx={{ position: "relative", flex: "none", width: size, height: size }}>
          <Box sx={{ position: "absolute", left: "10%", right: "10%", bottom: "2%", height: "22%", background: shop.pedestal, opacity: 0.85 }} />
          <Box sx={{ position: "relative" }}>
            <PetFigure hatched={pet.hatched} species={pet.species} stage={pet.stage} size={size} mood={petMood(pet)} clip={eating ? "eat" : undefined} worn={wallet.worn} egg={eggArt(pet)} />
          </Box>
        </Box>
        <Stack spacing={1} sx={{ flex: 1, minWidth: 0 }}>
          {pet.hatched && pet.species ? (
            <Box>
              <Typography variant="h6" component="h1" sx={{ overflowWrap: "anywhere" }}>{petName(pet)}</Typography>
              <Typography sx={{ ...tokens.type.small, color: shop.heroMuted }}>{speciesName(pet.species)} · cấp {pet.stage} trên 6</Typography>
            </Box>
          ) : <Typography variant="h6" component="h1">{pet.hatched ? "Trứng đã nở, hãy chọn thú" : "Trứng đang ấp"}</Typography>}
          <Typography sx={{ ...tokens.type.smallStrong, color: shop.heroMuted }}>{pet.hatched && pet.species ? `Ví của ${petName(pet)}` : "Ví của bạn"}</Typography>
          <Stack direction="row" spacing={1} sx={{ alignItems: "baseline", flexWrap: "wrap" }}>
            <Typography component="span" aria-live="polite" sx={{ ...tokens.type.display, color: shop.coinText, textShadow: shop.coinShadow }}>
              {viNumber(coins)}
            </Typography>
            <Typography component="span" sx={tokens.type.label}>xu</Typography>
            <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", px: 1, py: 0.25, borderRadius: `${tokens.radius.chip}px`, bgcolor: shop.heroGlass, ...tokens.type.label }}>
              <DiamondRoundedIcon fontSize="inherit" sx={{ color: shop.gem.edge }} />
              <span>{viNumber(wallet.gems)} ngọc</span>
            </Stack>
          </Stack>
          <Box>
            <Typography sx={{ ...tokens.type.note, color: shop.heroMuted, mb: 0.5 }}>
              Hôm nay {wallet.earnedToday}/{wallet.dailyCap} xu từ bài nộp
            </Typography>
            <Box role="progressbar" aria-label="Xu hôm nay" aria-valuenow={daily} aria-valuemin={0} aria-valuemax={100} sx={{ height: 8, borderRadius: `${tokens.radius.chip}px`, bgcolor: shop.heroGlass, overflow: "hidden" }}>
              <Box sx={{ width: `${daily}%`, height: "100%", background: shop.daily, borderRadius: "inherit" }} />
            </Box>
          </Box>
          <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", rowGap: 1 }}>
            <ButtonBase onClick={onHistory} sx={glassButton}>
              <HistoryRoundedIcon fontSize="inherit" />
              Lịch sử ví
            </ButtonBase>
            <ButtonBase onClick={onDoAssignments} sx={glassButton}>Làm bài để kiếm xu</ButtonBase>
          </Stack>
        </Stack>
      </Stack>
    </Box>
  );
}
