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
import { Row } from "@/features/elearning/student-pet/components/pet-growth";
import { HowItWorks, Meter, panel, PriceButton, RarityChip, SectionTitle, type CardAction } from "@/features/elearning/student-pet/components/pet-shop-kit";
import { cardGrid } from "@/features/elearning/student-pet/components/pet-shop-shelves";
import {
  boughtEggArt, EGG_NEED, eggLabel, eggOdds, EGG_OFFERS, eggReady, EGG_SLOTS, eggArt, eggsHeld, eggTier, itemPrice, markClimbsSeen, PET_PLACES,
  petName, speciesName, TET_EGG_ART, TET_SALE, TET_SPECIES, tetOnSale, TIER_EGG, tierOf, TIER_LABELS, TIER_PAINT, tierPaint, viNumber, type EggOffer, type PetTier,
} from "@/features/elearning/student-pet/pet-model";
import { inputDateToVi } from "@/domain/formatters/format-date";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";
import { ergPetShopTokens as shop } from "@/themes/erg-pet-shop-tokens";

type Props = { accountId: string; pet: StudentPet; wallet: StudentWallet; actionOf: (offer: EggOffer) => CardAction };

const TIERS = ["C", "B", "A", "S"] as const;
const FULL_TEXT = "Ấp nở bớt trứng để mua thêm";
const placeGrid = { display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(auto-fill, minmax(280px, 1fr))" }, gap: 1.25 } as const;

const TierChip = ({ tier, label }: { tier: PetTier; label?: string }) => <RarityChip rarity={TIER_PAINT[tier]} label={label ?? TIER_LABELS[tier]} />;

/** One place of "Ô trứng" or "Ô nuôi": its picture on the rarity's colour, then a chip, one line and its actions. No picture: a free place. */
function Place({ art, tier = "C", chip, text, active = false, children }: { art?: ReactNode; tier?: PetTier; chip?: ReactNode; text: string; active?: boolean; children?: ReactNode }) {
  if (!art) return <Box sx={{ display: "grid", placeItems: "center", minHeight: { xs: 56, sm: 112 }, px: 2, textAlign: "center", border: "2px dashed", borderColor: "divider", borderRadius: `${tokens.radius.card}px`, color: "text.secondary", typography: "body2" }}>{text}</Box>;
  return (
    <Stack direction="row" spacing={1.5} sx={{ ...panel, p: 1.25, alignItems: "center", borderColor: active ? "primary.main" : "divider" }}>
      <Box sx={{ flex: "none", display: "grid", placeItems: "center", width: 92, height: 92, borderRadius: `${tokens.radius.control}px`, background: tierPaint(tier).tint }}>{art}</Box>
      <Stack spacing={0.75} sx={{ flex: 1, minWidth: 0, alignItems: "flex-start" }}>
        {chip}
        <Typography sx={{ ...tokens.type.small, color: "text.secondary" }}>{text}</Typography>
        {children}
      </Stack>
    </Stack>
  );
}

function OfferCard({ tier, title, children }: { tier: PetTier; title: string; children: ReactNode }) {
  return (
    <Stack sx={{ borderRadius: `${tokens.radius.card}px`, border: "1px solid", borderColor: "divider", bgcolor: "background.paper", overflow: "hidden" }}>
      <Box sx={{ display: "grid", placeItems: "center", height: 128, background: tierPaint(tier).tint }}><EggFigure egg={TIER_EGG[tier]} size={108} /></Box>
      <Stack spacing={0.5} sx={{ flex: 1, p: 1.25 }}>
        <Typography variant="subtitle2" component="h3">{title}</Typography>
        {children}
      </Stack>
    </Stack>
  );
}

const percent = (n: number) => `${n.toLocaleString("vi-VN")}%`;

/** One bar cut by each rarity's share, and the numbers under it. onColour: on a rolled egg's painted card. */
const Odds = ({ odds, onColour = false }: { odds: Record<PetTier, number>; onColour?: boolean }) => (
  <Stack sx={{ alignSelf: "stretch" }} spacing={0.75}>
    <Stack direction="row" spacing="2px" aria-hidden sx={{ height: 10, borderRadius: `${tokens.radius.chip}px`, overflow: "hidden" }}>
      {TIERS.map((tier) => <Box key={tier} sx={{ width: `${odds[tier]}%`, minWidth: 6, bgcolor: tierPaint(tier).edge }} />)}
    </Stack>
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, auto)", sm: "repeat(4, auto)" }, justifyContent: "start", columnGap: 2, rowGap: 0.25, ...tokens.type.note }}>
      {TIERS.map((tier) => (
        <Stack key={tier} direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
          <Box aria-hidden sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: tierPaint(tier).edge, border: onColour ? "1px solid" : 0 }} />
          <span>{TIER_LABELS[tier]}</span>
          <b>{percent(odds[tier])}</b>
        </Stack>
      ))}
    </Box>
  </Stack>
);

/** The rarity a fixed egg is sold as. */
const offerTier = (offer: EggOffer): PetTier => (offer.key === EGG_OFFERS.epic.key ? "A" : offer.key === EGG_OFFERS.rare.key ? "B" : "C");
const isRolled = (offer: EggOffer) => offer.key === EGG_OFFERS.random.key || offer.key === EGG_OFFERS.tet.key;
const rolledArt = (offer: EggOffer) => (offer.key === EGG_OFFERS.tet.key ? TET_EGG_ART : "random");

/** An egg whose rarity is rolled: the wide painted card, with its odds. */
function RolledOffer({ offer, text, note, odds, action, busy, onBuy }: { offer: EggOffer; text: string; note?: string; odds: Record<PetTier, number>; action: CardAction; busy: boolean; onBuy: () => void }) {
  const tet = offer.key === EGG_OFFERS.tet.key;
  return (
    <Box sx={{ borderRadius: `${tokens.radius.shell}px`, background: tet ? shop.rolled.tet : shop.rolled.random, color: shop.rolledInk, p: { xs: 1.75, sm: 2.25 } }}>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "96px minmax(0, 1fr)", sm: "148px minmax(0, 1fr) 168px" }, columnGap: 2, rowGap: 1.5, alignItems: "center" }}>
        <Box sx={{ display: "grid", placeItems: "center", "@keyframes eggRock": { "0%, 80%, 100%": { rotate: "0deg" }, "85%": { rotate: "-7deg" }, "90%": { rotate: "7deg" }, "95%": { rotate: "-4deg" } }, animation: "eggRock 4s ease-in-out infinite", transformOrigin: "50% 90%", "@media (prefers-reduced-motion: reduce)": { animation: "none" } }}>
          <Box sx={{ display: { xs: "none", sm: "block" } }}><EggFigure egg={rolledArt(offer)} size={148} /></Box>
          <Box sx={{ display: { xs: "block", sm: "none" } }}><EggFigure egg={rolledArt(offer)} size={100} /></Box>
        </Box>
        <Stack spacing={0.5} sx={{ minWidth: 0 }}>
          <Typography variant="h6" component="h3" sx={{ color: "inherit" }}>{offer.name}</Typography>
          <Typography sx={tokens.type.small}>{text}</Typography>
        </Stack>
        <Box sx={{ gridColumn: { xs: "1 / -1", sm: "3" }, gridRow: { sm: "1 / span 2" } }}><PriceButton price={offer} action={action} disabled={busy} solid onClick={onBuy} /></Box>
        <Stack spacing={1} sx={{ gridColumn: { xs: "1 / -1", sm: "1 / 3" }, p: 1.25, borderRadius: `${tokens.radius.control}px`, bgcolor: shop.rolledShade }}>
          <Odds odds={odds} onColour />
          {note ? <Typography sx={tokens.type.note}>{note}</Typography> : null}
        </Stack>
      </Box>
    </Box>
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
      <Stack spacing={1.25}>
        <SectionTitle title={`Ô trứng của bạn: ${held} / ${EGG_SLOTS}`} aside={full ? <Typography sx={{ ...tokens.type.note, color: "text.secondary" }}>{FULL_TEXT}</Typography> : null} />
        {speed && Math.round(speed.multiplier) > 1 ? <Typography variant="body2">{`Đang có sự kiện "${speed.title}": mỗi bài +${Math.round(speed.multiplier)}° thay vì 1°.`}</Typography> : null}
        {pet.answerBank > 0 ? <Typography variant="body2">Bạn đang để dành {pet.answerBank}° (tối đa 100°). Mua trứng là được cộng ngay.</Typography> : null}
        <Box sx={placeGrid}>
          {pet.hatched ? null : <Place active tier={eggTier(pet.eggRarity ?? "C")} art={<EggFigure egg={eggArt(pet)} size={84} />} chip={<TierChip tier={eggTier(pet.eggRarity ?? "C")} />} text={`Đang ấp · ${pet.warmth}° / ${pet.hatchWarmth}°`}><Meter value={pet.warmth} max={pet.hatchWarmth} label="Độ ấm của trứng" tone="warm" height={8} /></Place>}
          {pet.eggs.map((egg) => {
            const ready = eggReady(egg);
            const active = pet.hatched && egg.incubating && !ready;
            return (
              <Place key={egg.id} active={active || ready} tier={eggTier(egg.rarity)} art={<BoughtEgg egg={egg} size={84} />} chip={<TierChip tier={eggTier(egg.rarity)} label={eggLabel(egg)} />}
                text={ready ? "Đã đủ ấm, mở được rồi" : `${active ? "Đang ấp" : egg.warmth > 0 ? "Tạm dừng" : "Chờ ấp"} · ${egg.warmth}° / ${egg.need}°${egg.climbs && egg.rarity !== "S" ? ": nở hoặc lên hạng" : ""}`}>
                <Meter value={egg.warmth} max={egg.need} label="Độ ấm của trứng" tone="warm" height={8} />
                {ready ? (
                  <Button variant="contained" size="small" disabled={busy} onClick={() => setOpening(egg)}>Mở trứng</Button>
                ) : active ? null : pet.hatched ? (
                  <Button variant="outlined" size="small" disabled={busy} onClick={() => incubate.mutate(egg.id)}>Ấp quả này trước</Button>
                ) : <Typography sx={{ ...tokens.type.note, color: "text.secondary" }}>Tự ấp khi quả đang ấp nở xong.</Typography>}
              </Place>
            );
          })}
          {Array.from({ length: Math.max(0, EGG_SLOTS - held) }, (_, i) => <Place key={i} text="Ô trống, mua trứng bên dưới" />)}
        </Box>
      </Stack>

      <Stack spacing={1.25}>
        <SectionTitle title="Trứng đang bán" />
        {tetOnSale() ? <RolledOffer {...offerProps(EGG_OFFERS.tet)} odds={odds} note={legendNote}
          text={`Bán đến hết ngày ${inputDateToVi(TET_SALE.to)}. Chỉ trứng này nở ra ${TET_SPECIES.length} PET Tết: ${TET_SPECIES.map((s) => s.name).join(", ")}.`} /> : null}
        <RolledOffer {...offerProps(EGG_OFFERS.random)} odds={odds} note={legendNote} text="Có thể ra bất kỳ hạng nào. Hạng lộ dần trong lúc ấp." />
        <Box sx={{ ...cardGrid, gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(4, minmax(0, 1fr))" } }}>
          {([["C", EGG_OFFERS.common], ["B", EGG_OFFERS.rare], ["A", EGG_OFFERS.epic]] as const).map(([tier, offer]) => (
            <OfferCard key={tier} tier={tier} title={offer.name}>
              <Typography sx={{ ...tokens.type.note, color: "text.secondary", flex: 1, pb: 0.5 }}>Ấm đủ {EGG_NEED[tier]}° là nở</Typography>
              <PriceButton price={offer} action={action(offer)} disabled={busy} onClick={() => setConfirm(offer)} />
            </OfferCard>
          ))}
          <OfferCard tier="S" title="Trứng Huyền thoại">
            <Typography sx={{ ...tokens.type.note, color: "text.secondary", flex: 1 }}>Ấm đủ {EGG_NEED.S}° là nở. Không bán, chỉ có {percent(odds.S)} trong trứng ngẫu nhiên.</Typography>
          </OfferCard>
        </Box>
      </Stack>

      <HowItWorks title="Ấp trứng thế nào?">
        <Row left="Mỗi bài đúng từ nửa số câu, ở lần nộp đầu (làm lại không tính)" right="+1°" strong />
        <Row left="Mỗi ngày tính nhiều nhất" right="3 bài" strong />
        <Row left="Mỗi ngày giữ được chuỗi nộp bài" right="+1°" strong />
        <Typography variant="body2" color="text.secondary">Mỗi lúc ấp 1 quả, đủ ấm thì tự chuyển sang quả kế tiếp.</Typography>
        <Typography variant="body2" color="text.secondary">Trứng ngẫu nhiên và trứng Tết: đủ {EGG_NEED.C}°, {EGG_NEED.B}°, {EGG_NEED.A}° thì trứng nở hoặc phát sáng lên hạng. Lên Huyền thoại thì nở ở {EGG_NEED.S}°. Hết ngày bán, trứng Tết đã mua vẫn ấp tiếp.</Typography>
        <Typography variant="body2" color="text.secondary">Loài và hệ trong trứng ẩn cho đến khi nở. PET đi cùng lên cấp, biết đói và thưởng XP; PET nghỉ giữ nguyên, không đói.</Typography>
      </HowItWorks>

      <ErgDialog open={confirm !== null} onClose={() => setConfirm(null)} maxWidth="xs" fullWidth title={`Mua ${confirm?.name.replace("Trứng", "trứng") ?? "trứng"}?`}
        description={confirm && isRolled(confirm) ? "Hạng và loài ngẫu nhiên theo tỉ lệ dưới đây, lộ dần trong lúc ấp." : undefined}
        actions={<><Button variant="text" onClick={() => setConfirm(null)}>Huỷ</Button><ErgButton loading={buy.isPending} onClick={() => confirm && buy.mutate(confirm.key)}>Mua{confirm ? ` · ${itemPrice(confirm)}` : ""}</ErgButton></>}>
        {confirm ? (
          <Stack spacing={1.25} sx={{ alignItems: "center" }}>
            <EggFigure egg={isRolled(confirm) ? rolledArt(confirm) : TIER_EGG[offerTier(confirm)]} size={120} />
            {isRolled(confirm) ? <Odds odds={odds} /> : null}
            <Box sx={{ alignSelf: "stretch" }}><Row left="Ví sau khi mua" right={after} strong /></Box>
            <Box sx={{ alignSelf: "stretch" }}><Row left="Ô trứng sau khi mua" right={`${held + 1} / ${EGG_SLOTS}${held + 1 >= EGG_SLOTS ? " (đầy)" : ""}`} strong /></Box>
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
