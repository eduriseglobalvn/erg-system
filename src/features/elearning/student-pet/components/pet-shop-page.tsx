import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";

import { ErgEmptyState, ErgLoadingSkeleton } from "@/components/erg-mui";
import { feedPet, raisePet, showPet, studentPetKeys, type StudentPet } from "@/features/elearning/student-pet/api/student-pet-api";
import { buyPetItem, loadMyWallet, studentWalletKeys, wearPetItems, type StudentWallet } from "@/features/elearning/student-pet/api/student-wallet-api";
import { PetCare } from "@/features/elearning/student-pet/components/pet-care";
import { PetCollection } from "@/features/elearning/student-pet/components/pet-collections";
import { PetEggShelf } from "@/features/elearning/student-pet/components/pet-egg-shelf";
import { ConfirmBuyDialog, RevealDialog, WalletHistoryDialog } from "@/features/elearning/student-pet/components/pet-shop-dialogs";
import { PriceButton, SectionTitle, ShopArt, type CardAction } from "@/features/elearning/student-pet/components/pet-shop-kit";
import { cardGrid, ItemCard, ShelfTabs, SlotTabs, type ShopShelf, type SlotFilter } from "@/features/elearning/student-pet/components/pet-shop-shelves";
import { PetShopStage } from "@/features/elearning/student-pet/components/pet-shop-stage";
import { FOOD, itemRarity, myPets, PETS_SHOWN, RARITY_LABELS, ROAM_FROM_STAGE, roamOn, setRoamOn, SHOP_ITEMS, SLOT_LABELS, toggleWorn, type PetClip } from "@/features/elearning/student-pet/pet-model";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";

type Props = { accountId: string; pet: StudentPet; mobile: boolean; onDoAssignments: () => void; /** The shelf it opens on. */ firstShelf?: ShopShelf };

const PLAY_MS = 2200;

function cardAction(item: { key: string; coins: number; gems: number }, wallet: StudentWallet): CardAction {
  if (wallet.owned.includes(item.key)) return { kind: wallet.worn.includes(item.key) ? "unwear" : "wear" };
  if (item.gems > wallet.gems) return { kind: "short", text: `Thiếu ${item.gems - wallet.gems} ngọc` };
  if (item.coins > wallet.coins) return { kind: "short", text: `Thiếu ${item.coins - wallet.coins} xu` };
  return { kind: "buy" };
}

/** The student's PET page (menu "Cửa hàng"): the PET on its stage, and beside it (under it on a phone) one shelf: its care, the wearables it tries on right there, eggs, the collection. */
export default function PetShopPage({ accountId, pet, mobile, onDoAssignments, firstShelf = "pet" }: Props) {
  const queryClient = useQueryClient();
  const key = studentWalletKeys.mine(accountId);
  const wallet = useQuery({ queryKey: key, queryFn: ({ signal }) => loadMyWallet(signal), refetchOnMount: "always" });
  const [shelf, setShelf] = useState<ShopShelf>(firstShelf);
  const [filter, setFilter] = useState<SlotFilter>("all");
  const [trying, setTrying] = useState<string | null>(null);
  const [roaming, setRoaming] = useState(() => roamOn(accountId));
  // A gesture the PET plays once: eating, or showing off what it was given to try.
  const [clip, setClip] = useState<{ name: PetClip } | null>(null);
  useEffect(() => {
    if (!clip) return;
    const timer = window.setTimeout(() => setClip(null), PLAY_MS);
    return () => window.clearTimeout(timer);
  }, [clip]);
  const storePet = (next: StudentPet) => queryClient.setQueryData(studentPetKeys.mine(accountId), next);
  const feed = useMutation({ mutationFn: feedPet, onSuccess: (next) => { storePet(next); setClip({ name: "eat" }); } });
  const [confirm, setConfirm] = useState<string | null>(null);
  const [reveal, setReveal] = useState<string | null>(null);
  const show = useMutation({ mutationFn: showPet, onSuccess: storePet });
  const raise = useMutation({ mutationFn: raisePet, onSuccess: (next) => { storePet(next); setClip({ name: "cheer" }); } });
  const [history, setHistory] = useState(false);
  const store = (next: StudentWallet) => queryClient.setQueryData(key, next);
  const buy = useMutation({
    mutationFn: buyPetItem,
    onSuccess: (next, item) => {
      store(next);
      if (item === FOOD.key) void queryClient.invalidateQueries({ queryKey: studentPetKeys.mine(accountId) });
      setConfirm(null);
      setReveal(item);
    },
  });
  const wear = useMutation({ mutationFn: wearPetItems, onSuccess: (next) => { store(next); setTrying(null); setClip({ name: "cheer" }); } });
  const data = wallet.data;
  if (!data) return <ErgLoadingSkeleton rows={4} />;

  const busy = buy.isPending || wear.isPending;
  // Before the hatch the items show on the common owl.
  const grown = pet.hatched && pet.species !== null;
  const model = grown && pet.species ? { species: pet.species, stage: pet.stage } : { species: "cu", stage: 1 };
  const items = SHOP_ITEMS.filter((i) => filter === "all" || (filter === "mine" ? data.owned.includes(i.key) : i.slot === filter));
  const tried = SHOP_ITEMS.find((i) => i.key === trying);
  const act = (item: (typeof SHOP_ITEMS)[number]) => {
    const a = cardAction(item, data);
    if (a.kind === "buy") setConfirm(item.key);
    else if (a.kind !== "short") wear.mutate(toggleWorn(data.worn, item.key));
  };
  const openShelf = (next: ShopShelf) => { setShelf(next); setTrying(null); };
  const wearing = shelf === "wear";
  // On the collection the stage shows who is on screen; elsewhere it is about the PET being raised, with the one beside it.
  const mine = myPets(pet);
  const cast = wearing ? mine.slice(0, 1) : mine.filter((p) => p.shown || (shelf !== "pets" && p.id === null)).slice(0, PETS_SHOWN);
  const foodAction: CardAction = pet.fullness >= 100 ? { kind: "short", text: "Đang no" } : cardAction(FOOD, data);

  const stage = (
    <PetShopStage pet={pet} wallet={data} mobile={mobile} compact={mobile && (shelf === "eggs" || shelf === "pets")} clip={buy.isPending && confirm === FOOD.key ? "eat" : clip?.name ?? (wearing ? "idle" : undefined)}
      worn={tried && !data.worn.includes(tried.key) ? toggleWorn(data.worn, tried.key) : data.worn} cast={cast} sample={wearing && !grown ? model : null}
      onHistory={() => setHistory(true)} onDoAssignments={onDoAssignments}
      footer={tried ? (
        <Stack direction="row" spacing={1.25} sx={{ alignItems: "center", px: 1.25, py: 1 }}>
          <ShopArt name={tried.key} size={44} />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography noWrap variant="subtitle2" component="p">{tried.name}</Typography>
            <Typography noWrap sx={{ ...tokens.type.note, color: "text.secondary" }}>{RARITY_LABELS[itemRarity(tried)]} · {SLOT_LABELS[tried.slot]}</Typography>
          </Box>
          <Box sx={{ width: 116 }}><PriceButton price={tried} action={cardAction(tried, data)} disabled={busy} onClick={() => act(tried)} /></Box>
          <IconButton size="small" aria-label="Thôi thử" onClick={() => setTrying(null)}><CloseRoundedIcon fontSize="small" /></IconButton>
        </Stack>
      ) : undefined} />
  );

  return (
    <>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: mobile ? "minmax(0, 1fr)" : "372px minmax(0, 1fr)" }, gap: { xs: 1.5, sm: 2 }, alignItems: "start" }}>
        {/* Trying things on, the PET stays in sight while the shelf scrolls under it. */}
        <Box sx={{ position: { xs: mobile && wearing ? "sticky" : "static", lg: "sticky" }, top: { xs: 8, lg: 16 }, zIndex: 2, minWidth: 0 }}>{stage}</Box>
        <Stack spacing={{ xs: 1.5, sm: 2 }} sx={{ minWidth: 0 }}>
          <ShelfTabs shelf={shelf} species={pet.hatched ? pet.species ?? null : null} onShelf={openShelf} />

          {shelf === "pet" ? (
            <PetCare pet={pet} foodAction={foodAction} busy={busy} feeding={feed.isPending} onFeed={() => feed.mutate()} onBuyFood={() => setConfirm(FOOD.key)} onDoAssignments={onDoAssignments} onShowCollection={() => openShelf("pets")} onShowEggs={() => openShelf("eggs")}
              roaming={grown && pet.stage >= ROAM_FROM_STAGE ? roaming : null} onToggleRoam={() => { setRoamOn(accountId, !roaming); setRoaming(!roaming); }} />
          ) : null}
          {shelf === "eggs" ? <PetEggShelf accountId={accountId} pet={pet} wallet={data} actionOf={(offer) => cardAction(offer, data)} /> : null}
          {shelf === "pets" ? <PetCollection collected={pet.collected} pets={mine} worn={data.worn} busy={show.isPending || raise.isPending} onShow={(petId, shown) => show.mutate({ petId, shown })} onRaise={(petId) => raise.mutate(petId)} /> : null}

          {wearing ? (
            <>
              <SectionTitle title="Tủ đồ" aside={<Typography sx={{ ...tokens.type.smallStrong, color: "text.secondary" }}>Đã có {SHOP_ITEMS.filter((i) => data.owned.includes(i.key)).length} / {SHOP_ITEMS.length} món</Typography>} />
              <SlotTabs value={filter} onChange={setFilter} />
              <Typography sx={{ ...tokens.type.small, color: "text.secondary" }}>Bấm vào hình để mặc thử.{pet.hatched ? " Món đã mua giữ mãi." : " Trứng nở xong PET của bạn mới mặc được đồ, giờ thử trên thú mẫu."}</Typography>
              {items.length === 0 ? (
                <ErgEmptyState title={filter === "mine" ? "Bạn chưa có món nào" : "Chưa có món nào ở mục này"} description="Chọn Tất cả để xem mọi món đang bán. Món đã mua giữ mãi, mặc hay cởi lúc nào cũng được." />
              ) : (
                <Box sx={cardGrid}>
                  {items.map((item) => (
                    <ItemCard key={item.key} item={item} owned={data.owned.includes(item.key)} worn={data.worn.includes(item.key)} trying={trying === item.key} action={cardAction(item, data)} busy={busy}
                      onTry={() => { setTrying(trying === item.key ? null : item.key); setClip(trying === item.key ? null : { name: "cheer" }); }} onAction={() => act(item)} />
                  ))}
                </Box>
              )}
            </>
          ) : null}
        </Stack>
      </Box>

      <ConfirmBuyDialog itemKey={confirm} pet={pet} model={model} wallet={data} pending={buy.isPending} onBuy={() => confirm && buy.mutate(confirm)} onClose={() => setConfirm(null)} />
      <RevealDialog itemKey={reveal} pet={pet} model={model} onClose={() => setReveal(null)} onMore={() => setReveal(null)}
        onWear={() => { if (reveal) wear.mutate(toggleWorn(data.worn, reveal)); setReveal(null); }} />
      <WalletHistoryDialog open={history} accountId={accountId} wallet={data} onClose={() => setHistory(false)} />
    </>
  );
}
