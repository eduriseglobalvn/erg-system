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
import { eggArt, petLine, petMood, petName, speciesName, viNumber, warmthText, type PetClip } from "@/features/elearning/student-pet/pet-model";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";
import { ergPetShopTokens as shop } from "@/themes/erg-pet-shop-tokens";

type Props = {
  pet: StudentPet;
  wallet: StudentWallet;
  /** What the PET wears here: its outfit, with the item being tried on. */
  worn: readonly string[];
  /** The second PET on the screen, beside the companion. */
  buddy: { species: string; stage: number } | null;
  /** Before the hatch a sample PET shows the item being tried on. */
  sample: { species: string; stage: number } | null;
  /** The gesture to play for a moment (fed, dressed). */
  clip?: PetClip;
  /** compact: the PET's shelf is not open, so only the name and the wallet stay. */
  compact: boolean;
  mobile: boolean;
  /** The PET says how it feels. */
  talking: boolean;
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

/** Sky, sun or moon, clouds and hills; drawn, so it stays sharp and weighs nothing. */
function Scenery({ night, hills }: { night: boolean; hills: boolean }) {
  const paint = night ? shop.scene.night : shop.scene.day;
  return (
    <Box aria-hidden sx={{ position: "absolute", inset: 0, background: paint.sky }}>
      {night ? <Box sx={{ position: "absolute", inset: 0, background: shop.stars }} /> : null}
      {hills ? <Box component="svg" viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice" sx={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
        <circle cx="284" cy="104" r="34" fill={paint.orbGlow} />
        <circle cx="284" cy="104" r="22" fill={paint.orb} />
        <g fill={paint.cloud}>
          <path d="M40 118a16 16 0 0 1 18-15 22 22 0 0 1 41-4 16 16 0 0 1 22 19z" />
          <path d="M286 146a11 11 0 0 1 13-11 16 16 0 0 1 30-2 12 12 0 0 1 16 13z" />
        </g>
        <path d="M-40 236C40 176 120 186 190 220S350 170 440 214V320H-40z" fill={paint.far} />
        <path d="M-40 256C50 214 140 226 220 246S360 212 440 238V320H-40z" fill={paint.near} />
        <path d="M-40 276C80 252 180 262 260 268S380 252 440 262V320H-40z" fill={paint.front} />
      </Box> : null}
    </Box>
  );
}

/** The PET's place on top of every shelf: the PET large on its stand (tap it and it answers with a gesture), its name, the wallet and today's coins. */
export function PetShopStage({ pet, wallet, worn, buddy, sample, clip, compact, mobile, talking, onHistory, onDoAssignments, footer }: Props) {
  const [tapped, setTapped] = useState<PetClip | null>(null);
  const taps = useRef(0);
  useEffect(() => {
    if (!tapped) return;
    const timer = window.setTimeout(() => setTapped(null), TAP_MS);
    return () => window.clearTimeout(timer);
  }, [tapped]);
  const grown = pet.hatched && Boolean(pet.species);
  const mood = petMood(pet);
  const night = grown && (mood === "sleepy" || mood === "asleep");
  const pair = grown && !sample && buddy !== null;
  const size = pair ? (mobile ? 204 : 248) : mobile ? 232 : 312;
  const buddySize = Math.round(size * 0.82);
  // An egg fills its frame, and its painted shadow has to land on the stand.
  const eggSize = Math.round(size * 0.78);
  const title = grown ? petName(pet) : pet.hatched ? "Trứng đã nở" : "Trứng đang ấp";
  const under = grown ? (pet.name ? `${speciesName(pet.species)} · cấp ${pet.stage}` : `Cấp ${pet.stage}`) : pet.hatched ? "Hãy chọn thú của bạn" : `Ấm ${warmthText(pet)}`;
  const figure = sample
    ? <PetFigure hatched species={sample.species} stage={sample.stage} size={size} worn={worn} clip={clip} />
    : <PetFigure hatched={pet.hatched} species={pet.species} stage={pet.stage} size={grown ? size : eggSize} mood={mood} worn={worn} clip={clip ?? tapped ?? undefined} egg={eggArt(pet)} />;
  return (
    <Box sx={{ borderRadius: `${tokens.radius.shell}px`, border: "1px solid", borderColor: "divider", bgcolor: "background.paper", overflow: "hidden", boxShadow: tokens.shadow.sm }}>
      <Box sx={{ position: "relative", height: compact ? 72 : mobile ? 276 : 400, overflow: "hidden", isolation: "isolate" }}>
        <Scenery night={night} hills={!compact} />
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
            <Box aria-hidden sx={{ position: "absolute", bottom: 0, width: size * 0.74, height: size * 0.2, borderRadius: "50%", background: shop.stageSide }} />
            <Box aria-hidden sx={{ position: "absolute", bottom: size * 0.045, width: size * 0.74, height: size * 0.19, borderRadius: "50%", background: shop.stageTop }} />
            {grown && !sample ? (
              <ButtonBase disableRipple aria-label={`Chơi với ${petName(pet)}`} onClick={() => setTapped(TAP_CLIPS[taps.current++ % TAP_CLIPS.length])} sx={{ position: "relative", borderRadius: "50%" }}>{figure}</ButtonBase>
            ) : <Box sx={{ position: "relative", mb: sample ? 0 : `${Math.round(size * 0.1)}px` }}>{figure}</Box>}
            </Box>
            {pair ? (
              <Box sx={{ position: "relative", display: "grid", justifyItems: "center", width: buddySize, mb: `${size * 0.1}px` }}>
                <Box aria-hidden sx={{ position: "absolute", bottom: 0, width: buddySize * 0.7, height: buddySize * 0.2, borderRadius: "50%", background: shop.stageSide }} />
                <Box aria-hidden sx={{ position: "absolute", bottom: buddySize * 0.045, width: buddySize * 0.7, height: buddySize * 0.19, borderRadius: "50%", background: shop.stageTop }} />
                <Box sx={{ position: "relative" }}><PetFigure hatched species={buddy.species} stage={buddy.stage} size={buddySize} mood={night ? "sleepy" : "happy"} /></Box>
              </Box>
            ) : null}
          </Box>
        )}
        {talking && grown && !compact ? (
          <Typography sx={{ position: "absolute", zIndex: 1, top: mobile ? 64 : 76, left: 12, maxWidth: mobile ? 128 : 170, px: 1.5, py: 1, borderRadius: "16px 16px 16px 4px", bgcolor: shop.pill, color: shop.pillInk, boxShadow: shop.pillShadow, ...tokens.type.note }}>{petLine(mood)}</Typography>
        ) : null}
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
