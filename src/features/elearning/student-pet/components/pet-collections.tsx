import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { PetFigure } from "@/features/elearning/student-pet/components/pet-art";
import { cardGrid } from "@/features/elearning/student-pet/components/pet-shop-shelves";
import { FIRST_PICK_TIER, itemPrice, PET_SPECIES, SHOP_ITEMS, SLOT_LABELS, TIER_LABELS, type PetTier } from "@/features/elearning/student-pet/pet-model";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";

const card = { alignItems: "center", textAlign: "center", p: 1.25, borderRadius: `${tokens.radius.card}px`, border: "1px solid", borderColor: "divider", bgcolor: "background.paper" } as const;
// A species or item not owned yet shows as a dark shape.
const shadow = { filter: "brightness(0)", opacity: 0.25 } as const;

/** How a species of this tier is got. */
const howToGet = (tier: PetTier) =>
  tier === "S" ? "Trứng ngẫu nhiên, 2%" : tier === FIRST_PICK_TIER ? "Thú đầu tiên hoặc Trứng Sử thi" : `Trứng ${TIER_LABELS[tier]} hoặc trứng ngẫu nhiên`;

const Head = ({ title, have, of }: { title: string; have: number; of: number }) => (
  <Stack direction="row" spacing={1} sx={{ alignItems: "baseline", justifyContent: "space-between" }}>
    <Typography variant="subtitle1" component="h2">{title}</Typography>
    <Typography sx={{ ...tokens.type.smallStrong, color: "text.secondary" }}>Đã có {have} / {of}</Typography>
  </Stack>
);

/** collected: species ever hatched; kept after a release. */
export function PetCollection({ collected }: { collected: readonly string[] }) {
  const have = PET_SPECIES.filter((s) => collected.includes(s.key)).length;
  return (
    <Stack spacing={1.5}>
      <Head title="Bộ sưu tập PET" have={have} of={PET_SPECIES.length} />
      <Typography variant="body2" color="text.secondary">Loài nào đã nở một lần là ở lại đây mãi, kể cả khi bạn thả PET đó. Loài chưa có hiện bóng đen.</Typography>
      <Box component="ul" sx={{ ...cardGrid, m: 0, p: 0, listStyle: "none" }}>
        {PET_SPECIES.map((s) => {
          const got = collected.includes(s.key);
          return (
            <Stack component="li" key={s.key} spacing={0.375} aria-label={`${got ? s.name : "Loài chưa có"}, ${TIER_LABELS[s.tier]}, ${got ? "đã có" : "chưa có"}`} sx={card}>
              <Box sx={got ? null : shadow}><PetFigure hatched species={s.key} stage={got ? 6 : 3} size={96} view="poster" /></Box>
              <Typography sx={tokens.type.smallStrong}>{got ? s.name : "???"}</Typography>
              <Typography sx={{ ...tokens.type.small, color: "text.secondary" }}>{TIER_LABELS[s.tier]}</Typography>
              <Typography sx={{ ...tokens.type.small, color: got ? "success.main" : "text.secondary" }}>{got ? "Đã có" : howToGet(s.tier)}</Typography>
            </Stack>
          );
        })}
      </Box>
    </Stack>
  );
}

/** owned: WalletEngine.ITEMS keys the student bought. model: the PET the items are shown on. */
export function ItemCollection({ owned, model }: { owned: readonly string[]; model: { species: string; stage: number } }) {
  const have = SHOP_ITEMS.filter((i) => owned.includes(i.key)).length;
  return (
    <Stack spacing={1.5}>
      <Head title="Bộ sưu tập đồ" have={have} of={SHOP_ITEMS.length} />
      <Typography variant="body2" color="text.secondary">Món đã mua dùng được cho mọi PET. Món còn thiếu mua ở kệ Đồ mặc.</Typography>
      <Box component="ul" sx={{ ...cardGrid, m: 0, p: 0, listStyle: "none" }}>
        {SHOP_ITEMS.map((item) => {
          const got = owned.includes(item.key);
          return (
            <Stack component="li" key={item.key} spacing={0.375} aria-label={`${item.name}, ${got ? "đã có" : "chưa có"}`} sx={card}>
              <Box sx={got ? null : { opacity: 0.4 }}><PetFigure hatched species={model.species} stage={model.stage} size={96} worn={[item.key]} view="still" /></Box>
              <Typography sx={tokens.type.smallStrong}>{item.name}</Typography>
              <Typography sx={{ ...tokens.type.small, color: "text.secondary" }}>{SLOT_LABELS[item.slot]}</Typography>
              <Typography sx={{ ...tokens.type.small, color: got ? "success.main" : "text.secondary" }}>{got ? "Đã có" : `Còn thiếu · ${itemPrice(item)}`}</Typography>
            </Stack>
          );
        })}
      </Box>
    </Stack>
  );
}
