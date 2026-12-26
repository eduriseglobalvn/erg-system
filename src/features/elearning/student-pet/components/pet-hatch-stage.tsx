import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Dialog from "@mui/material/Dialog";
import InputBase from "@mui/material/InputBase";
import Stack from "@mui/material/Stack";
import { alpha } from "@mui/material/styles";
import Typography from "@mui/material/Typography";

import type { StudentPet } from "@/features/elearning/student-pet/api/student-pet-api";
import { EggFigure, PetFigure, STAGE_SCALE } from "@/features/elearning/student-pet/components/pet-art";
import { eggTier, PET_NAME_MAX, petName, speciesName, tierOf, TIER_LABELS, type PetTier } from "@/features/elearning/student-pet/pet-model";
import { usePetSize } from "@/features/elearning/student-pet/use-pet-position";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";
import { ergPetShopTokens as shop } from "@/themes/erg-pet-shop-tokens";

const TAPS = 3;
const SHAKE_MS = 430;
const SPARKS: Record<PetTier, number> = { C: 50, B: 90, A: 140, S: 220 };

type Props = {
  /** Art folder of the egg ("lua_A"); null for an egg without an element. */
  egg: string | null;
  /** The name it already has (a retired species keeps it). */
  name?: string | null;
  title?: string;
  note?: string;
  saving: boolean;
  /** What the server drew; null until the egg is open. */
  pet: Pick<StudentPet, "species" | "name" | "stage"> | null;
  onOpen: (name: string | null) => void;
  onClose: () => void;
};

type Spark = { x: number; y: number; vx: number; vy: number; life: number; fade: number; size: number; color: string };

/** Sparks over the scene: a small burst on every tap, a large one when the PET comes out. Nothing with reduced motion or without a canvas. */
function Sparks({ taps, open, tier }: { taps: number; open: boolean; tier: PetTier }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const sparks = useRef<Spark[]>([]);
  useEffect(() => {
    if (taps === 0 && !open) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const { innerWidth: w, innerHeight: h } = window;
    el.width = w;
    el.height = h;
    const colors = shop.hatch[tier].sparks;
    const force = open ? (tier === "S" ? 1.7 : 1.2) : 0.5;
    for (let i = 0; i < (open ? SPARKS[tier] : 14 * taps); i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (2 + Math.random() * 9) * force;
      sparks.current.push({ x: w / 2, y: h * 0.48, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 2, life: 1, fade: 0.006 + Math.random() * 0.014, size: 2 + Math.random() * 5, color: colors[i % colors.length] });
    }
    let frame = 0;
    const tick = () => {
      ctx.clearRect(0, 0, w, h);
      sparks.current = sparks.current.filter((s) => (s.life -= s.fade) > 0);
      for (const s of sparks.current) {
        s.x += s.vx;
        s.y += s.vy;
        s.vx *= 0.975;
        s.vy = s.vy * 0.975 + 0.05;
        ctx.globalAlpha = s.life;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const r = k % 2 ? s.size * 0.32 : s.size * 1.7;
          ctx.lineTo(s.x + Math.cos((k * Math.PI) / 4) * r, s.y + Math.sin((k * Math.PI) / 4) * r);
        }
        ctx.fill();
      }
      if (sparks.current.length) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [taps, open, tier]);
  return <Box component="canvas" ref={canvas} aria-hidden sx={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }} />;
}

const middle = { position: "absolute", left: "50%", top: "50%" } as const;

/** The full-screen hatch: tap the egg three times, it cracks open and the PET the server drew jumps out in the colours of its rarity. */
export function PetHatchStage({ egg: eggNow, name: nameNow, title = "Trứng nở rồi!", note, saving, pet, onOpen, onClose }: Props) {
  // The egg leaves the student's data the moment it opens, so the stage keeps the one it started with.
  const [egg] = useState(eggNow);
  const [name, setName] = useState(nameNow ?? "");
  const [taps, setTaps] = useState(0);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const eggSize = usePetSize(0.85, 220, 460);
  const petSize = usePetSize(0.98, 280, 620);

  const tier = (pet && tierOf(pet.species)) || eggTier(egg?.split("_")[1] ?? "C");
  const paint = shop.hatch[tier];
  const cracked = taps >= TAPS;
  const tap = () => {
    if (saving || pet || timer.current) return;
    const next = Math.min(TAPS, taps + 1);
    setTaps(next);
    timer.current = window.setTimeout(() => {
      timer.current = 0;
      // After a failed request another tap tries again.
      if (next === TAPS) onOpen(name.trim() || null);
    }, SHAKE_MS);
  };

  return (
    <Dialog
      open
      fullScreen
      onClose={() => { if (!saving) onClose(); }}
      aria-labelledby="pet-hatch-title"
      slotProps={{ paper: { sx: {
        overflow: "hidden",
        color: shop.heroInk,
        borderRadius: 0,
        background: `radial-gradient(90% 70% at 50% 58%, ${paint.mid} 0%, ${paint.deep} 48%, ${shop.hatchNight} 100%)`,
        "@keyframes hatchSpin": { to: { transform: "rotate(360deg)" } },
        "@keyframes hatchBreath": { "50%": { opacity: 0.65 } },
        // Two equal names: switching between them restarts the shake on every tap.
        "@keyframes hatchShake0": { "20%": { transform: "rotate(-9deg) scale(1.05)" }, "45%": { transform: "rotate(8deg) scale(1.08)" }, "70%": { transform: "rotate(-5deg)" } },
        "@keyframes hatchShake1": { "20%": { transform: "rotate(-9deg) scale(1.05)" }, "45%": { transform: "rotate(8deg) scale(1.08)" }, "70%": { transform: "rotate(-5deg)" } },
        "@keyframes hatchFlash": { "0%": { opacity: 0 }, "18%": { opacity: 1 }, "100%": { opacity: 0 } },
        "@keyframes hatchPop": { from: { transform: "scale(0)", opacity: 0 } },
        "@keyframes hatchFade": { from: { opacity: 0 } },
        "@media (prefers-reduced-motion: reduce)": { "& *": { animation: "none !important" } },
      } } }}
    >
      {pet ? (
        <Box aria-hidden sx={{ ...middle, width: "190vmax", height: "190vmax", m: "-95vmax", animation: "hatchSpin 40s linear infinite, hatchFade .7s", background: `repeating-conic-gradient(${alpha(paint.light, 0.34)} 0 5deg, transparent 9deg 18deg)`, WebkitMaskImage: "radial-gradient(closest-side, black 0, transparent 62%)", maskImage: "radial-gradient(closest-side, black 0, transparent 62%)" }} />
      ) : null}
      <Box aria-hidden sx={{ ...middle, width: "min(120vw, 900px)", height: "min(120vw, 900px)", transform: "translate(-50%, -50%)", background: `radial-gradient(closest-side, ${alpha(paint.light, 0.7)}, transparent)`, opacity: 0.35, animation: "hatchBreath 2.4s ease-in-out infinite" }} />
      {/* The scene hangs from one point: the middle of the disc, where the egg and the PET stand. */}
      <Box sx={{ ...middle, top: "68%", width: 0, height: 0 }}>
        <Box aria-hidden sx={{ position: "absolute", left: -petSize * 0.42, top: -petSize * 0.1, width: petSize * 0.84, height: petSize * 0.2, borderRadius: "50%", border: "3px solid", borderColor: paint.light, boxShadow: `0 0 26px ${paint.light}, inset 0 0 26px ${paint.light}`, background: `radial-gradient(closest-side, ${alpha(paint.light, 0.75)}, transparent)`, opacity: 0.75 }} />
        {pet ? (
          <Box sx={{ position: "absolute", width: petSize, height: petSize, left: -petSize / 2, top: -petSize * 0.88, display: "grid", placeItems: "center", transformOrigin: "50% 88%", animation: "hatchPop .75s .15s cubic-bezier(.2,1.6,.4,1) both" }}>
            {/* A new PET is drawn at 70% of its box; here it fills the scene. */}
            <Box sx={{ transform: `scale(${1 / STAGE_SCALE[Math.max(1, Math.min(STAGE_SCALE.length, pet.stage)) - 1]})`, transformOrigin: "50% 88%" }}>
              <PetFigure hatched species={pet.species} stage={pet.stage} size={petSize} motion="happy" />
            </Box>
          </Box>
        ) : (
          <ButtonBase autoFocus disableRipple aria-label={`Chạm vào trứng để mở, còn ${TAPS - taps} lần`} onClick={tap}
            sx={{ position: "absolute", left: -eggSize / 2, top: -eggSize * 0.84, borderRadius: `${tokens.radius.shell}px`, "&:focus-visible": { outline: "3px solid", outlineOffset: 4 } }}>
            <Box sx={{ animation: taps ? `hatchShake${taps % 2} ${SHAKE_MS}ms ${saving ? "infinite" : ""}` : "none" }}><EggFigure egg={egg} size={eggSize} hatching={taps > 0} /></Box>
          </ButtonBase>
        )}
      </Box>
      <Sparks taps={taps} open={pet !== null} tier={tier} />
      {pet ? <Box aria-hidden sx={{ position: "absolute", inset: 0, pointerEvents: "none", opacity: 0, background: `radial-gradient(circle at 50% 48%, white, ${paint.light})`, animation: "hatchFlash .85s ease-out" }} /> : null}

      <Stack aria-live="polite" spacing={1.25} sx={{ position: "absolute", left: 0, right: 0, top: "max(4vh, 20px)", px: 2, alignItems: "center", textAlign: "center" }}>
        {pet ? <Box component="b" sx={{ ...tokens.type.label, px: 2, py: 0.5, borderRadius: `${tokens.radius.chip}px`, color: shop.hatchInk, bgcolor: paint.light, boxShadow: `0 0 30px ${paint.light}` }}>{TIER_LABELS[tier]}</Box> : null}
        <Typography id="pet-hatch-title" variant="h1" component="h2">{pet ? speciesName(pet.species) : title}</Typography>
        {pet ? (pet.name ? <Typography variant="body1">Tên là {petName(pet)}</Typography> : null) : note ? <Typography variant="body2">{note}</Typography> : null}
      </Stack>

      <Stack spacing={1.25} sx={{ position: "absolute", left: 0, right: 0, bottom: "max(3vh, 16px)", px: 2, alignItems: "center" }}>
        {pet ? (
          <Button variant="contained" size="large" autoFocus onClick={onClose} sx={{ minWidth: 200, bgcolor: shop.heroInk, color: shop.hatchInk, "&:hover": { bgcolor: paint.light } }}>Nhận thú</Button>
        ) : (
          <>
            <Typography variant="subtitle1" component="p">{saving ? "Trứng đang nở…" : "Chạm vào trứng để mở!"}</Typography>
            <Stack direction="row" spacing={1} aria-hidden>
              {Array.from({ length: TAPS }, (_, i) => <Box key={i} sx={{ width: 11, height: 11, borderRadius: "50%", bgcolor: i < taps ? paint.light : shop.heroGlassHover }} />)}
            </Stack>
            <InputBase value={name} disabled={saving || cracked} onChange={(e) => setName(e.target.value.slice(0, PET_NAME_MAX))} placeholder="Đặt tên trước (không bắt buộc)" inputProps={{ "aria-label": "Đặt tên cho thú (không bắt buộc)", maxLength: PET_NAME_MAX }}
              sx={{ width: "min(100%, 320px)", px: 2, py: 0.75, color: "inherit", borderRadius: `${tokens.radius.control}px`, border: "1px solid", borderColor: shop.eventGlassEdge, bgcolor: shop.eventDark, "& input": { textAlign: "center" }, "& input::placeholder": { opacity: 0.85 } }} />
            <Button variant="text" disabled={saving} onClick={onClose} sx={{ color: "inherit" }}>Để sau</Button>
          </>
        )}
      </Stack>
    </Dialog>
  );
}
