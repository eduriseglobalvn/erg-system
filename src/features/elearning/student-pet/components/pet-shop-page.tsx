import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { ErgEmptyState, ErgLoadingSkeleton } from "@/components/erg-mui";
import { studentPetKeys, type StudentPet } from "@/features/elearning/student-pet/api/student-pet-api";
import { buyPetItem, loadMyWallet, studentWalletKeys, wearPetItems, type StudentWallet } from "@/features/elearning/student-pet/api/student-wallet-api";
import { ConfirmBuyDialog, RevealDialog, WalletHistoryDialog } from "@/features/elearning/student-pet/components/pet-shop-dialogs";
import { PetShopHero } from "@/features/elearning/student-pet/components/pet-shop-hero";
import { cardGrid, ItemCard, PriceButton, ShelfTiles, SlotTabs, type CardAction, type ShopShelf, type SlotFilter } from "@/features/elearning/student-pet/components/pet-shop-shelves";
import { PetFigure } from "@/features/elearning/student-pet/components/pet-art";
import { ItemCollection, PetCollection } from "@/features/elearning/student-pet/components/pet-collections";
import { PetEggShelf } from "@/features/elearning/student-pet/components/pet-egg-shelf";
import { eggArt, FOOD, petName, SHOP_ITEMS, toggleWorn } from "@/features/elearning/student-pet/pet-model";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";

type Props = { accountId: string; pet: StudentPet; mobile: boolean; onDoAssignments: () => void };

function cardAction(item: { key: string; coins: number; gems: number }, wallet: StudentWallet): CardAction {
  if (wallet.owned.includes(item.key)) return { kind: wallet.worn.includes(item.key) ? "unwear" : "wear" };
  if (item.gems > wallet.gems) return { kind: "short", text: `Thiếu ${item.gems - wallet.gems} ngọc` };
  if (item.coins > wallet.coins) return { kind: "short", text: `Thiếu ${item.coins - wallet.coins} xu` };
  return { kind: "buy" };
}

/** The student's game shop page (menu "Cửa hàng"): hero wallet, shelves of wearables, food and eggs, the closet, and soon-to-come shelves. */
export default function PetShopPage({ accountId, pet, mobile, onDoAssignments }: Props) {
  const queryClient = useQueryClient();
  const key = studentWalletKeys.mine(accountId);
  const wallet = useQuery({ queryKey: key, queryFn: ({ signal }) => loadMyWallet(signal), refetchOnMount: "always" });
  const [shelf, setShelf] = useState<ShopShelf>("wear");
  const [filter, setFilter] = useState<SlotFilter>("all");
  const [tryKey, setTryKey] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [reveal, setReveal] = useState<string | null>(null);
  const [history, setHistory] = useState(false);
  const store = (next: StudentWallet) => queryClient.setQueryData(key, next);
  const buy = useMutation({
    mutationFn: buyPetItem,
    onSuccess: (next, item) => {
      store(next);
      if (item === FOOD.key) void queryClient.invalidateQueries({ queryKey: studentPetKeys.mine(accountId) });
      setConfirm(null);
      setTryKey(null);
      setReveal(item);
    },
  });
  const wear = useMutation({ mutationFn: wearPetItems, onSuccess: store });
  const data = wallet.data;
  if (!data) return <ErgLoadingSkeleton rows={4} />;

  const busy = buy.isPending || wear.isPending;
  // Before the hatch the items show on the common owl.
  const model = pet.hatched && pet.species ? { species: pet.species, stage: pet.stage } : { species: "cu", stage: 1 };
  const preview = tryKey && !data.worn.includes(tryKey) ? toggleWorn(data.worn, tryKey) : data.worn;
  const items = shelf === "closet" ? SHOP_ITEMS.filter((i) => data.owned.includes(i.key)) : SHOP_ITEMS.filter((i) => filter === "all" || i.slot === filter);
  const act = (item: (typeof SHOP_ITEMS)[number]) => {
    const a = cardAction(item, data);
    if (a.kind === "buy") setConfirm(item.key);
    else if (a.kind !== "short") wear.mutate(toggleWorn(data.worn, item.key));
  };
  const wearables = shelf === "wear" || shelf === "closet";
  const foodBlocked = !pet.hatched || pet.fullness >= 100;

  return (
    <Stack spacing={2.5}>
      <PetShopHero pet={pet} wallet={data} worn={preview} sample={!pet.hatched && tryKey ? model : null} mobile={mobile} onHistory={() => setHistory(true)} onDoAssignments={onDoAssignments} />
      <ShelfTiles shelf={shelf} onShelf={(s) => { setShelf(s); setTryKey(null); }} />

      {shelf === "wear" ? <SlotTabs value={filter} onChange={setFilter} /> : null}
      {wearables && !pet.hatched ? <Typography variant="body2" color="text.secondary">Trứng nở xong PET của bạn mới mặc được đồ. Hình trên thẻ là thú mẫu.</Typography> : null}

      {shelf === "food" ? (
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ alignItems: "center", p: 2, border: "1px solid", borderColor: "divider", borderRadius: `${tokens.radius.card}px`, bgcolor: "background.paper" }}>
          <PetFigure hatched={pet.hatched} species={pet.species} stage={pet.stage} size={104} worn={data.worn} motion={buy.isPending ? "eat" : undefined} egg={eggArt(pet)} />
          <Stack spacing={0.5} sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={tokens.type.smallStrong}>Thức ăn</Typography>
            <Typography variant="body2" color="text.secondary">
              {pet.hatched ? `Cộng ${FOOD.fullness}% no bụng cho ${petName(pet)} (đang ${pet.fullness}%), dùng khi hết hạt. Không cộng EXP.` : "Trứng chưa nở nên chưa cần thức ăn."}
            </Typography>
          </Stack>
          <Stack sx={{ width: { xs: "100%", sm: 160 } }}>
            <PriceButton price={FOOD} action={foodBlocked ? { kind: "short", text: pet.hatched ? "Đang no" : "Chưa nở" } : cardAction(FOOD, data)} disabled={busy} onClick={() => setConfirm(FOOD.key)} />
          </Stack>
        </Stack>
      ) : null}

      {shelf === "pets" ? <PetCollection collected={pet.collected} /> : null}
      {shelf === "items" ? <ItemCollection owned={data.owned} model={model} /> : null}
      {shelf === "eggs" ? <PetEggShelf accountId={accountId} pet={pet} wallet={data} actionOf={(offer) => cardAction(offer, data)} /> : null}

      {wearables && items.length === 0 ? (
        <ErgEmptyState title="Tủ đồ còn trống" description="Mua đồ ở kệ Đồ mặc, đồ đã mua sẽ nằm ở đây để mặc hay cởi." />
      ) : null}

      {wearables && items.length > 0 ? (
        <Box sx={cardGrid}>
          {items.map((item) => (
            <ItemCard key={item.key} item={item} model={model} trying={tryKey === item.key} worn={data.worn.includes(item.key)} action={cardAction(item, data)} busy={busy}
              onTry={() => setTryKey(tryKey === item.key ? null : item.key)} onAction={() => act(item)} />
          ))}
        </Box>
      ) : null}

      <ConfirmBuyDialog itemKey={confirm} pet={pet} model={model} wallet={data} pending={buy.isPending} onBuy={() => confirm && buy.mutate(confirm)} onClose={() => setConfirm(null)} />
      <RevealDialog itemKey={reveal} pet={pet} model={model} onClose={() => setReveal(null)} onMore={() => setReveal(null)}
        onWear={() => { if (reveal) wear.mutate(toggleWorn(data.worn, reveal)); setReveal(null); }} />
      <WalletHistoryDialog open={history} accountId={accountId} wallet={data} onClose={() => setHistory(false)} />
    </Stack>
  );
}
