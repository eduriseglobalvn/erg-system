import type { ReactNode } from "react";
import Accordion from "@mui/material/Accordion";
import AccordionDetails from "@mui/material/AccordionDetails";
import AccordionSummary from "@mui/material/AccordionSummary";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import HelpOutlineRoundedIcon from "@mui/icons-material/HelpOutlineRounded";

import { itemPrice, RARITY_LABELS, type ItemRarity } from "@/features/elearning/student-pet/pet-model";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";
import { ergPetShopTokens as shop } from "@/themes/erg-pet-shop-tokens";

/** The shop's shared pieces: its pictures, price button, meters and panels. */

export const panel = { p: { xs: 1.75, sm: 2.25 }, borderRadius: `${tokens.radius.card}px`, border: "1px solid", borderColor: "divider", bgcolor: "background.paper" } as const;

/** A picture baked by scripts/pet-art/bake-shop.mjs: "coin", "gem", "seed", "food" or a wearable's key. */
export const ShopArt = ({ name, size, alt = "" }: { name: string; size: number; alt?: string }) => (
  <Box component="img" src={`${import.meta.env.BASE_URL}pets/shop/${name}.webp`} alt={alt} draggable={false} decoding="async" sx={{ display: "block", flex: "none", width: size, height: size, objectFit: "contain" }} />
);

/** What the card's button does: buy at a price, cannot afford yet, put on, take off. */
export type CardAction = { kind: "buy" } | { kind: "short"; text: string } | { kind: "wear" } | { kind: "unwear" };

/** Gold coin or blue gem price; the price stays readable with what is missing under it when the wallet is short; put on / take off once owned. */
export function PriceButton({ price, action, disabled, solid = false, onClick }: { price: { coins: number; gems: number }; action: CardAction; disabled: boolean; /** On a painted card: the "missing" state needs its own white fill. */ solid?: boolean; onClick: () => void }) {
  const paint = price.gems > 0 ? shop.gem : shop.coin;
  const short = action.kind === "short";
  const base = { width: "100%", minHeight: 44, px: 1, borderRadius: `${tokens.radius.control}px`, ...tokens.type.smallStrong, gap: 0.5, transition: `transform ${tokens.motion.duration.fast}ms`, "&:active": { transform: "translateY(1px)" } } as const;
  if (action.kind === "wear" || action.kind === "unwear") {
    const on = action.kind === "unwear";
    return (
      <ButtonBase onClick={onClick} disabled={disabled} sx={{ ...base, border: "1px solid", borderColor: on ? "divider" : "primary.main", color: on ? "text.secondary" : "primary.main", "&.Mui-disabled": { opacity: 0.6 } }}>
        {on ? "Cởi ra" : "Mặc"}
      </ButtonBase>
    );
  }
  return (
    <ButtonBase onClick={onClick} disabled={disabled || short}
      sx={{ ...base, flexDirection: short ? "column" : "row", ...(short ? { gap: 0, bgcolor: solid ? shop.pill : "action.hover", color: solid ? shop.pillMuted : "text.secondary" } : { background: paint.bg, color: paint.ink, boxShadow: `inset 0 -3px 0 ${paint.edge}`, pb: "3px", "&.Mui-disabled": { opacity: 0.6 } }) }}>
      <Stack component="span" direction="row" spacing={0.5} sx={{ alignItems: "center" }}>
        <ShopArt name={price.gems > 0 ? "gem" : "coin"} size={short ? 14 : 20} />
        <span>{itemPrice(price)}</span>
      </Stack>
      {short ? <Box component="span" sx={tokens.type.micro}>{action.text}</Box> : null}
    </ButtonBase>
  );
}

export function RarityChip({ rarity, label = RARITY_LABELS[rarity] }: { rarity: ItemRarity; label?: string }) {
  const paint = shop.rarity[rarity];
  return <Box component="span" sx={{ ...tokens.type.microStrong, display: "inline-block", px: 1, py: 0.25, borderRadius: `${tokens.radius.chip}px`, bgcolor: paint.edge, color: paint.ink, whiteSpace: "nowrap" }}>{label}</Box>;
}

/** The round tick on a picture the student already owns. */
export const OwnedTick = () => (
  <Box aria-hidden component="span" sx={{ display: "grid", placeItems: "center", width: 22, height: 22, borderRadius: "50%", bgcolor: "success.main", color: "common.white" }}><CheckRoundedIcon sx={{ fontSize: tokens.size.iconSm }} /></Box>
);

export function Meter({ value, max = 100, label, tone, height = 12 }: { value: number; max?: number; label: string; tone: keyof typeof shop.meter; height?: number }) {
  const percent = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  return (
    <Box role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} sx={{ width: "100%", height, borderRadius: `${tokens.radius.chip}px`, bgcolor: "divider", overflow: "hidden" }}>
      <Box sx={{ width: `${percent}%`, height: "100%", borderRadius: "inherit", background: shop.meter[tone], transition: `width ${tokens.motion.duration.slow}ms ${tokens.motion.easing.standard}` }} />
    </Box>
  );
}

export const SectionTitle = ({ title, aside }: { title: string; aside?: ReactNode }) => (
  <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "space-between" }}>
    <Typography variant="subtitle1" component="h2">{title}</Typography>
    {aside}
  </Stack>
);

/** The rules, folded away: the screens show the state, this explains the numbers. */
export function HowItWorks({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Accordion disableGutters elevation={0} sx={{ borderRadius: `${tokens.radius.card}px !important`, border: "1px solid", borderColor: "divider", bgcolor: "background.paper", "&::before": { display: "none" } }}>
      <AccordionSummary expandIcon={<ExpandMoreRoundedIcon />} sx={{ minHeight: 48, "& .MuiAccordionSummary-content": { alignItems: "center", gap: 1 } }}>
        <HelpOutlineRoundedIcon fontSize="small" sx={{ color: "text.secondary" }} />
        <Typography sx={tokens.type.smallStrong}>{title}</Typography>
      </AccordionSummary>
      <AccordionDetails sx={{ pt: 0 }}><Stack spacing={1}>{children}</Stack></AccordionDetails>
    </Accordion>
  );
}
