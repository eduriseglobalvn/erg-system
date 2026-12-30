import { useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { ErgButton, ErgConfirmDialog, ErgDialog } from "@/components/erg-mui";
import {
  buyPetEgg, incubatePetEgg, openPetEgg, releaseRestingPet, studentPetKeys, swapPets, type PetEgg, type StudentPet,
} from "@/features/elearning/student-pet/api/student-pet-api";
import { studentWalletKeys, type StudentWallet } from "@/features/elearning/student-pet/api/student-wallet-api";
import { loadMyRank, studentRankKeys } from "@/features/elearning/student-tier/api/student-tier-api";
import { BoughtEgg, EggFigure, PetFigure } from "@/features/elearning/student-pet/components/pet-art";
import { PetHatchStage } from "@/features/elearning/student-pet/components/pet-hatch-stage";
import { cardGrid, PriceButton, type CardAction } from "@/features/elearning/student-pet/components/pet-shop-shelves";
import {
  boughtEggArt, EGG_NEED, eggLabel, eggOdds, EGG_OFFERS, eggReady, EGG_SLOTS, eggArt, eggsHeld, eggTier, itemPrice, markClimbsSeen, PET_PLACES,
  petName, speciesName, TET_EGG_ART, TET_SALE, TET_SPECIES, tetOnSale, TIER_EGG, TIER_LABELS, tierPaint, viNumber, type EggOffer, type PetTier,
} from "@/features/elearning/student-pet/pet-model";
import { inputDateToVi } from "@/domain/formatters/format-date";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";

type Props = { accountId: string; pet: StudentPet; wallet: StudentWallet; actionOf: (offer: EggOffer) => CardAction };

const TIERS = ["C", "B", "A", "S"] as const;
const card = { p: 1.5, border: "1px solid", borderColor: "divider", borderRadius: `${tokens.radius.card}px`, bgcolor: "background.paper" } as const;
const FULL_TEXT = "Ấp nở bớt trứng để mua thêm";

const Heading = ({ title, note }: { title: string; note?: string }) => (
  <Stack direction="row" sx={{ columnGap: 1.25, alignItems: "baseline", flexWrap: "wrap" }}>
    <Typography variant="subtitle2" component="h3">{title}</Typography>
    {note ? <Typography variant="body2" color="text.secondary">{note}</Typography> : null}
  </Stack>
);

function TierChip({ tier, label = TIER_LABELS[tier] }: { tier: PetTier; label?: string }) {
  const paint = tierPaint(tier);
  return <Box component="span" sx={{ ...tokens.type.microStrong, px: 0.75, borderRadius: `${tokens.radius.chip}px`, bgcolor: paint.edge, color: paint.ink }}>{label}</Box>;
}

function Warmth({ warmth, need }: { warmth: number; need: number }) {
  return (
    <Box role="progressbar" aria-label="Độ ấm của trứng" aria-valuenow={warmth} aria-valuemin={0} aria-valuemax={need} sx={{ width: "100%", height: 6, bgcolor: "divider", borderRadius: tokens.radius.chip, overflow: "hidden" }}>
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
  const paint = tierPaint(tier);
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
          <Box sx={{ width: `${odds[tier]}%`, height: "100%", bgcolor: tierPaint(tier).edge }} />
        </Box>
        <Box component="b" sx={{ width: 48, textAlign: "right" }}>{percent(odds[tier])}</Box>
      </Stack>
    ))}
  </Stack>
);

const Line = ({ label, value }: { label: string; value: string }) => (
  <Stack direction="row" spacing={1} sx={{ alignSelf: "stretch", justifyContent: "space-between", typography: "body2" }}><span>{label}</span><b>{value}</b></Stack>
);

const isRolled = (offer: EggOffer) => offer.key === EGG_OFFERS.random.key || offer.key === EGG_OFFERS.tet.key;
const rolledArt = (offer: EggOffer) => (offer.key === EGG_OFFERS.tet.key ? TET_EGG_ART : "random");

/** An egg whose rarity is rolled: wide, with its odds. */
function RolledOffer({ offer, text, note, odds, action, busy, onBuy }: { offer: EggOffer; text: string; note?: string; odds: Record<PetTier, number>; action: CardAction; busy: boolean; onBuy: () => void }) {
  return (
    <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ ...card, alignItems: "center" }}>
      <EggFigure egg={rolledArt(offer)} size={112} />
      <Stack spacing={0.75} sx={{ flex: 1, minWidth: 0, width: "100%" }}>
        <Typography sx={tokens.type.smallStrong}>{offer.name}</Typography>
        <Typography variant="body2" color="text.secondary">{text}</Typography>
        <Odds odds={odds} />
        {note ? <Typography variant="caption" color="text.secondary">{note}</Typography> : null}
      </Stack>
      <Stack sx={{ width: { xs: "100%", sm: 160 } }}><PriceButton price={offer} action={action} disabled={busy} onClick={onBuy} /></Stack>
    </Stack>
  );
}

/** Shop shelf "Trứng": the student's egg slots and PET places, then the eggs on sale. */
export function PetEggShelf({ accountId, pet, wallet, actionOf }: Props) {
  const queryClient = useQueryClient();
  // Same cache entry as the event banner: a running EGG_LEGEND event changes the odds shown here.
  const rank = useQuery({ queryKey: studentRankKeys.mine(accountId), queryFn: ({ signal }) => loadMyRank(signal), retry: false });
  const running = (kind: string) => rank.data?.events.find((e) => e.kind === kind && Date.parse(e.startsAt) <= rank.dataUpdatedAt && rank.dataUpdatedAt < Date.parse(e.endsAt));
  const legend = running("EGG_LEGEND");
  const speed = running("EGG_SPEED");
  const odds = eggOdds(legend?.multiplier);
  const legendNote = legend ? `Đang có sự kiện "${legend.title}": Huyền thoại ${percent(eggOdds().S)} → ${percent(odds.S)}, tính lúc mua.` : undefined;
  const petKey = studentPetKeys.mine(accountId);
  const [confirm, setConfirm] = useState<EggOffer | null>(null);
  const [bought, setBought] = useState<PetEgg | null>(null);
  const [opening, setOpening] = useState<PetEgg | null>(null);
  const [hatched, setHatched] = useState<StudentPet["restingPet"]>(null);
  const [releasing, setReleasing] = useState(false);
  const store = (next: StudentPet) => { queryClient.setQueryData(petKey, next); };
  const buy = useMutation({
    mutationFn: buyPetEgg,
    onSuccess: async (egg) => {
      setConfirm(null);
      setBought(egg);
      // The kept degrees can lift it at once: the dialog below already shows that.
      markClimbsSeen(accountId, [...pet.eggs, egg]);
      await Promise.all([queryClient.invalidateQueries({ queryKey: petKey }), queryClient.invalidateQueries({ queryKey: studentWalletKeys.mine(accountId) })]);
    },
  });
  const incubate = useMutation({ mutationFn: incubatePetEgg, onSuccess: (next) => { store(next); setBought(null); } });
  const open = useMutation({
    mutationFn: ({ id, as }: { id: string; as: string | null }) => openPetEgg(id, as),
    onSuccess: (next) => { store(next); setHatched(next.restingPet); },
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
        <Heading title={`Ô trứng của bạn: ${held} / ${EGG_SLOTS}`} note={full ? `${FULL_TEXT}.` : "Mỗi lúc ấp 1 quả, đủ ấm thì tự chuyển sang quả kế tiếp. Mỗi bài đúng từ nửa số câu +1° ở lần nộp đầu, tối đa 3 bài mỗi ngày, làm lại không tính. Giữ chuỗi thêm 1° mỗi ngày."} />
        {speed && Math.round(speed.multiplier) > 1 ? <Typography variant="body2">{`Đang có sự kiện "${speed.title}": mỗi bài +${Math.round(speed.multiplier)}° thay vì 1°.`}</Typography> : null}
        {pet.answerBank > 0 ? <Typography variant="body2">Bạn đang để dành {pet.answerBank}° (tối đa 100°). Mua trứng là được cộng ngay.</Typography> : null}
        <Box sx={cardGrid}>
          {pet.hatched ? null : <Place active art={<EggFigure egg={eggArt(pet)} size={72} />} chip={<TierChip tier={eggTier(pet.eggRarity ?? "C")} />} text={`Đang ấp · ${pet.warmth}° / ${pet.hatchWarmth}°`}><Warmth warmth={pet.warmth} need={pet.hatchWarmth} /></Place>}
          {pet.eggs.map((egg) => {
            const ready = eggReady(egg);
            const active = pet.hatched && egg.incubating && !ready;
            return (
              <Place key={egg.id} active={active} art={<BoughtEgg egg={egg} size={72} />} chip={<TierChip tier={eggTier(egg.rarity)} label={eggLabel(egg)} />}
                text={ready ? (resting ? "Đã đủ ấm, chờ ô nuôi trống" : "Đã đủ ấm, mở được rồi") : `${active ? "Đang ấp" : egg.warmth > 0 ? "Tạm dừng" : "Chờ ấp"} · ${egg.warmth}° / ${egg.need}°${egg.climbs && egg.rarity !== "S" ? ": nở hoặc lên hạng" : ""}`}>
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
        <Heading title="Trứng đang bán" note="Loài và hệ trong trứng ẩn cho đến khi nở." />
        {tetOnSale() ? <RolledOffer {...offerProps(EGG_OFFERS.tet)} odds={odds} note={legendNote}
          text={`Bán đến hết ngày ${inputDateToVi(TET_SALE.to)}. Chỉ trứng này nở ra ${TET_SPECIES.length} PET Tết: ${TET_SPECIES.map((s) => s.name).join(", ")}. Hạng ẩn và lên hạng khi ấp như trứng ngẫu nhiên. Hết ngày bán, trứng đã mua vẫn ấp tiếp.`} /> : null}
        <RolledOffer {...offerProps(EGG_OFFERS.random)} odds={odds} note={legendNote}
          text={`Hạng ẩn, lộ dần khi ấp: đủ ${EGG_NEED.C}°, ${EGG_NEED.B}°, ${EGG_NEED.A}° thì trứng nở hoặc phát sáng lên hạng. Lên Huyền thoại thì nở ở ${EGG_NEED.S}°.`} />
        <Box sx={cardGrid}>
          <OfferCard {...offerProps(EGG_OFFERS.common)} tier="C" egg={TIER_EGG.C} note={`Cần ấm đủ ${EGG_NEED.C}° để nở`} />
          <OfferCard {...offerProps(EGG_OFFERS.rare)} tier="B" egg={TIER_EGG.B} note={`Cần ấm đủ ${EGG_NEED.B}° để nở`} />
          <OfferCard {...offerProps(EGG_OFFERS.epic)} tier="A" egg={TIER_EGG.A} note={`Cần ấm đủ ${EGG_NEED.A}° để nở`} />
          <Stack spacing={1} sx={{ ...card, border: "2px solid", borderColor: tierPaint("S").edge, alignItems: "center", textAlign: "center" }}>
            <Box sx={{ width: "100%", display: "grid", placeItems: "center", borderRadius: `${tokens.radius.control}px`, background: `radial-gradient(circle at 50% 40%, ${tierPaint("S").glow}, ${tierPaint("S").bg})` }}><EggFigure egg={TIER_EGG.S} size={104} /></Box>
            <Typography sx={tokens.type.smallStrong}>Trứng Huyền thoại</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>Cần ấm đủ {EGG_NEED.S}° để nở. Không bán, chỉ có {percent(odds.S)} trong trứng ngẫu nhiên.</Typography>
          </Stack>
        </Box>
      </Stack>

      <ErgDialog open={confirm !== null} onClose={() => setConfirm(null)} maxWidth="xs" fullWidth title={`Mua ${confirm?.name.replace("Trứng", "trứng") ?? "trứng"}?`}
        description={confirm && isRolled(confirm) ? "Hạng và loài ngẫu nhiên theo tỉ lệ dưới đây, lộ dần trong lúc ấp." : undefined}
        actions={<><Button variant="text" onClick={() => setConfirm(null)}>Huỷ</Button><ErgButton loading={buy.isPending} onClick={() => confirm && buy.mutate(confirm.key)}>Mua{confirm ? ` · ${itemPrice(confirm)}` : ""}</ErgButton></>}>
        {confirm ? (
          <Stack spacing={1.25} sx={{ alignItems: "center" }}>
            {isRolled(confirm) ? <><EggFigure egg={rolledArt(confirm)} size={112} /><Odds odds={odds} /></> : null}
            <Line label="Ví sau khi mua" value={after} />
            <Line label="Ô trứng sau khi mua" value={`${held + 1} / ${EGG_SLOTS}${held + 1 >= EGG_SLOTS ? " (đầy)" : ""}`} />
            {resting ? <Typography variant="body2" color="warning.main" sx={{ alignSelf: "stretch" }}>Bạn đã nuôi đủ {PET_PLACES} PET. Trứng đủ ấm phải chờ đến khi có ô nuôi trống mới mở được.</Typography> : null}
            <Typography variant="body2" color="text.secondary" sx={{ alignSelf: "stretch" }}>{held + 1 >= EGG_SLOTS ? "Sau lần mua này ô trứng sẽ đầy. " : ""}Không hoàn lại.</Typography>
          </Stack>
        ) : null}
      </ErgDialog>

      <ErgDialog open={bought !== null} onClose={() => setBought(null)} maxWidth="xs" fullWidth title={bought ? (bought.tet ? "Bạn nhận được trứng Tết!" : bought.climbs ? "Bạn nhận được trứng ngẫu nhiên!" : `Bạn nhận được trứng ${TIER_LABELS[eggTier(bought.rarity)]}!`) : ""}
        description={bought ? `Loài bên trong là bí mật. Mỗi bài +1°, đủ ${bought.need}° là nở${bought.climbs && bought.rarity !== "S" ? " hoặc phát sáng lên hạng" : ""}.` : undefined}
        actions={<>
          {bought && pet.hatched && !bought.incubating && !eggReady(bought) ? <Button variant="outlined" disabled={incubate.isPending} onClick={() => incubate.mutate(bought.id)}>Ấp quả này trước</Button> : null}
          <ErgButton onClick={() => setBought(null)}>Đã hiểu</ErgButton>
        </>}>
        {bought ? (
          <Stack spacing={1} sx={{ alignItems: "center" }}>
            <BoughtEgg egg={bought} size={150} />
            <TierChip tier={eggTier(bought.rarity)} label={eggLabel(bought)} />
            {bought.warmth > 0 ? <Typography variant="body2">Đã cộng sẵn {bought.warmth}° bạn để dành.</Typography> : null}
            <Typography variant="body2" color="text.secondary">{eggReady(bought) ? "Trứng đã đủ ấm, mở được ngay ở ô trứng." : pet.hatched && bought.incubating ? "Trứng đang được ấp." : "Trứng tự ấp khi quả trước đủ ấm."}</Typography>
          </Stack>
        ) : null}
      </ErgDialog>

      {opening ? (
        <PetHatchStage egg={boughtEggArt(opening)} note="Bạn mới vào ô nuôi thứ hai." saving={open.isPending} pet={hatched}
          onOpen={(as) => open.mutate({ id: opening.id, as })} onClose={() => { setOpening(null); setHatched(null); }} />
      ) : null}
      <ErgConfirmDialog open={releasing} title={`Thả ${resting ? petName(resting) : "PET"} đi?`} description={`${resting ? speciesName(resting.species) : "PET"} sẽ đi luôn, không lấy lại được. Ô nuôi trống ra để mở trứng mới.`}
        confirmLabel="Thả đi" destructive loading={release.isPending} onConfirm={() => release.mutate()} onCancel={() => setReleasing(false)} />
    </Stack>
  );
}
