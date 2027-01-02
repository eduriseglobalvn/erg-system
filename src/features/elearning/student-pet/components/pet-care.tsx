import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import MenuBookRoundedIcon from "@mui/icons-material/MenuBookRounded";

import { ErgButton } from "@/components/erg-mui";
import { formatDateVi } from "@/domain/formatters/format-date";
import type { PetEvent, StudentPet } from "@/features/elearning/student-pet/api/student-pet-api";
import { BoughtEgg } from "@/features/elearning/student-pet/components/pet-art";
import { Row } from "@/features/elearning/student-pet/components/pet-growth";
import { HowItWorks, Meter, panel, PriceButton, ShopArt, type CardAction } from "@/features/elearning/student-pet/components/pet-shop-kit";
import {
  eggReady, eggTier, FOOD, HAND_IN_EXP_MAX, handInsToNext, HUNGRY_BELOW, MOOD_LABELS, petMood, petName, PRACTICE_EXP_PER_DAY, ROAM_FROM_STAGE, signed, SLEEP_AFTER_DAYS,
  STAGE_FROM, stageSpan, stageUnlock, streakWeek, tierPaint, viNumber, WAKE_FULLNESS,
} from "@/features/elearning/student-pet/pet-model";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";
import { ergPetShopTokens as shop } from "@/themes/erg-pet-shop-tokens";

type Props = {
  pet: StudentPet;
  foodAction: CardAction;
  busy: boolean;
  feeding: boolean;
  onBuyFood: () => void;
  onShowEggs: () => void;
  onFeed: () => void;
  onDoAssignments: () => void;
  onShowCollection: () => void;
  /** The PET runs around by itself; null before level 2, when it cannot yet. */
  roaming: boolean | null;
  onToggleRoam: () => void;
};

/** A row of the egg's "Gần đây" list (rows written under older rules keep their numbers). */
function eventText(e: PetEvent): [string, string] {
  const day = formatDateVi(e.at).slice(0, 5);
  if (e.kind === "FEED") return [`${day} · Cho ăn 1 hạt`, "+25% no bụng"];
  if (e.kind === "HUNGER") return [`${day} · Hết ngày còn bài chưa nộp`, "−20% no bụng"];
  if (e.kind === "STREAK") return [`${day} · Giữ chuỗi ngày thứ ${e.streak ?? ""}`, e.warmthDelta !== 0 ? signed(e.warmthDelta, "°") : "Chuỗi"];
  if (e.kind === "GIFT") return [`${day} · Quà mừng bạn quay lại`, "+1 trứng"];
  if (e.kind === "LEFT") return [`${day} · PET rời đi, nhận trứng mới`, "Trứng mới"];
  if (e.kind === "PRACFIX") return [`${day} · Bù trứng Tự ôn`, signed(e.warmthDelta, "°")];
  if (e.kind === "PRACTICE") return [`${day} · Tự ôn`, e.growthDelta !== 0 ? signed(e.growthDelta, " EXP") : signed(e.warmthDelta, "°")];
  const what = `${day} · ${e.assignmentTitle ?? "Bài tập"}${e.kind === "MISSED" ? " · bỏ bài" : ""}`;
  if (e.warmthDelta !== 0) return [what, signed(e.warmthDelta, "°")];
  if (e.growthDelta !== 0) return [what, signed(e.growthDelta, " EXP")];
  return [what, e.kind === "MISSED" ? "PET buồn" : "0°"];
}

/** One card a day while fullness sits at 0%; from day 3 the PET sleeps until the next hand-in (owner 24/12/2026: it no longer leaves). */
function HungerWarning({ pet, canBuyFood, onDoAssignments }: { pet: StudentPet; canBuyFood: boolean; onDoAssignments: () => void }) {
  const name = petName(pet);
  const asleep = pet.hungryDays >= SLEEP_AFTER_DAYS;
  const today = formatDateVi(new Date()).slice(0, 5);
  return (
    <Stack spacing={1} role="alert" sx={{ p: 1.5, borderRadius: `${tokens.radius.card}px`, bgcolor: tokens.statusTint.warning.bg, color: tokens.statusTint.warning.color }}>
      <Typography sx={tokens.type.label}>{asleep ? `${name} đang ngủ đông` : `${name} đói ${pet.hungryDays} ngày rồi, còn ${SLEEP_AFTER_DAYS - pet.hungryDays} ngày nữa là ngủ đông`}</Typography>
      <Typography variant="body2">
        {asleep
          ? `${name} không mất đi đâu cả. Nộp 1 bài là ${name} thức dậy, no bụng về ${WAKE_FULLNESS}%. Trong lúc ngủ không có thưởng XP.`
          : pet.seeds > 0
            ? `No bụng 0%. Cho ${name} ăn 1 hạt ngay hôm nay ${today}.`
            : canBuyFood ? `No bụng 0%, bạn hết hạt. Mua thức ăn ${FOOD.coins} xu ngay bên dưới, hoặc nộp 1 bài đúng hạn để có hạt.` : `No bụng 0%, bạn hết hạt. Nộp 1 bài đúng hạn để có hạt rồi cho ${name} ăn trong hôm nay ${today}.`}
      </Typography>
      <Stack direction="row" spacing={0.5}>
        {Array.from({ length: SLEEP_AFTER_DAYS }, (_, i) => (
          <Box key={i} sx={{ flex: 1, height: 6, borderRadius: tokens.radius.chip, bgcolor: i < pet.hungryDays ? tokens.statusTint.warning.dot : "divider" }} />
        ))}
      </Stack>
      {pet.seeds > 0 && !asleep ? null : <Button variant="outlined" color="inherit" size="small" onClick={onDoAssignments} sx={{ alignSelf: "flex-start" }}>Làm bài ngay</Button>}
    </Stack>
  );
}

function StreakWeek({ pet }: { pet: StudentPet }) {
  return (
    <Stack spacing={0.75}>
      <Typography sx={tokens.type.smallStrong}>Chuỗi {pet.streak} ngày liền</Typography>
      <Stack direction="row" spacing={0.5} aria-label={`Chuỗi ${pet.streak} ngày, 7 ngày gần nhất`}>
        {streakWeek(pet.streakDays).map((d) => (
          <Stack key={d.day} spacing={0.5} sx={{ flex: 1, alignItems: "center" }}>
            <Box aria-label={`${d.label}: ${d.done ? "đã nộp" : "chưa nộp"}`} sx={{ display: "grid", placeItems: "center", width: 30, height: 30, borderRadius: "50%", background: d.done ? shop.meter.warm : undefined, bgcolor: d.done ? undefined : "action.hover", color: "common.white", outline: d.today ? "2px solid" : "none", outlineColor: "primary.main", outlineOffset: 2 }}>
              {d.done ? <CheckRoundedIcon sx={{ fontSize: tokens.size.iconSm }} /> : null}
            </Box>
            <Typography sx={{ ...tokens.type.micro, color: d.today ? "text.primary" : "text.secondary" }}>{d.label}</Typography>
          </Stack>
        ))}
      </Stack>
    </Stack>
  );
}

const Chip = ({ good = false, children }: { good?: boolean; children: ReactNode }) => (
  <Box component="span" sx={{ ...tokens.type.label, px: 1.25, py: 0.5, borderRadius: `${tokens.radius.chip}px`, bgcolor: good ? tokens.statusTint.success.bg : tokens.statusTint.neutral.bg, color: good ? tokens.statusTint.success.color : tokens.statusTint.neutral.color }}>{children}</Box>
);

const EVENT_ART: Record<string, string> = { FEED: "seed", GIFT: "gem", STREAK: "coin" };

/** The six levels as a path: done, the one it is at, the ones ahead. */
function LevelPath({ stage }: { stage: number }) {
  return (
    <Stack direction="row" sx={{ alignItems: "center", width: "100%" }}>
      {STAGE_FROM.map((from, i) => {
        const level = i + 1;
        const here = level === stage;
        return (
          <Box key={from} sx={{ display: "flex", alignItems: "center", flex: i ? 1 : "none" }}>
            {i ? <Box sx={{ flex: 1, height: 4, bgcolor: level <= stage ? shop.levelInk : "divider" }} /> : null}
            <Stack component="span" sx={{ flex: "none", width: here ? 40 : 28, height: here ? 40 : 28, borderRadius: "50%", alignItems: "center", justifyContent: "center", ...(here ? tokens.type.smallStrong : tokens.type.label), background: level <= stage ? shop.meter.level : undefined, bgcolor: level <= stage ? undefined : "action.hover", color: level <= stage ? "common.white" : "text.secondary", boxShadow: here ? shop.levelRing : undefined }}>{level}</Stack>
          </Box>
        );
      })}
    </Stack>
  );
}

/** The shop's first shelf: how the PET (or the egg) is doing, feeding, its level and what happened lately. */
export function PetCare({ pet, foodAction, busy, feeding, onFeed, onBuyFood, onDoAssignments, onShowCollection, onShowEggs, roaming, onToggleRoam }: Props) {
  const mood = petMood(pet);
  const name = petName(pet);
  const recent = pet.recent.slice(0, 5);
  const span = stageSpan(pet);
  const low = pet.fullness < HUNGRY_BELOW;
  // A full egg waiting to be opened comes before the one being filled.
  const incubating = pet.eggs.find(eggReady) ?? pet.eggs.find((egg) => egg.incubating);
  return (
    <Stack spacing={1.5}>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(2, minmax(0, 1fr))" }, gap: 1.5, alignItems: "start" }}>
        {pet.hatched ? (
          <Stack spacing={1.5} sx={panel}>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
              <ShopArt name="food" size={64} />
              <Stack spacing={0.75} sx={{ flex: 1, minWidth: 0 }}>
                <Stack direction="row" spacing={1} sx={{ alignItems: "baseline", justifyContent: "space-between" }}>
                  <Typography variant="subtitle1" component="h2">No bụng</Typography>
                  <Typography sx={{ ...tokens.type.stat, color: low ? "error.main" : "text.primary" }}>{pet.fullness}%</Typography>
                </Stack>
                <Meter value={pet.fullness} label="No bụng" tone="food" />
              </Stack>
            </Stack>
            <Stack direction="row" sx={{ gap: 0.75, flexWrap: "wrap" }}>
              <Chip>{MOOD_LABELS[mood]}</Chip>
              <Chip good={pet.bonusPct > 0}>{pet.bonusPct > 0 ? `Thưởng +${pet.bonusPct}% XP` : "Chưa thưởng XP"}</Chip>
            </Stack>
            <Typography variant="body2" color="text.secondary">Hết ngày mà còn bài chưa nộp thì no bụng giảm 20%, kể cả hôm đó đã cho ăn. Nộp hết bài thì không giảm.</Typography>
            {pet.fullness === 0 && pet.hungryDays > 0 ? <HungerWarning pet={pet} canBuyFood={foodAction.kind === "buy"} onDoAssignments={onDoAssignments} /> : null}
            {pet.fullness < 100 && pet.fullness + FOOD.fullness > 100 ? <Typography variant="body2">{name} gần no rồi: cho ăn lúc này chỉ thêm {100 - pet.fullness}%, không đủ {FOOD.fullness}%.</Typography> : null}
            <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 1 }}>
              <Stack spacing={0.5}>
                <ErgButton loading={feeding} disabled={busy || pet.seeds < 1 || pet.fullness >= 100} onClick={onFeed} sx={{ minHeight: 44 }}>Cho ăn 1 hạt</ErgButton>
                <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", justifyContent: "center", ...tokens.type.note, color: "text.secondary" }}><ShopArt name="seed" size={18} /><span>Bạn có <b>{pet.seeds} hạt</b></span></Stack>
              </Stack>
              <Stack spacing={0.5}>
                <PriceButton price={FOOD} action={foodAction} disabled={busy} onClick={onBuyFood} />
                <Typography sx={{ ...tokens.type.note, color: "text.secondary", textAlign: "center" }}>Mua thức ăn khi hết hạt</Typography>
              </Stack>
            </Box>
          </Stack>
        ) : (
          <Stack spacing={1.5} sx={panel}>
            <Stack direction="row" spacing={1} sx={{ alignItems: "baseline", justifyContent: "space-between" }}>
              <Typography variant="subtitle1" component="h2">Độ ấm của trứng</Typography>
              <Typography sx={tokens.type.stat}>{pet.warmth}°<Box component="span" sx={{ ...tokens.type.small, color: "text.secondary" }}>/{pet.hatchWarmth}°</Box></Typography>
            </Stack>
            <Meter value={pet.warmth} max={pet.hatchWarmth} label="Độ ấm của trứng" tone="warm" />
            <Typography variant="body2" color="text.secondary">Mỗi bài đúng từ nửa số câu làm trứng ấm thêm 1°. Đủ {pet.hatchWarmth}° là trứng nở.</Typography>
            <StreakWeek pet={pet} />
            <ErgButton onClick={onDoAssignments} sx={{ minHeight: 44 }}>Làm bài để ấp trứng</ErgButton>
          </Stack>
        )}

        {pet.hatched ? (
          <Stack spacing={1.5} sx={panel}>
            <Stack direction="row" spacing={1} sx={{ alignItems: "baseline", justifyContent: "space-between" }}>
              <Typography variant="subtitle1" component="h2">Cấp {pet.stage}</Typography>
              <Typography sx={tokens.type.smallStrong}>{span ? `${viNumber(span.done)} / ${viNumber(span.total)} EXP` : `${viNumber(pet.growth)} EXP`}</Typography>
            </Stack>
            <ButtonBase aria-label="Xem 6 cấp của PET trong bộ sưu tập" onClick={onShowCollection} sx={{ borderRadius: `${tokens.radius.control}px`, py: 0.5 }}><LevelPath stage={pet.stage} /></ButtonBase>
            <Meter value={span ? span.done : 1} max={span ? span.total : 1} label="Tiến độ lên cấp" tone="level" />
            {span ? (
              <Box>
                <Typography variant="body2">Lên cấp {pet.stage + 1}: <b>{stageUnlock(pet.stage + 1, pet.species)}</b></Typography>
                <Typography sx={{ ...tokens.type.small, color: "text.secondary" }}>Còn {viNumber(span.total - span.done)} EXP, khoảng {handInsToNext(span.total - span.done)} bài điểm 10</Typography>
              </Box>
            ) : <Typography variant="body2" color="text.secondary">Đã đạt cấp cao nhất.</Typography>}
          </Stack>
        ) : null}

        {pet.hatched && incubating ? (
          <ButtonBase onClick={onShowEggs} sx={{ ...panel, gap: 1.5, justifyContent: "flex-start", textAlign: "left" }}>
            <Box sx={{ flex: "none", display: "grid", placeItems: "center", width: 64, height: 64, borderRadius: `${tokens.radius.control}px`, background: tierPaint(eggTier(incubating.rarity)).tint }}><BoughtEgg egg={incubating} size={58} /></Box>
            <Stack spacing={0.75} sx={{ flex: 1, minWidth: 0 }}>
              <Stack direction="row" spacing={1} sx={{ alignItems: "baseline", justifyContent: "space-between" }}>
                <Typography variant="subtitle2" component="h2">{eggReady(incubating) ? "Trứng đủ ấm, mở thôi!" : "Trứng đang ấp"}</Typography>
                <Typography sx={tokens.type.smallStrong}>{incubating.warmth}° / {incubating.need}°</Typography>
              </Stack>
              <Meter value={incubating.warmth} max={incubating.need} label="Độ ấm của trứng đang ấp" tone="warm" height={8} />
            </Stack>
            <ChevronRightRoundedIcon sx={{ color: "text.secondary" }} />
          </ButtonBase>
        ) : null}

        {roaming === null ? null : (
          <Stack direction="row" spacing={1.5} sx={{ ...panel, alignItems: "center" }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="subtitle2" component="h2" id="pet-roam">Cho {name} chạy nhảy</Typography>
              <Typography sx={{ ...tokens.type.small, color: "text.secondary" }}>{roaming ? "Đang tự chạy quanh màn hình ở mọi trang." : "Đang đứng yên một chỗ. Giữ và kéo để đổi chỗ."}</Typography>
            </Box>
            <Switch checked={roaming} onChange={onToggleRoam} slotProps={{ input: { "aria-labelledby": "pet-roam" } }} />
          </Stack>
        )}
      </Box>

      <Stack spacing={1} sx={panel}>
        <Typography variant="subtitle1" component="h2">Gần đây</Typography>
        {recent.length ? recent.map((e) => {
          const [left, right] = eventText(e);
          const lost = right.startsWith("−");
          return (
            <Stack key={e.id} direction="row" spacing={1.25} sx={{ alignItems: "center", py: 0.25 }}>
              <Box sx={{ flex: "none", display: "grid", placeItems: "center", width: 32, height: 32, borderRadius: "50%", bgcolor: "action.hover" }}>
                {EVENT_ART[e.kind] ? <ShopArt name={EVENT_ART[e.kind]} size={22} /> : <MenuBookRoundedIcon sx={{ fontSize: tokens.size.iconSm, color: "primary.main" }} />}
              </Box>
              <Typography variant="body2" sx={{ flex: 1, minWidth: 0 }}>{left}</Typography>
              <Typography sx={{ ...tokens.type.smallStrong, flex: "none", color: lost ? "error.main" : right.startsWith("+") ? "success.main" : "text.secondary" }}>{right}</Typography>
            </Stack>
          );
        }) : <Typography variant="body2" color="text.secondary">Chưa có gì. Nộp bài là có dòng đầu tiên.</Typography>}
      </Stack>

      {pet.hatched ? (
        <HowItWorks title="Nuôi PET thế nào?">
          <Row left="Mỗi bài nộp đúng hạn tặng" right="1 đến 3 hạt" strong />
          <Row left="Cho ăn 1 hạt (không cộng EXP)" right="+25% no bụng" strong />
          <Row left="Hết ngày còn bài chưa nộp, dù 1 hay nhiều bài" right="−20% no bụng" strong />
          <Row left="Bỏ bài quá hạn" right="PET buồn, tắt thưởng XP" strong />
          <Row left={`Đói 0% suốt ${SLEEP_AFTER_DAYS} ngày: ${name} ngủ đông, nộp 1 bài là thức`} right="Không mất PET" strong />
          <Row left="Mỗi bài nộp lần đầu: điểm hệ 10 × 2" right={`Tối đa +${HAND_IN_EXP_MAX} EXP`} strong />
          <Row left="Tự ôn: mỗi câu đúng +1" right={`Tối đa +${PRACTICE_EXP_PER_DAY} EXP mỗi ngày`} strong />
          <Typography variant="body2" color="text.secondary">Không bao giờ tụt cấp. Thưởng XP tắt khi PET đói hoặc buồn.{pet.stage < ROAM_FROM_STAGE ? ` Lên cấp ${ROAM_FROM_STAGE}, ${name} sẽ tự chạy nhảy quanh màn hình.` : ""}</Typography>
        </HowItWorks>
      ) : (
        <HowItWorks title="Ấp trứng thế nào?">
          <Row left="Mỗi bài tập, lần nộp đầu, đúng từ nửa số câu" right="+1°" strong />
          <Row left="Mỗi phần tự ôn, lần đầu trong tuần đúng từ nửa số câu" right="+1°" strong />
          <Row left="Mỗi ngày tính nhiều nhất, gồm cả bài tập và tự ôn" right="3 bài" strong />
          <Row left="Mỗi ngày giữ được chuỗi nộp bài" right="+1°" strong />
          <Row left="Bỏ bài, sai quá nửa hoặc nộp bừa: không cộng, không trừ" right="0" strong />
          <Typography variant="body2" color="text.secondary">Quả trứng ở góc màn hình ở mọi trang. Giữ và kéo để đổi chỗ.</Typography>
        </HowItWorks>
      )}
    </Stack>
  );
}
