import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { ErgButton } from "@/components/erg-mui";
import { formatDateVi } from "@/domain/formatters/format-date";
import type { PetEvent, StudentPet } from "@/features/elearning/student-pet/api/student-pet-api";
import { Bar, PetGrowth, Row } from "@/features/elearning/student-pet/components/pet-growth";
import {
  eggTier, HAND_IN_EXP_MAX, MOOD_LABELS, petLine, petMood, petName, PRACTICE_EXP_PER_DAY, signed, SLEEP_AFTER_DAYS,
  STAGE_FROM, streakWeek, TIER_LABELS, viNumber, WAKE_FULLNESS,
} from "@/features/elearning/student-pet/pet-model";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";

type Props = {
  pet: StudentPet;
  feeding: boolean;
  onFeed: () => void;
  onDoAssignments: () => void;
  onShowCollection: () => void;
  /** The PET runs around by itself; null before level 2, when it cannot yet. */
  roaming: boolean | null;
  onToggleRoam: () => void;
};

const Caption = ({ children }: { children: string }) => <Typography sx={{ ...tokens.type.label, color: "text.secondary", textTransform: "uppercase" }}>{children}</Typography>;

/** A row of the egg's "Gần đây" list (rows written under older rules keep their numbers). */
function eventText(e: PetEvent): [string, string] {
  const day = formatDateVi(e.at).slice(0, 5);
  if (e.kind === "FEED") return [`${day} · Cho ăn 1 hạt`, "+25%"];
  if (e.kind === "STREAK") return [`${day} · Giữ chuỗi ngày thứ ${e.streak ?? ""}`, e.warmthDelta !== 0 ? signed(e.warmthDelta, "°") : "Chuỗi"];
  if (e.kind === "GIFT") return [`${day} · Quà mừng bạn quay lại`, "+1 trứng"];
  if (e.kind === "LEFT") return [`${day} · PET rời đi, nhận trứng mới`, "Trứng mới"];
  if (e.kind === "PRACFIX") return [`${day} · Bù trứng Tự ôn`, signed(e.warmthDelta, "°")];
  if (e.kind === "PRACTICE") return [`${day} · Tự ôn`, e.growthDelta !== 0 ? signed(e.growthDelta, " EXP") : signed(e.warmthDelta, "°")];
  const what = `${day} · ${e.assignmentTitle ?? "Bài tập"}${e.kind === "MISSED" ? " · bỏ bài" : ""}`;
  if (e.warmthDelta !== 0) return [what, signed(e.warmthDelta, "°")];
  if (e.growthDelta !== 0) return [what, signed(e.growthDelta, " EXP")];
  return [what, e.kind === "MISSED" ? "Không trừ" : "0°"];
}

/** One card a day while fullness sits at 0%; from day 3 the PET sleeps until the next hand-in (owner 24/12/2026: it no longer leaves). */
function HungerWarning({ pet, onDoAssignments }: { pet: StudentPet; onDoAssignments: () => void }) {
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
            : `No bụng 0%, bạn hết hạt. Nộp 1 bài đúng hạn để có hạt rồi cho ${name} ăn trong hôm nay ${today}.`}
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

function EggBody({ pet }: { pet: StudentPet }) {
  const week = streakWeek(pet.streakDays);
  return (
    <>
      <Stack spacing={0.75}>
        <Typography variant="body2" sx={{ fontWeight: tokens.type.label.fontWeight }}>Chuỗi {pet.streak} ngày liền</Typography>
        <Stack direction="row" spacing={0.5} aria-label={`Chuỗi ${pet.streak} ngày, 7 ngày gần nhất`}>
          {week.map((d) => (
            <Stack key={d.day} spacing={0.25} sx={{ flex: 1, alignItems: "center" }}>
              <Box aria-label={`${d.label}: ${d.done ? "đã nộp" : "chưa nộp"}`} sx={{ width: "100%", height: 8, borderRadius: tokens.radius.chip, bgcolor: d.done ? "primary.main" : "divider", outline: d.today ? "2px solid" : "none", outlineColor: "primary.light", outlineOffset: 1 }} />
              <Typography sx={{ ...tokens.type.small, color: d.today ? "text.primary" : "text.secondary" }}>{d.label}</Typography>
            </Stack>
          ))}
        </Stack>
      </Stack>
      <Stack spacing={0.75}>
        <Caption>Làm bài làm trứng ấm lên</Caption>
        <Row left="Mỗi bài tập, lần nộp đầu, đúng từ nửa số câu" right="+1°" />
        <Row left="Mỗi phần tự ôn, lần đầu trong tuần đúng từ nửa số câu" right="+1°" />
        <Row left="Mỗi ngày tính nhiều nhất, gồm cả bài tập và tự ôn" right="3 bài" />
        <Row left="Mỗi ngày giữ được chuỗi nộp bài" right="+1°" />
        <Row left="Bỏ bài, sai quá nửa hoặc nộp bừa: không cộng, không trừ" right="0" />
      </Stack>
    </>
  );
}

const card = { p: 2, borderRadius: `${tokens.radius.card}px`, border: "1px solid", borderColor: "divider", bgcolor: "background.paper" } as const;

/** The shop's first shelf: how the PET (or the egg) is doing, feeding, its level and what happened lately. */
export function PetCare({ pet, feeding, onFeed, onDoAssignments, onShowCollection, roaming, onToggleRoam }: Props) {
  const mood = petMood(pet);
  const name = petName(pet);
  const recent = pet.recent.slice(0, 5);
  // A full egg waiting to be opened comes before the one being filled.
  const incubating = pet.eggs.find((egg) => egg.warmth >= egg.need) ?? pet.eggs.find((egg) => egg.incubating);
  return (
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(2, minmax(0, 1fr))" }, gap: 1.5, alignItems: "start" }}>
      {pet.hatched ? (
        <Stack spacing={1.25} sx={card}>
          <Caption>Tình trạng</Caption>
          <Typography variant="body2">{petLine(mood)}</Typography>
          <Row left={MOOD_LABELS[mood]} right={pet.bonusPct > 0 ? `Thưởng +${pet.bonusPct}% XP` : "Chưa thưởng XP"} strong />
          {pet.fullness === 0 && pet.hungryDays > 0 ? <HungerWarning pet={pet} onDoAssignments={onDoAssignments} /> : null}
          <Row left="No bụng" right={`${pet.fullness}%`} strong />
          <Bar value={pet.fullness} label="No bụng" color={pet.fullness < 30 ? tokens.statusTint.warning.dot : "primary.main"} />
          <Row left="Mỗi ngày còn bài chưa nộp" right="−20%" />
          <Row left="Cho ăn 1 hạt" right="+25%" />
          <Row left={`Đói 0% suốt ${SLEEP_AFTER_DAYS} ngày: ${name} ngủ đông, nộp 1 bài là thức`} right="không mất PET" />
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
            <Typography variant="body2" sx={{ flex: 1 }}>Bạn có <b>{pet.seeds} hạt</b>. Mỗi bài nộp đúng hạn tặng 1 đến 3 hạt.</Typography>
            <ErgButton loading={feeding} disabled={pet.seeds < 1 || pet.fullness >= 100} onClick={onFeed}>Cho ăn 1 hạt</ErgButton>
          </Stack>
        </Stack>
      ) : (
        <Stack spacing={1.25} sx={card}>
          <Caption>Ấp trứng</Caption>
          <Typography sx={tokens.type.stat}>{pet.warmth}°<Box component="span" sx={{ ...tokens.type.small, color: "text.secondary" }}>/{pet.hatchWarmth}°</Box></Typography>
          <Bar value={(pet.warmth / pet.hatchWarmth) * 100} label="Độ ấm của trứng" />
          <Typography variant="body2" color="text.secondary">Mỗi bài đúng từ nửa số câu làm trứng ấm thêm 1°, tối đa 3 bài mỗi ngày. Giữ chuỗi thêm 1° mỗi ngày. Đủ {pet.hatchWarmth}° là trứng nở.</Typography>
          <EggBody pet={pet} />
          <ErgButton onClick={onDoAssignments}>Làm bài để ấp trứng</ErgButton>
        </Stack>
      )}

      {pet.hatched ? (
        <Stack spacing={1.25} sx={card}>
          <Caption>Cấp độ</Caption>
          <PetGrowth pet={pet} />
          <ButtonBase aria-label="Xem 6 cấp của PET trong bộ sưu tập" onClick={onShowCollection} sx={{ display: "flex", gap: 0.5, borderRadius: `${tokens.radius.control}px` }}>
            {STAGE_FROM.map((from, i) => (
              <Stack key={from} sx={{ flex: 1, alignItems: "center", py: 0.5, borderRadius: `${tokens.radius.control}px`, bgcolor: i + 1 === pet.stage ? tokens.color.primarySofter : "transparent", color: i + 1 <= pet.stage ? "text.primary" : "text.secondary" }}>
                <Typography sx={tokens.type.smallStrong}>Cấp {i + 1}</Typography>
                <Typography sx={{ ...tokens.type.small, color: "text.secondary" }}>{viNumber(from)}</Typography>
              </Stack>
            ))}
          </ButtonBase>
          <Row left="Mỗi bài nộp (lần đầu): điểm hệ 10 × 2" right={`tối đa +${HAND_IN_EXP_MAX}`} />
          <Row left="Tự ôn: mỗi câu đúng +1" right={`tối đa +${PRACTICE_EXP_PER_DAY} mỗi ngày`} />
          <Row left="Cho ăn không cộng EXP" right="0" />
          {incubating ? (
            <>
              <Row left={`Trứng ${TIER_LABELS[eggTier(incubating.rarity)]} đang ấp`} right={incubating.warmth >= incubating.need ? (pet.restingPet ? "Đủ ấm, chờ ô nuôi trống" : "Đủ ấm, mở ở kệ Trứng") : `${incubating.warmth}° / ${incubating.need}°`} strong />
              <Bar value={(incubating.warmth / incubating.need) * 100} label="Độ ấm của trứng đang ấp" />
            </>
          ) : null}
        </Stack>
      ) : null}

      <Stack spacing={1.25} sx={card}>
        <Caption>Gần đây</Caption>
        {recent.length ? recent.map((e) => { const [l, r] = eventText(e); return <Row key={e.id} left={l} right={r} strong />; }) : <Typography variant="body2" color="text.secondary">Chưa có gì. Nộp bài là có dòng đầu tiên.</Typography>}
      </Stack>

      <Stack spacing={1.25} sx={card}>
        <Caption>Trên màn hình</Caption>
        <Typography variant="body2" color="text.secondary">{pet.hatched ? `${name} ở góc màn hình ở mọi trang: tự chơi, trò chuyện, đòi ăn khi đói và xem bạn làm bài. Bấm vào ${name} để trò chuyện, giữ và kéo để đổi chỗ.` : "Quả trứng ở góc màn hình ở mọi trang. Giữ và kéo để đổi chỗ."}</Typography>
        {roaming === null ? (pet.hatched ? <Typography variant="body2" color="text.secondary">Lên cấp 2, {name} sẽ tự chạy nhảy quanh màn hình.</Typography> : null) : (
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
            <Typography variant="body2" sx={{ flex: 1 }}>{roaming ? `${name} đang tự chạy nhảy quanh màn hình.` : `${name} đang đứng yên một chỗ.`}</Typography>
            <Button variant="outlined" size="small" aria-pressed={roaming} onClick={onToggleRoam}>{roaming ? "Cho đứng yên" : "Cho chạy nhảy"}</Button>
          </Stack>
        )}
      </Stack>
    </Box>
  );
}
