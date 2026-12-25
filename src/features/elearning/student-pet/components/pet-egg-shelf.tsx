import { useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { ErgButton, ErgConfirmDialog, ErgDialog, ErgTextField } from "@/components/erg-mui";
import {
  buyPetEgg, incubatePetEgg, openPetEgg, releaseRestingPet, studentPetKeys, swapPets, type PetEgg, type StudentPet,
} from "@/features/elearning/student-pet/api/student-pet-api";
import { studentWalletKeys, type StudentWallet } from "@/features/elearning/student-pet/api/student-wallet-api";
import { loadMyRank, studentRankKeys } from "@/features/elearning/student-tier/api/student-tier-api";
import { EggFigure, PetFigure } from "@/features/elearning/student-pet/components/pet-art";
import { PetRevealDialog } from "@/features/elearning/student-pet/components/pet-choose-dialog";
import { cardGrid, PriceButton, type CardAction } from "@/features/elearning/student-pet/components/pet-shop-shelves";
import {
  EGG_NEED, eggOdds, EGG_OFFERS, EGG_SLOTS, eggArt, eggsHeld, eggTier, elementLabel, itemPrice, PET_NAME_MAX, PET_PLACES, petName, speciesName, TIER_LABELS,
  viNumber, type EggOffer, type ItemRarity, type PetTier,
} from "@/features/elearning/student-pet/pet-model";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";
import { ergPetShopTokens } from "@/themes/erg-pet-shop-tokens";

type Props = { accountId: string; pet: StudentPet; wallet: StudentWallet; actionOf: (offer: EggOffer) => CardAction };

const TIERS = ["C", "B", "A", "S"] as const;
const PAINT: Record<PetTier, ItemRarity> = { C: "common", B: "rare", A: "epic", S: "legend" };
const paintOf = (tier: PetTier) => ergPetShopTokens.rarity[PAINT[tier]];
const card = { p: 1.5, border: "1px solid", borderColor: "divider", borderRadius: `${tokens.radius.card}px`, bgcolor: "background.paper" } as const;
const FULL_TEXT = "Ấp nở bớt trứng để mua thêm";

const Heading = ({ title, note }: { title: string; note?: string }) => (
  <Stack direction="row" sx={{ columnGap: 1.25, alignItems: "baseline", flexWrap: "wrap" }}>
    <Typography variant="subtitle2" component="h3">{title}</Typography>
    {note ? <Typography variant="body2" color="text.secondary">{note}</Typography> : null}
  </Stack>
);

function TierChip({ tier }: { tier: PetTier }) {
  const paint = paintOf(tier);
  return <Box component="span" sx={{ ...tokens.type.microStrong, px: 0.75, borderRadius: `${tokens.radius.chip}px`, bgcolor: paint.edge, color: paint.ink }}>{TIER_LABELS[tier]}</Box>;
}

function Warmth({ warmth, need }: { warmth: number; need: number }) {
  return (
    <Box role="progressbar" aria-label="Câu đúng để trứng nở" aria-valuenow={warmth} aria-valuemin={0} aria-valuemax={need} sx={{ width: "100%", height: 6, bgcolor: "divider", borderRadius: tokens.radius.chip, overflow: "hidden" }}>
      <Box sx={{ width: `${Math.min(100, (warmth / need) * 100)}%`, height: "100%", bgcolor: "primary.main" }} />
    </Box>
  );
}

/** One place of "Ô trứng" or "Ô nuôi": picture, chip, one line, its actions. */
function Place({ art, chip, text, active = false, children }: { art?: ReactNode; chip?: ReactNode; text: string; active?: boolean; children?: ReactNode }) {
  return (
    <Stack spacing={0.75} sx={{ ...card, ...(active ? { borderColor: "primary.main", bgcolor: "action.selected" } : null), alignItems: "center", justifyContent: art ? undefined : "center", textAlign: "center", minHeight: 148, ...(art ? null : { borderStyle: "dashed", bgcolor: "background.default" }) }}>
      {art}
      {chip}
      <Typography variant="body2" color="text.secondary">{text}</Typography>
      {children}
    </Stack>
  );
}

function OfferCard({ offer, tier, egg, note, action, busy, onBuy }: { offer: EggOffer; tier: PetTier; egg: string; note: string; action: CardAction; busy: boolean; onBuy: () => void }) {
  const paint = paintOf(tier);
  return (
    <Stack spacing={1} sx={{ ...card, border: "2px solid", borderColor: paint.edge, alignItems: "center", textAlign: "center" }}>
      <Box sx={{ width: "100%", display: "grid", placeItems: "center", borderRadius: `${tokens.radius.control}px`, background: `radial-gradient(circle at 50% 40%, ${paint.glow}, ${paint.bg})` }}>
        <EggFigure egg={egg} size={104} />
      </Box>
      <Typography sx={tokens.type.smallStrong}>{offer.name}</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>{note}</Typography>
      <PriceButton price={offer} action={action} disabled={busy} onClick={onBuy} />
    </Stack>
  );
}

const percent = (n: number) => `${n.toLocaleString("vi-VN")}%`;

const Odds = ({ odds }: { odds: Record<PetTier, number> }) => (
  <Stack sx={{ alignSelf: "stretch" }} spacing={0.5}>
    {TIERS.map((tier) => (
      <Stack key={tier} direction="row" spacing={1} sx={{ alignItems: "center", typography: "body2" }}>
        <Box component="span" sx={{ width: 96 }}>{TIER_LABELS[tier]}</Box>
        <Box sx={{ flex: 1, height: 6, borderRadius: tokens.radius.chip, bgcolor: "divider", overflow: "hidden" }}>
          <Box sx={{ width: `${odds[tier]}%`, height: "100%", bgcolor: paintOf(tier).edge }} />
        </Box>
        <Box component="b" sx={{ width: 48, textAlign: "right" }}>{percent(odds[tier])}</Box>
      </Stack>
    ))}
  </Stack>
);

const Line = ({ label, value }: { label: string; value: string }) => (
  <Stack direction="row" spacing={1} sx={{ alignSelf: "stretch", justifyContent: "space-between", typography: "body2" }}><span>{label}</span><b>{value}</b></Stack>
);

/** Shop shelf "Trứng": the student's egg slots and PET places, then the eggs on sale. */
export function PetEggShelf({ accountId, pet, wallet, actionOf }: Props) {
  const queryClient = useQueryClient();
  // Same cache entry as the event banner: a running EGG_LEGEND event changes the odds shown here.
  const rank = useQuery({ queryKey: studentRankKeys.mine(accountId), queryFn: ({ signal }) => loadMyRank(signal), retry: false });
  const legend = rank.data?.events.find((e) => e.kind === "EGG_LEGEND" && Date.parse(e.startsAt) <= rank.dataUpdatedAt && rank.dataUpdatedAt < Date.parse(e.endsAt));
  const odds = eggOdds(legend?.multiplier);
  const petKey = studentPetKeys.mine(accountId);
  const [confirm, setConfirm] = useState<EggOffer | null>(null);
  const [bought, setBought] = useState<PetEgg | null>(null);
  const [opening, setOpening] = useState<PetEgg | null>(null);
  const [name, setName] = useState("");
  const [hatched, setHatched] = useState<StudentPet["restingPet"]>(null);
  const [releasing, setReleasing] = useState(false);
  const store = (next: StudentPet) => { queryClient.setQueryData(petKey, next); };
  const buy = useMutation({
    mutationFn: buyPetEgg,
    onSuccess: async (egg) => {
      setConfirm(null);
      setBought(egg);
      await Promise.all([queryClient.invalidateQueries({ queryKey: petKey }), queryClient.invalidateQueries({ queryKey: studentWalletKeys.mine(accountId) })]);
    },
  });
  const incubate = useMutation({ mutationFn: incubatePetEgg, onSuccess: (next) => { store(next); setBought(null); } });
  const open = useMutation({
    mutationFn: ({ id, as }: { id: string; as: string | null }) => openPetEgg(id, as),
    onSuccess: (next) => { store(next); setOpening(null); setName(""); setHatched(next.restingPet); },
  });
  const swap = useMutation({ mutationFn: swapPets, onSuccess: store });
  const release = useMutation({ mutationFn: releaseRestingPet, onSuccess: (next) => { store(next); setReleasing(false); } });

  const busy = buy.isPending || incubate.isPending || open.isPending || swap.isPending || release.isPending;
  const held = eggsHeld(pet);
  const full = held >= EGG_SLOTS;
  const action = (offer: EggOffer): CardAction => (full ? { kind: "short", text: "Hết ô trứng" } : actionOf(offer));
  const resting = pet.restingPet;
  const offerProps = (offer: EggOffer) => ({ offer, action: action(offer), busy, onBuy: () => setConfirm(offer) });
  const after = confirm ? (confirm.gems > 0 ? `${viNumber(wallet.gems - confirm.gems)} ngọc` : `${viNumber(wallet.coins - confirm.coins)} xu`) : "";

  return (
    <Stack spacing={2.5}>
      <Stack spacing={1}>
        <Heading title={`Ô trứng của bạn: ${held} / ${EGG_SLOTS}`} note={full ? `${FULL_TEXT}.` : "Mỗi lúc ấp 1 quả, đầy thì tự chuyển sang quả kế tiếp. Chỉ tính câu đúng của lần nộp đầu mỗi bài, làm lại không tính."} />
        {pet.answerBank > 0 ? <Typography variant="body2">Bạn đang để dành {pet.answerBank} câu đúng (tối đa 100). Mua trứng là được cộng ngay.</Typography> : null}
        <Box sx={cardGrid}>
          {pet.hatched ? null : <Place active art={<EggFigure egg={eggArt(pet)} size={72} />} chip={<TierChip tier={eggTier(pet.eggRarity ?? "C")} />} text={`Đang ấp · ${pet.warmth} / ${pet.hatchWarmth} câu đúng`}><Warmth warmth={pet.warmth} need={pet.hatchWarmth} /></Place>}
          {pet.eggs.map((egg) => {
            const ready = egg.warmth >= egg.need;
            const active = pet.hatched && egg.incubating && !ready;
            return (
              <Place key={egg.id} active={active} art={<EggFigure egg={`${egg.element}_${egg.rarity}`} size={72} />} chip={<TierChip tier={eggTier(egg.rarity)} />}
                text={ready ? (resting ? "Đã đủ câu, chờ ô nuôi trống" : "Đã đủ câu, mở được rồi") : `${active ? "Đang ấp" : egg.warmth > 0 ? "Tạm dừng" : "Chờ ấp"} · ${egg.warmth} / ${egg.need} câu đúng`}>
                <Warmth warmth={egg.warmth} need={egg.need} />
                {ready ? (
                  resting ? <Button variant="text" size="small" color="error" disabled={busy} onClick={() => setReleasing(true)}>Thả PET đang nghỉ để mở</Button>
                    : <Button variant="outlined" size="small" disabled={busy} onClick={() => setOpening(egg)}>Mở trứng</Button>
                ) : active ? null : pet.hatched ? (
                  <Button variant="outlined" size="small" disabled={busy} onClick={() => incubate.mutate(egg.id)}>Ấp quả này trước</Button>
                ) : <Typography variant="body2">Tự ấp khi quả đang ấp nở xong.</Typography>}
              </Place>
            );
          })}
          {Array.from({ length: Math.max(0, EGG_SLOTS - held) }, (_, i) => <Place key={i} text="Ô trống" />)}
        </Box>
      </Stack>

      {pet.hatched && pet.species ? (
        <Stack spacing={1}>
          <Heading title={`Ô nuôi: ${resting ? PET_PLACES : 1} / ${PET_PLACES}`} note="PET đi cùng lên cấp, biết đói và thưởng XP. PET nghỉ giữ nguyên, không đói." />
          <Box sx={cardGrid}>
            <Place art={<PetFigure hatched species={pet.species} stage={pet.stage} size={72} worn={wallet.worn} />} text={`${petName(pet)} · cấp ${pet.stage} · đi cùng bạn`} />
            {resting ? (
              <Place art={<PetFigure hatched species={resting.species} stage={resting.stage} size={72} />} text={`${petName(resting)} · cấp ${resting.stage} · đang nghỉ`}>
                <Button variant="outlined" size="small" disabled={busy} onClick={() => swap.mutate()}>Cho đi cùng</Button>
                <Button variant="text" size="small" color="error" disabled={busy} onClick={() => setReleasing(true)}>Thả đi</Button>
              </Place>
            ) : <Place text="Ô trống. Ấp nở một trứng để nuôi thêm." />}
          </Box>
        </Stack>
      ) : null}

      <Stack spacing={1}>
        <Heading title="Trứng đang bán" note="Loài trong trứng ẩn cho đến khi nở." />
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ ...card, alignItems: "center" }}>
          <EggFigure egg="random" size={112} />
          <Stack spacing={0.75} sx={{ flex: 1, minWidth: 0, width: "100%" }}>
            <Typography sx={tokens.type.smallStrong}>{EGG_OFFERS.random.name}</Typography>
            <Odds odds={odds} />
            {legend ? <Typography variant="caption" color="text.secondary">{`Đang có sự kiện "${legend.title}": Huyền thoại ${percent(eggOdds().S)} → ${percent(odds.S)}, tính lúc mua.`}</Typography> : null}
          </Stack>
          <Stack sx={{ width: { xs: "100%", sm: 160 } }}><PriceButton price={EGG_OFFERS.random} action={action(EGG_OFFERS.random)} disabled={busy} onClick={() => setConfirm(EGG_OFFERS.random)} /></Stack>
        </Stack>
        <Box sx={cardGrid}>
          <OfferCard {...offerProps(EGG_OFFERS.weekly)} tier="B" egg={`${pet.weeklyEggElement}_B`} note={`Hệ ${elementLabel(pet.weeklyEggElement)} · Hiếm. Còn ${pet.weeklyEggDaysLeft} ngày, tuần sau đổi hệ.`} />
          <OfferCard {...offerProps(EGG_OFFERS.common)} tier="C" egg="gio_C" note={`Cần ${EGG_NEED.C} câu đúng để nở`} />
          <OfferCard {...offerProps(EGG_OFFERS.rare)} tier="B" egg="nuoc_B" note={`Cần ${EGG_NEED.B} câu đúng để nở`} />
          <OfferCard {...offerProps(EGG_OFFERS.epic)} tier="A" egg="lua_A" note={`Cần ${EGG_NEED.A} câu đúng để nở`} />
          <Stack spacing={1} sx={{ ...card, border: "2px solid", borderColor: paintOf("S").edge, alignItems: "center", textAlign: "center" }}>
            <Box sx={{ width: "100%", display: "grid", placeItems: "center", borderRadius: `${tokens.radius.control}px`, background: `radial-gradient(circle at 50% 40%, ${paintOf("S").glow}, ${paintOf("S").bg})` }}><EggFigure egg="anhsang_S" size={104} /></Box>
            <Typography sx={tokens.type.smallStrong}>Trứng Huyền thoại</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>Cần {EGG_NEED.S} câu đúng để nở. Không bán, chỉ có {percent(odds.S)} trong trứng ngẫu nhiên.</Typography>
          </Stack>
        </Box>
      </Stack>

      <ErgDialog open={confirm !== null} onClose={() => setConfirm(null)} maxWidth="xs" fullWidth title={`Mua ${confirm?.name.toLowerCase() ?? "trứng"}?`}
        description={confirm?.key === EGG_OFFERS.random.key ? "Hệ và độ hiếm quay ngẫu nhiên theo tỉ lệ dưới đây." : undefined}
        actions={<><Button variant="text" onClick={() => setConfirm(null)}>Huỷ</Button><ErgButton loading={buy.isPending} onClick={() => confirm && buy.mutate(confirm.key)}>Mua{confirm ? ` · ${itemPrice(confirm)}` : ""}</ErgButton></>}>
        {confirm ? (
          <Stack spacing={1.25} sx={{ alignItems: "center" }}>
            {confirm.key === EGG_OFFERS.random.key ? <><EggFigure egg="random" size={112} /><Odds odds={odds} /></> : null}
            <Line label="Ví sau khi mua" value={after} />
            <Line label="Ô trứng sau khi mua" value={`${held + 1} / ${EGG_SLOTS}${held + 1 >= EGG_SLOTS ? " (đầy)" : ""}`} />
            {resting ? <Typography variant="body2" color="warning.main" sx={{ alignSelf: "stretch" }}>Bạn đã nuôi đủ {PET_PLACES} PET. Trứng đủ câu phải chờ đến khi có ô nuôi trống mới mở được.</Typography> : null}
            <Typography variant="body2" color="text.secondary" sx={{ alignSelf: "stretch" }}>{held + 1 >= EGG_SLOTS ? "Sau lần mua này ô trứng sẽ đầy. " : ""}Không hoàn lại.</Typography>
          </Stack>
        ) : null}
      </ErgDialog>

      <ErgDialog open={bought !== null} onClose={() => setBought(null)} maxWidth="xs" fullWidth title={bought ? `Bạn nhận được trứng ${TIER_LABELS[eggTier(bought.rarity)]}!` : ""}
        description={bought ? `Trứng hệ ${elementLabel(bought.element)}. Loài bên trong vẫn là bí mật. Làm đúng ${bought.need} câu để trứng nở.` : undefined}
        actions={<>
          {bought && pet.hatched && !bought.incubating && bought.warmth < bought.need ? <Button variant="outlined" disabled={incubate.isPending} onClick={() => incubate.mutate(bought.id)}>Ấp quả này trước</Button> : null}
          <ErgButton onClick={() => setBought(null)}>Đã hiểu</ErgButton>
        </>}>
        {bought ? (
          <Stack spacing={1} sx={{ alignItems: "center" }}>
            <EggFigure egg={`${bought.element}_${bought.rarity}`} size={150} />
            <TierChip tier={eggTier(bought.rarity)} />
            {bought.warmth > 0 ? <Typography variant="body2">Đã cộng sẵn {bought.warmth} câu đúng bạn để dành.</Typography> : null}
            <Typography variant="body2" color="text.secondary">{bought.warmth >= bought.need ? "Trứng đã đủ câu, mở được ngay ở ô trứng." : pet.hatched && bought.incubating ? "Trứng đang được ấp." : "Trứng tự ấp khi quả trước đầy."}</Typography>
          </Stack>
        ) : null}
      </ErgDialog>

      <ErgDialog open={opening !== null} onClose={() => setOpening(null)} maxWidth="xs" fullWidth title="Trứng nở rồi!" description="Mở trứng để biết bạn mới là thú nào. Bạn mới vào ô nuôi thứ hai."
        actions={<ErgButton loading={open.isPending} onClick={() => opening && open.mutate({ id: opening.id, as: name.trim() || null })}>Mở trứng</ErgButton>}>
        {opening ? (
          <Stack spacing={2} sx={{ alignItems: "center" }}>
            <EggFigure egg={`${opening.element}_${opening.rarity}`} size={140} hatching />
            <ErgTextField fullWidth label="Đặt tên (không bắt buộc)" value={name} onChange={(e) => setName(e.target.value.slice(0, PET_NAME_MAX))} helperText={`${name.length}/${PET_NAME_MAX} ký tự`} />
          </Stack>
        ) : null}
      </ErgDialog>
      {hatched ? <PetRevealDialog pet={hatched} onClose={() => setHatched(null)} /> : null}
      <ErgConfirmDialog open={releasing} title={`Thả ${resting ? petName(resting) : "PET"} đi?`} description={`${resting ? speciesName(resting.species) : "PET"} sẽ đi luôn, không lấy lại được. Ô nuôi trống ra để mở trứng mới.`}
        confirmLabel="Thả đi" destructive loading={release.isPending} onConfirm={() => release.mutate()} onCancel={() => setReleasing(false)} />
    </Stack>
  );
}
