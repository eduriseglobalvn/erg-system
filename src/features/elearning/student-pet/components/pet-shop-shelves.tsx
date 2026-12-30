import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";

import { ergChipTabsSx } from "@/components/erg-mui";
import { EggFigure } from "@/features/elearning/student-pet/components/pet-art";
import { OwnedTick, PriceButton, RarityChip, ShopArt, type CardAction } from "@/features/elearning/student-pet/components/pet-shop-kit";
import { itemRarity, TIER_EGG, type SHOP_ITEMS, type WearSlot } from "@/features/elearning/student-pet/pet-model";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";
import { ergPetShopTokens as shop } from "@/themes/erg-pet-shop-tokens";

export type ShopShelf = "pet" | "wear" | "eggs" | "pets";
/** mine: only what the student already bought. */
export type SlotFilter = "all" | "mine" | WearSlot;
type ShopItem = (typeof SHOP_ITEMS)[number];

const PetFace = ({ species }: { species: string }) => (
  <Box component="img" src={`${import.meta.env.BASE_URL}pets3d/${species}.webp`} alt="" draggable={false} sx={{ width: 44, height: 44, objectFit: "contain" }} />
);
const FILTERS: { key: SlotFilter; label: string }[] = [
  { key: "all", label: "Tất cả" }, { key: "mine", label: "Của tôi" }, { key: "hat", label: "Mũ" }, { key: "face", label: "Mặt" }, { key: "neck", label: "Cổ" }, { key: "body", label: "Thân" },
];

/** The four shelves, each with its own picture; all of them fit a phone's width. */
export function ShelfTabs({ shelf, species, onShelf }: { shelf: ShopShelf; species: string | null; onShelf: (s: ShopShelf) => void }) {
  const shelves: { key: ShopShelf; label: string; art: ReactNode }[] = [
    { key: "pet", label: "PET của tôi", art: species ? <PetFace species={species} /> : <EggFigure egg={null} size={40} /> },
    { key: "wear", label: "Đồ mặc", art: <ShopArt name="witch" size={40} /> },
    { key: "eggs", label: "Trứng", art: <EggFigure egg={TIER_EGG.A} size={40} /> },
    { key: "pets", label: "Bộ sưu tập", art: <PetFace species="kylan" /> },
  ];
  return (
    <Box role="tablist" aria-label="Kệ của cửa hàng" sx={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: { xs: 0.5, sm: 1 }, p: 0.5, borderRadius: `${tokens.radius.shell}px`, bgcolor: "background.paper", border: "1px solid", borderColor: "divider" }}>
      {shelves.map((s) => {
        const on = shelf === s.key;
        return (
          <ButtonBase key={s.key} role="tab" aria-selected={on} onClick={() => onShelf(s.key)}
            sx={{ flexDirection: { xs: "column", sm: "row" }, gap: { xs: 0.25, sm: 1 }, minHeight: { xs: 74, sm: 60 }, px: 0.5, borderRadius: `${tokens.radius.card}px`, textAlign: "center", ...tokens.type.label,
              bgcolor: on ? "primary.main" : "transparent", color: on ? "primary.contrastText" : "text.secondary", transition: `background-color ${tokens.motion.duration.fast}ms`,
              "& img": { transition: `transform ${tokens.motion.duration.base}ms ${tokens.motion.easing.emphasized}`, transform: on ? "scale(1.12)" : "none" } }}>
            <Box aria-hidden component="span" sx={{ display: "grid", placeItems: "center", width: 44, height: 44 }}>{s.art}</Box>
            {s.label}
          </ButtonBase>
        );
      })}
    </Box>
  );
}

export function SlotTabs({ value, onChange }: { value: SlotFilter; onChange: (v: SlotFilter) => void }) {
  return (
    <Tabs aria-label="Lọc theo chỗ mặc" value={value} onChange={(_, v: SlotFilter) => onChange(v)} variant="scrollable" scrollButtons={false} sx={ergChipTabsSx}>
      {FILTERS.map((f) => <Tab key={f.key} value={f.key} label={f.label} />)}
    </Tabs>
  );
}

export const cardGrid = { display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(auto-fill, minmax(172px, 1fr))" }, gap: 1.5 } as const;

type ItemCardProps = { item: ShopItem; owned: boolean; worn: boolean; trying: boolean; action: CardAction; busy: boolean; onTry: () => void; onAction: () => void };

/** The item by itself on its rarity's colour. The picture tries it on the PET above; the button under it buys, puts on or takes off. */
export function ItemCard({ item, owned, worn, trying, action, busy, onTry, onAction }: ItemCardProps) {
  const rarity = itemRarity(item);
  return (
    <Stack sx={{ borderRadius: `${tokens.radius.card}px`, border: "1px solid", borderColor: trying ? "primary.main" : "divider", outline: trying ? "2px solid" : "none", outlineColor: "primary.main", outlineOffset: -1, bgcolor: "background.paper", overflow: "hidden" }}>
      <ButtonBase aria-label={`Thử ${item.name}`} aria-pressed={trying} onClick={onTry}
        sx={{ position: "relative", height: 132, background: shop.rarity[rarity].tint, "& img": { transition: `transform ${tokens.motion.duration.base}ms ${tokens.motion.easing.emphasized}`, transform: trying ? "scale(1.08)" : "none" }, "@media (hover: hover)": { "&:hover img": { transform: "scale(1.08)" } } }}>
        <ShopArt name={item.key} size={104} />
        <Box component="span" sx={{ position: "absolute", top: 8, left: 8 }}><RarityChip rarity={rarity} /></Box>
        {owned ? <Box component="span" sx={{ position: "absolute", top: 8, right: 8 }}><OwnedTick /></Box> : null}
      </ButtonBase>
      <Stack spacing={1} sx={{ p: 1.25 }}>
        <Stack direction="row" spacing={0.5} sx={{ alignItems: "baseline", justifyContent: "space-between" }}>
          <Typography noWrap variant="subtitle2" component="h3">{item.name}</Typography>
          {worn || owned ? <Typography sx={{ ...tokens.type.micro, color: worn ? "success.main" : "text.secondary", flex: "none" }}>{worn ? "Đang mặc" : "Đã có"}</Typography> : null}
        </Stack>
        <PriceButton price={item} action={action} disabled={busy} onClick={onAction} />
      </Stack>
    </Stack>
  );
}
