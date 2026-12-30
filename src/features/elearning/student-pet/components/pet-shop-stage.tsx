import { useEffect, useRef, useState, type ReactNode } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import type { StudentPet } from "@/features/elearning/student-pet/api/student-pet-api";
import type { StudentWallet } from "@/features/elearning/student-pet/api/student-wallet-api";
import { PetFigure } from "@/features/elearning/student-pet/components/pet-art";
import { Meter, ShopArt } from "@/features/elearning/student-pet/components/pet-shop-kit";
import { eggArt, petMood, petName, speciesName, tierOf, viNumber, warmthText, type MyPet, type PetClip, type PetTier } from "@/features/elearning/student-pet/pet-model";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";
import { ergPetShopTokens as shop } from "@/themes/erg-pet-shop-tokens";

type Props = {
  pet: StudentPet;
  wallet: StudentWallet;
  /** What the PET wears here: its outfit, with the item being tried on. */
  worn: readonly string[];
  /** Who stands here, two at most: the one being raised (id null) wears its outfit. Empty: the student hid them all. Unused for an egg. */
  cast: readonly MyPet[];
  /** Before the hatch a sample PET shows the item being tried on. */
  sample: { species: string; stage: number } | null;
  /** The gesture to play for a moment (fed, dressed). */
  clip?: PetClip;
  /** compact: the PET's shelf is not open, so only the name and the wallet stay. */
  compact: boolean;
  mobile: boolean;
  onHistory: () => void;
  onDoAssignments: () => void;
  /** Under the scene, in place of today's coins: the item being tried on. */
  footer?: ReactNode;
};

const TAP_CLIPS: readonly PetClip[] = ["wave", "dance", "clap", "cheer", "shy", "bow"];
const TAP_MS = 2400;

/** Counts the shown xu to the new balance (0.6 s); jumps straight there under reduced motion. */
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

const pill = { display: "inline-flex", alignItems: "center", gap: 0.5, height: 36, pl: 0.5, pr: 1.25, borderRadius: `${tokens.radius.chip}px`, bgcolor: shop.pill, color: shop.pillInk, boxShadow: shop.pillShadow, ...tokens.type.smallStrong } as const;

function Wallet({ wallet, onHistory }: { wallet: StudentWallet; onHistory: () => void }) {
  const coins = useCountTo(wallet.coins);
  return (
    <ButtonBase aria-label={`Lịch sử ví: ${viNumber(wallet.coins)} xu, ${viNumber(wallet.gems)} ngọc`} onClick={onHistory} sx={{ gap: 0.75, borderRadius: `${tokens.radius.chip}px`, flex: "none" }}>
      <Box component="span" sx={{ ...pill, color: shop.coinInk }}><ShopArt name="coin" size={26} />{viNumber(coins)}</Box>
      <Box component="span" sx={pill}><ShopArt name="gem" size={26} />{viNumber(wallet.gems)}</Box>
    </ButtonBase>
  );
}

/** A studio backdrop lit in the PET's rarity colour: a light behind it, a floor and a fine horizon. */
function Backdrop({ tier }: { tier: PetTier }) {
  const light = shop.rarityLight[tier];
  return (
    <Box aria-hidden sx={{ position: "absolute", inset: 0, background: shop.studio.wall }}>
      <Box sx={{ position: "absolute", inset: 0, background: `radial-gradient(52% 58% at 50% 56%, rgba(${light},${shop.studio.glow}), transparent)` }} />
      <Box sx={{ position: "absolute", inset: 0, background: shop.studio.beams }} />
      <Box sx={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "27%", background: shop.studio.floor }} />
      <Box sx={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "27%", background: `radial-gradient(60% 90% at 50% 40%, rgba(${light},${shop.studio.glow * 0.7}), transparent)` }} />
    </Box>
  );
}

/** What a PET stands on: a low plate with a ring of its rarity's light. */
function Plate({ width, tier }: { width: number; tier: PetTier }) {
  const light = shop.rarityLight[tier];
  return (
    <>
      <Box aria-hidden sx={{ position: "absolute", bottom: 0, width, height: width * 0.24, borderRadius: "50%", background: shop.studio.plateSide, boxShadow: `0 0 28px rgba(${light},.45)` }} />
      <Box aria-hidden sx={{ position: "absolute", bottom: width * 0.035, width, height: width * 0.235, borderRadius: "50%", background: shop.studio.plate, border: `2px solid rgba(${light},.95)` }} />
      <Box aria-hidden sx={{ position: "absolute", bottom: width * 0.07, width: width * 0.72, height: width * 0.165, borderRadius: "50%", border: `1px solid rgba(${light},.45)` }} />
    </>
  );
}

/** The PET's place on top of every shelf: the PET large on its stand (tap it and it answers with a gesture), its name, the wallet and today's coins. */
export function PetShopStage({ pet, wallet, worn, cast, sample, clip, compact, mobile, onHistory, onDoAssignments, footer }: Props) {
  const [tapped, setTapped] = useState<PetClip | null>(null);
  const taps = useRef(0);
  useEffect(() => {
    if (!tapped) return;
    const timer = window.setTimeout(() => setTapped(null), TAP_MS);
    return () => window.clearTimeout(timer);
  }, [tapped]);
  const grown = pet.hatched && Boolean(pet.species);
  const mood = petMood(pet);
  const lead = grown ? cast[0] : undefined;
  const buddy = grown ? cast[1] : undefined;
  const raised = lead?.id === null;
  const tier = tierOf(sample?.species ?? lead?.species ?? pet.species) ?? "C";
  const pair = !sample && buddy !== undefined;
  const size = pair ? (mobile ? 204 : 248) : mobile ? 232 : 312;
  const buddySize = Math.round(size * 0.82);
  // An egg fills its frame, and its painted shadow has to land on the stand.
  const eggSize = Math.round(size * 0.78);
  const title = grown ? (lead ? petName(lead) : "Đang ẩn hết PET") : pet.hatched ? "Trứng đã nở" : "Trứng đang ấp";
  const under = grown ? (lead ? (lead.name ? `${speciesName(lead.species)} · cấp ${lead.stage}` : `Cấp ${lead.stage}`) : "Chọn con để hiện ở dưới") : pet.hatched ? "Hãy chọn thú của bạn" : `Ấm ${warmthText(pet)}`;
  const figure = sample
    ? <PetFigure hatched species={sample.species} stage={sample.stage} size={size} worn={worn} clip={clip} />
    : grown && !lead ? <Box sx={{ height: size }} />
    : <PetFigure key={lead?.id} hatched={pet.hatched} species={lead?.species ?? pet.species} stage={lead?.stage ?? pet.stage} size={grown ? size : eggSize} mood={raised || !lead ? mood : "happy"} worn={raised || !lead ? worn : []} clip={clip ?? tapped ?? undefined} egg={eggArt(pet)} />;
  return (
    <Box sx={{ borderRadius: `${tokens.radius.shell}px`, border: "1px solid", borderColor: "divider", bgcolor: "background.paper", overflow: "hidden", boxShadow: tokens.shadow.sm }}>
      <Box sx={{ position: "relative", height: compact ? 72 : mobile ? 276 : 400, overflow: "hidden", isolation: "isolate" }}>
        <Backdrop tier={tier} />
        <Stack direction="row" spacing={1} sx={{ position: "relative", zIndex: 1, p: 1.5, alignItems: "flex-start", justifyContent: "space-between" }}>
          <Box sx={{ minWidth: 0, px: 1.5, py: 0.5, borderRadius: `${tokens.radius.card}px`, bgcolor: shop.pill, color: shop.pillInk, boxShadow: shop.pillShadow }}>
            <Typography component="h1" noWrap sx={{ ...tokens.type.smallStrong, color: "inherit" }}>{title}</Typography>
            <Typography noWrap sx={{ ...tokens.type.micro, color: shop.pillMuted }}>{under}</Typography>
          </Box>
          <Wallet wallet={wallet} onHistory={onHistory} />
        </Stack>
        {compact ? null : (
          <Box sx={{ position: "absolute", left: 0, right: 0, bottom: mobile ? 8 : 22, display: "flex", justifyContent: "center", alignItems: "flex-end" }}>
            <Box sx={{ position: "relative", zIndex: 1, display: "grid", justifyItems: "center", width: size, mr: pair ? `${-size * 0.16}px` : 0 }}>
            <Plate width={size * 0.74} tier={tier} />
            {lead && !sample ? (
              <ButtonBase disableRipple aria-label={`Chơi với ${petName(lead)}`} onClick={() => setTapped(TAP_CLIPS[taps.current++ % TAP_CLIPS.length])} sx={{ position: "relative", borderRadius: "50%" }}>{figure}</ButtonBase>
            ) : <Box sx={{ position: "relative", mb: sample ? 0 : `${Math.round(size * 0.1)}px` }}>{figure}</Box>}
            </Box>
            {pair ? (
              <Box sx={{ position: "relative", display: "grid", justifyItems: "center", width: buddySize, mb: `${size * 0.1}px` }}>
                <Plate width={buddySize * 0.72} tier={tierOf(buddy.species) ?? "C"} />
                <Box sx={{ position: "relative" }}><PetFigure hatched species={buddy.species} stage={buddy.stage} size={buddySize} mood="happy" /></Box>
              </Box>
            ) : null}
          </Box>
        )}
      </Box>
      {footer ?? (compact ? null : (
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", px: 1.75, py: 1.25 }}>
          <Stack spacing={0.5} sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ ...tokens.type.note, color: "text.secondary" }}>Hôm nay <Box component="b" sx={{ color: "text.primary" }}>{wallet.earnedToday}/{wallet.dailyCap} xu</Box> từ bài nộp</Typography>
            <Meter value={wallet.earnedToday} max={wallet.dailyCap} label="Xu hôm nay" tone="coin" height={8} />
          </Stack>
          <Button variant="outlined" size="small" onClick={onDoAssignments} sx={{ flex: "none" }}>Làm bài kiếm xu</Button>
        </Stack>
      ))}
    </Box>
  );
}
