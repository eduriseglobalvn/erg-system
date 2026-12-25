import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import CheckroomRoundedIcon from "@mui/icons-material/CheckroomRounded";
import CollectionsBookmarkRoundedIcon from "@mui/icons-material/CollectionsBookmarkRounded";
import EggRoundedIcon from "@mui/icons-material/EggRounded";
import Inventory2RoundedIcon from "@mui/icons-material/Inventory2Rounded";
import LockRoundedIcon from "@mui/icons-material/LockRounded";
import PetsRoundedIcon from "@mui/icons-material/PetsRounded";
import RestaurantRoundedIcon from "@mui/icons-material/RestaurantRounded";
import SportsEsportsRoundedIcon from "@mui/icons-material/SportsEsportsRounded";
import type { ReactNode } from "react";

import { ergChipTabsSx } from "@/components/erg-mui";
import { PetFigure } from "@/features/elearning/student-pet/components/pet-art";
import { itemPrice, itemRarity, RARITY_LABELS, SHOP_ITEMS, type WearSlot } from "@/features/elearning/student-pet/pet-model";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";
import { ergPetShopTokens } from "@/themes/erg-pet-shop-tokens";

export type ShopShelf = "wear" | "food" | "eggs" | "closet" | "pets" | "items";
export type SlotFilter = "all" | WearSlot;
type ShopItem = (typeof SHOP_ITEMS)[number];
/** What the card's button does: buy at a price, cannot afford yet, put on, take off. */
export type CardAction = { kind: "buy" } | { kind: "short"; text: string } | { kind: "wear" } | { kind: "unwear" };

const shop = ergPetShopTokens;
const SHELVES: { key: ShopShelf; label: string; icon: ReactNode }[] = [
  { key: "wear", label: "Đồ mặc", icon: <CheckroomRoundedIcon /> },
  { key: "food", label: "Thức ăn", icon: <RestaurantRoundedIcon /> },
  { key: "eggs", label: "Trứng", icon: <EggRoundedIcon /> },
  { key: "closet", label: "Tủ đồ của tôi", icon: <Inventory2RoundedIcon /> },
  { key: "pets", label: "Bộ sưu tập PET", icon: <PetsRoundedIcon /> },
  { key: "items", label: "Bộ sưu tập đồ", icon: <CollectionsBookmarkRoundedIcon /> },
];
// shortcut: a placeholder without an API yet; turn into a shelf when Wayground lands.
const SOON: { label: string; icon: ReactNode }[] = [
  { label: "Dùng ở Wayground", icon: <SportsEsportsRoundedIcon /> },
];
const FILTERS: { key: SlotFilter; label: string }[] = [
  { key: "all", label: "Tất cả" }, { key: "hat", label: "Mũ" }, { key: "face", label: "Mặt" }, { key: "neck", label: "Cổ" }, { key: "body", label: "Thân" },
];

const tile = {
  flex: "none", width: { xs: 112, sm: "auto" }, minHeight: 84, p: 1.5, gap: 0.75, flexDirection: "column", alignItems: "flex-start", justifyContent: "space-between",
  borderRadius: `${tokens.radius.card}px`, border: "1px solid", textAlign: "left", ...tokens.type.smallStrong,
} as const;

export function ShelfTiles({ shelf, onShelf }: { shelf: ShopShelf; onShelf: (s: ShopShelf) => void }) {
  return (
    <Box sx={{ display: { xs: "flex", sm: "grid" }, gridTemplateColumns: "repeat(auto-fill, minmax(136px, 1fr))", gap: 1, overflowX: { xs: "auto", sm: "visible" }, pb: { xs: 0.5, sm: 0 } }}>
      {SHELVES.map((s) => (
        <ButtonBase key={s.key} aria-pressed={shelf === s.key} onClick={() => onShelf(s.key)}
          sx={{ ...tile, bgcolor: shelf === s.key ? "primary.main" : "background.paper", color: shelf === s.key ? "primary.contrastText" : "text.primary", borderColor: shelf === s.key ? "primary.main" : "divider" }}>
          {s.icon}
          {s.label}
        </ButtonBase>
      ))}
      {SOON.map((s) => (
        <Stack key={s.label} aria-disabled sx={{ ...tile, display: "flex", bgcolor: "background.default", color: "text.secondary", borderColor: "divider", borderStyle: "dashed" }}>
          <Stack direction="row" sx={{ width: "100%", justifyContent: "space-between" }}>
            {s.icon}
            <Box component="span" sx={{ ...tokens.type.microStrong, display: "inline-flex", alignItems: "center", gap: 0.25, px: 0.75, borderRadius: `${tokens.radius.chip}px`, bgcolor: "action.hover" }}>
              <LockRoundedIcon fontSize="inherit" />Sắp có
            </Box>
          </Stack>
          {s.label}
        </Stack>
      ))}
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

export const cardGrid = { display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(auto-fill, minmax(180px, 1fr))" }, gap: 1.5 } as const;

/** The card's button: gold coin or blue gem price, a grey "missing" note, or put on / take off once owned. */
export function PriceButton({ price, action, disabled, onClick }: { price: { coins: number; gems: number }; action: CardAction; disabled: boolean; onClick: () => void }) {
  const paint = action.kind === "buy" ? (price.gems > 0 ? shop.gem : shop.coin) : null;
  const label = action.kind === "buy" ? itemPrice(price) : action.kind === "short" ? action.text : action.kind === "wear" ? "Mặc" : "Cởi ra";
  return (
    <ButtonBase onClick={onClick} disabled={disabled || action.kind === "short"}
      sx={{
        width: "100%", py: 0.875, borderRadius: `${tokens.radius.control}px`, ...tokens.type.smallStrong,
        ...(paint
          ? { background: paint.bg, color: paint.ink, boxShadow: `inset 0 -2px 0 ${paint.edge}` }
          : action.kind === "short"
            ? { bgcolor: "action.disabledBackground", color: "text.disabled" }
            : { border: "1px solid", borderColor: action.kind === "wear" ? "primary.main" : "divider", color: action.kind === "wear" ? "primary.main" : "text.primary" }),
        "&.Mui-disabled": action.kind === "short" ? {} : { opacity: 0.6 },
        transition: `transform ${tokens.motion.duration.fast}ms`, "&:active": { transform: "translateY(1px)" },
      }}>
      {label}
    </ButtonBase>
  );
}

type ItemCardProps = { item: ShopItem; model: { species: string; stage: number }; trying: boolean; worn: boolean; action: CardAction; busy: boolean; onTry: () => void; onAction: () => void };

export function ItemCard({ item, model, trying, worn, action, busy, onTry, onAction }: ItemCardProps) {
  const rarity = itemRarity(item);
  const paint = shop.rarity[rarity];
  return (
    <Stack spacing={1} sx={{ p: 1.25, borderRadius: `${tokens.radius.card}px`, border: "2px solid", borderColor: paint.edge, bgcolor: "background.paper" }}>
      <ButtonBase aria-label={`Thử ${item.name}`} aria-pressed={trying} onClick={onTry}
        sx={{ position: "relative", justifyContent: "center", borderRadius: `${tokens.radius.control}px`, background: `radial-gradient(circle at 50% 40%, ${paint.glow}, ${paint.bg})` }}>
        <PetFigure hatched species={model.species} stage={model.stage} size={104} worn={[item.key]} view="still" />
        <Box component="span" sx={{ position: "absolute", top: 6, left: 6, ...tokens.type.microStrong, px: 0.75, borderRadius: `${tokens.radius.chip}px`, bgcolor: paint.edge, color: paint.ink }}>
          {RARITY_LABELS[rarity]}
        </Box>
        {worn || trying ? (
          <Box component="span" sx={{ position: "absolute", top: 6, right: 6, ...tokens.type.microStrong, px: 0.75, borderRadius: `${tokens.radius.chip}px`, bgcolor: worn ? "success.main" : "primary.main", color: "common.white" }}>
            {worn ? "Đang mặc" : "Đang thử"}
          </Box>
        ) : null}
      </ButtonBase>
      <Typography sx={{ ...tokens.type.smallStrong, textAlign: "center" }}>{item.name}</Typography>
      <PriceButton price={item} action={action} disabled={busy} onClick={onAction} />
    </Stack>
  );
}
