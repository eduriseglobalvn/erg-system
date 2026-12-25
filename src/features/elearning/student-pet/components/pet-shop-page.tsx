import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { ErgEmptyState, ErgLoadingSkeleton } from "@/components/erg-mui";
import { feedPet, studentPetKeys, type StudentPet } from "@/features/elearning/student-pet/api/student-pet-api";
import { buyPetItem, loadMyWallet, studentWalletKeys, wearPetItems, type StudentWallet } from "@/features/elearning/student-pet/api/student-wallet-api";
import { ConfirmBuyDialog, RevealDialog, WalletHistoryDialog } from "@/features/elearning/student-pet/components/pet-shop-dialogs";
import { PetShopHero } from "@/features/elearning/student-pet/components/pet-shop-hero";
import { cardGrid, ItemCard, PriceButton, ShelfTiles, SlotTabs, type CardAction, type ShopShelf, type SlotFilter } from "@/features/elearning/student-pet/components/pet-shop-shelves";
import { PetFigure } from "@/features/elearning/student-pet/components/pet-art";
import { PetCare } from "@/features/elearning/student-pet/components/pet-care";
import { PetCollection } from "@/features/elearning/student-pet/components/pet-collections";
import { Row } from "@/features/elearning/student-pet/components/pet-growth";
import { PetPreviewDialog } from "@/features/elearning/student-pet/components/pet-preview-dialog";
import { PetEggShelf } from "@/features/elearning/student-pet/components/pet-egg-shelf";
import { eggArt, FOOD, itemPrice, itemRarity, petName, RARITY_LABELS, ROAM_FROM_STAGE, roamOn, setRoamOn, SHOP_ITEMS, SLOT_LABELS, toggleWorn } from "@/features/elearning/student-pet/pet-model";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";

type Props = { accountId: string; pet: StudentPet; mobile: boolean; onDoAssignments: () => void };

function cardAction(item: { key: string; coins: number; gems: number }, wallet: StudentWallet): CardAction {
  if (wallet.owned.includes(item.key)) return { kind: wallet.worn.includes(item.key) ? "unwear" : "wear" };
  if (item.gems > wallet.gems) return { kind: "short", text: `Thiếu ${item.gems - wallet.gems} ngọc` };
  if (item.coins > wallet.coins) return { kind: "short", text: `Thiếu ${item.coins - wallet.coins} xu` };
  return { kind: "buy" };
}

/** The student's PET page (menu "Cửa hàng"): the PET and wallet on top, then its care, the wearables (each opens up close), food, eggs and the collection. */
export default function PetShopPage({ accountId, pet, mobile, onDoAssignments }: Props) {
  const queryClient = useQueryClient();
  const key = studentWalletKeys.mine(accountId);
  const wallet = useQuery({ queryKey: key, queryFn: ({ signal }) => loadMyWallet(signal), refetchOnMount: "always" });
  const [shelf, setShelf] = useState<ShopShelf>("pet");
  const [filter, setFilter] = useState<SlotFilter>("all");
  const [detail, setDetail] = useState<string | null>(null);
  const [roaming, setRoaming] = useState(() => roamOn(accountId));
  const [eating, setEating] = useState(false);
  const feed = useMutation({ mutationFn: feedPet, onSuccess: (next) => { queryClient.setQueryData(studentPetKeys.mine(accountId), next); setEating(true); } });
  useEffect(() => {
    if (!eating) return;
    const timer = window.setTimeout(() => setEating(false), 2000);
    return () => window.clearTimeout(timer);
  }, [eating]);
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
      setDetail(null);
      setReveal(item);
    },
  });
  const wear = useMutation({ mutationFn: wearPetItems, onSuccess: store });
  const data = wallet.data;
  if (!data) return <ErgLoadingSkeleton rows={4} />;

  const busy = buy.isPending || wear.isPending;
  // Before the hatch the items show on the common owl.
  const model = pet.hatched && pet.species ? { species: pet.species, stage: pet.stage } : { species: "cu", stage: 1 };
  const items = SHOP_ITEMS.filter((i) => filter === "all" || (filter === "mine" ? data.owned.includes(i.key) : i.slot === filter));
  const shownItem = SHOP_ITEMS.find((i) => i.key === detail);
  const act = (item: (typeof SHOP_ITEMS)[number]) => {
    const a = cardAction(item, data);
    if (a.kind === "buy") setConfirm(item.key);
    else if (a.kind !== "short") wear.mutate(toggleWorn(data.worn, item.key));
  };
  const wearables = shelf === "wear";
  const foodBlocked = !pet.hatched || pet.fullness >= 100;

  return (
    <Stack spacing={2.5}>
      <PetShopHero pet={pet} wallet={data} eating={eating || buy.isPending} mobile={mobile} onHistory={() => setHistory(true)} onDoAssignments={onDoAssignments} />
      <ShelfTiles shelf={shelf} onShelf={setShelf} />

      {shelf === "pet" ? (
        <PetCare pet={pet} feeding={feed.isPending} onFeed={() => feed.mutate()} onDoAssignments={onDoAssignments} onShowCollection={() => setShelf("pets")}
          roaming={pet.hatched && pet.species && pet.stage >= ROAM_FROM_STAGE ? roaming : null} onToggleRoam={() => { setRoamOn(accountId, !roaming); setRoaming(!roaming); }} />
      ) : null}

      {shelf === "wear" ? <SlotTabs value={filter} onChange={setFilter} /> : null}
      {wearables ? <Typography variant="body2" color="text.secondary">Đã có {SHOP_ITEMS.filter((i) => data.owned.includes(i.key)).length} / {SHOP_ITEMS.length} món. Bấm vào hình để xem món đó trên PET, đang cử động.{pet.hatched ? "" : " Trứng nở xong PET của bạn mới mặc được đồ; hình trên thẻ là thú mẫu."}</Typography> : null}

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

      {shelf === "pets" ? <PetCollection collected={pet.collected} mine={pet.hatched && pet.species ? { species: pet.species, stage: pet.stage } : null} worn={data.worn} /> : null}
      {shelf === "eggs" ? <PetEggShelf accountId={accountId} pet={pet} wallet={data} actionOf={(offer) => cardAction(offer, data)} /> : null}

      {wearables && items.length === 0 ? (
        <ErgEmptyState title={filter === "mine" ? "Bạn chưa có món nào" : "Chưa có món nào ở mục này"} description="Chọn Tất cả để xem mọi món đang bán. Món đã mua giữ mãi, mặc hay cởi lúc nào cũng được." />
      ) : null}

      {wearables && items.length > 0 ? (
        <Box sx={cardGrid}>
          {items.map((item) => (
            <ItemCard key={item.key} item={item} model={model} owned={data.owned.includes(item.key)} worn={data.worn.includes(item.key)} action={cardAction(item, data)} busy={busy}
              onOpen={() => setDetail(item.key)} onAction={() => act(item)} />
          ))}
        </Box>
      ) : null}

      {shownItem ? (
        <PetPreviewDialog key={shownItem.key} open title={shownItem.name} species={model.species} stage={model.stage} worn={data.worn.includes(shownItem.key) ? data.worn : toggleWorn(data.worn, shownItem.key)} onClose={() => setDetail(null)}
          actions={<Box sx={{ width: 200 }}><PriceButton price={shownItem} action={cardAction(shownItem, data)} disabled={busy} onClick={() => act(shownItem)} /></Box>}>
          <Row left="Độ hiếm" right={RARITY_LABELS[itemRarity(shownItem)]} strong />
          <Row left="Chỗ mặc" right={SLOT_LABELS[shownItem.slot]} strong />
          <Row left="Giá" right={data.owned.includes(shownItem.key) ? "Đã có" : itemPrice(shownItem)} strong />
          <Typography variant="body2" color="text.secondary">Món này dùng được cho mọi PET và đi theo mọi cử chỉ.{pet.hatched ? " Hình trên là PET của bạn mặc thử cùng đồ đang mặc." : " Hình trên là thú mẫu."}</Typography>
        </PetPreviewDialog>
      ) : null}
      <ConfirmBuyDialog itemKey={confirm} pet={pet} model={model} wallet={data} pending={buy.isPending} onBuy={() => confirm && buy.mutate(confirm)} onClose={() => setConfirm(null)} />
      <RevealDialog itemKey={reveal} pet={pet} model={model} onClose={() => setReveal(null)} onMore={() => setReveal(null)}
        onWear={() => { if (reveal) wear.mutate(toggleWorn(data.worn, reveal)); setReveal(null); }} />
      <WalletHistoryDialog open={history} accountId={accountId} wallet={data} onClose={() => setHistory(false)} />
    </Stack>
  );
}
