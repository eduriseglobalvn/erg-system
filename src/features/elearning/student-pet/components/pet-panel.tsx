import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";

import { ErgButton, ErgIconButton } from "@/components/erg-mui";
import { formatDateVi } from "@/domain/formatters/format-date";
import type { PetEvent, StudentPet } from "@/features/elearning/student-pet/api/student-pet-api";
import type { StudentWallet } from "@/features/elearning/student-pet/api/student-wallet-api";
import { PetFigure } from "@/features/elearning/student-pet/components/pet-art";
import { Bar, PetGrowth, Row } from "@/features/elearning/student-pet/components/pet-growth";
import {
  eggArt, eggTier, HAND_IN_EXP_MAX, MOOD_LABELS, petLine, petMood, petName, PRACTICE_EXP_PER_DAY, signed, SLEEP_AFTER_DAYS, speciesName,
  STAGE_FROM, STAGE_NAMES, STAGE_SHORT, streakWeek, TIER_LABELS, viNumber, WAKE_FULLNESS,
} from "@/features/elearning/student-pet/pet-model";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";

type Props = {
  pet: StudentPet;
  feeding: boolean;
  /** Just fed: the PET plays its eat motion. */
  eating: boolean;
  /** Undefined while it loads. */
  wallet: StudentWallet | undefined;
  onShowShop: () => void;
  onFeed: () => void;
  onHideToday: () => void;
  onClose: () => void;
  onDoAssignments: () => void;
  onShowCollection: () => void;
  /** The PET wanders by itself; null before stage 2, when it cannot yet. */
  roaming: boolean | null;
  onToggleRoam: () => void;
};

const Caption = ({ children }: { children: string }) => <Typography sx={{ ...tokens.type.label, color: "text.secondary", textTransform: "uppercase" }}>{children}</Typography>;

/** A row of the egg's "Gần đây" list (rows written under older rules keep their numbers). */
function eventText(e: PetEvent): [string, string] {
  const day = formatDateVi(e.at).slice(0, 5);
  if (e.kind === "FEED") return [`${day} · Cho ăn 1 hạt`, "+25%"];
  if (e.kind === "STREAK") return [`${day} · Giữ chuỗi ngày thứ ${e.streak ?? ""}`, "Chuỗi"];
  if (e.kind === "GIFT") return [`${day} · Quà mừng bạn quay lại`, "+1 trứng"];
  if (e.kind === "LEFT") return [`${day} · PET rời đi, nhận trứng mới`, "Trứng mới"];
  if (e.kind === "PRACFIX") return [`${day} · Bù trứng Tự ôn`, signed(e.warmthDelta, " câu đúng")];
  if (e.kind === "PRACTICE") return [`${day} · Tự ôn`, e.growthDelta !== 0 ? signed(e.growthDelta, " EXP") : `${signed(e.warmthDelta)} câu đúng`];
  const what = `${day} · ${e.assignmentTitle ?? "Bài tập"}${e.kind === "MISSED" ? " · bỏ bài" : ""}`;
  if (e.warmthDelta !== 0) return [what, `${signed(e.warmthDelta)} câu đúng`];
  if (e.growthDelta !== 0) return [what, signed(e.growthDelta, " EXP")];
  return [what, e.kind === "MISSED" ? "Không trừ" : "0 câu đúng"];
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
        <Caption>Câu làm đúng làm trứng ấm lên</Caption>
        <Row left="Mỗi câu đúng trong bài tập (lần nộp đầu)" right="+1" />
        <Row left="Mỗi câu đúng khi tự ôn (làm lại trong tuần chỉ tính phần hơn)" right="+1" />
        <Row left="Bỏ bài hoặc làm sai: không trừ" right="0" />
      </Stack>
    </>
  );
}

function CareBody({ pet, feeding, wallet, onFeed, onShowCollection }: Pick<Props, "pet" | "feeding" | "wallet" | "onFeed" | "onShowCollection">) {
  const name = petName(pet);
  // A full egg waiting to be opened comes before the one being filled.
  const incubating = pet.eggs.find((egg) => egg.warmth >= egg.need) ?? pet.eggs.find((egg) => egg.incubating);
  return (
    <>
      {incubating ? (
        <Stack spacing={0.75}>
          <Row left={`Trứng ${TIER_LABELS[eggTier(incubating.rarity)]}`} right={incubating.warmth >= incubating.need ? (pet.restingPet ? "Đủ câu, chờ ô nuôi trống" : "Đủ câu, mở ở Cửa hàng") : `${incubating.warmth} / ${incubating.need} câu đúng`} strong />
          <Bar value={(incubating.warmth / incubating.need) * 100} label="Độ ấm của trứng đang ấp" />
        </Stack>
      ) : null}
      <Stack spacing={0.75}>
        <PetGrowth pet={pet} worn={wallet?.worn} />
        <ButtonBase aria-label="Xem hình 6 cấp lớn lên" onClick={onShowCollection} sx={{ display: "flex", gap: 0.5, borderRadius: `${tokens.radius.control}px` }}>
          {STAGE_SHORT.map((label, i) => (
            <Stack key={label} sx={{ flex: 1, alignItems: "center", py: 0.5, borderRadius: `${tokens.radius.control}px`, bgcolor: i + 1 === pet.stage ? tokens.color.primarySofter : "transparent", color: i + 1 <= pet.stage ? "text.primary" : "text.secondary" }}>
              <Typography sx={tokens.type.smallStrong}>{label}</Typography>
              <Typography sx={{ ...tokens.type.small, color: "text.secondary" }}>{viNumber(STAGE_FROM[i])}</Typography>
            </Stack>
          ))}
        </ButtonBase>
        <Row left="Mỗi bài nộp (lần đầu): điểm hệ 10 × 2" right={`tối đa +${HAND_IN_EXP_MAX}`} />
        <Row left="Tự ôn: mỗi câu đúng +1" right={`tối đa +${PRACTICE_EXP_PER_DAY} mỗi ngày`} />
        <Row left="Cho ăn không cộng EXP" right="0" />
      </Stack>
      <Stack spacing={0.75}>
        <Row left="No bụng" right={`${pet.fullness}%`} strong />
        <Bar value={pet.fullness} label="No bụng" color={pet.fullness < 30 ? tokens.statusTint.warning.dot : "primary.main"} />
        <Row left="Mỗi ngày còn bài chưa nộp" right="−20%" />
        <Row left="Cho ăn 1 hạt" right="+25%" />
        <Row left={`Đói 0% suốt ${SLEEP_AFTER_DAYS} ngày: ${name} ngủ đông, nộp 1 bài là thức`} right="không mất PET" />
      </Stack>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
        <Typography variant="body2" sx={{ flex: 1 }}>Bạn có <b>{pet.seeds} hạt</b>. Mỗi bài nộp đúng hạn tặng 1 đến 3 hạt.</Typography>
        <ErgButton loading={feeding} disabled={pet.seeds < 1 || pet.fullness >= 100} onClick={onFeed}>Cho ăn 1 hạt</ErgButton>
      </Stack>
    </>
  );
}

/** Egg panel before the hatch (board 01), care panel after it (board 02). */
export function PetPanel({ pet, feeding, eating, wallet, onShowShop, onFeed, onHideToday, onClose, onDoAssignments, onShowCollection, roaming, onToggleRoam }: Props) {
  const mood = petMood(pet);
  const recent = pet.recent.slice(0, 3);
  return (
    <Stack spacing={1.75} sx={{ p: 2.25, width: { xs: "100%", sm: 392 }, boxSizing: "border-box" }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="h6" component="h2" sx={{ overflowWrap: "anywhere" }}>{pet.hatched ? petName(pet) : "Ấp trứng"}</Typography>
          {pet.hatched ? <Typography variant="body2" color="text.secondary">{speciesName(pet.species)} · giai đoạn {pet.stage} trên 6 · {STAGE_NAMES[pet.stage - 1]}</Typography> : null}
        </Box>
        <Button variant="text" size="small" onClick={onHideToday}>Ẩn hôm nay</Button>
        <ErgIconButton label="Đóng" onClick={onClose}><CloseRoundedIcon fontSize="small" /></ErgIconButton>
      </Stack>

      {pet.hatched && pet.fullness === 0 && pet.hungryDays > 0 ? <HungerWarning pet={pet} onDoAssignments={onDoAssignments} /> : null}

      <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
        <PetFigure hatched={pet.hatched} species={pet.species} stage={pet.stage} size={96} mood={mood} motion={eating ? "eat" : undefined} worn={wallet?.worn} egg={eggArt(pet)} />
        <Stack spacing={1} sx={{ flex: 1, minWidth: 0 }}>
          {pet.hatched ? (
            <>
              <Typography variant="body2">{petLine(mood)}</Typography>
              <Row left={MOOD_LABELS[mood]} right={pet.bonusPct > 0 ? `Thưởng +${pet.bonusPct}% XP` : "Chưa thưởng XP"} strong />
            </>
          ) : (
            <>
              <Typography sx={tokens.type.stat}>{pet.warmth}<Box component="span" sx={{ ...tokens.type.small, color: "text.secondary" }}>/{pet.hatchWarmth} câu đúng</Box></Typography>
              <Bar value={(pet.warmth / pet.hatchWarmth) * 100} label="Độ ấm của trứng" />
              <Typography variant="body2" color="text.secondary">
                Làm đúng đủ {pet.hatchWarmth} câu là trứng nở, không phải chờ.
              </Typography>
            </>
          )}
        </Stack>
      </Stack>

      {pet.hatched ? <CareBody pet={pet} feeding={feeding} wallet={wallet} onFeed={onFeed} onShowCollection={onShowCollection} /> : <EggBody pet={pet} />}

      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
        <Typography variant="body2" sx={{ flex: 1 }}>
          {wallet ? <>Ví: <b>{viNumber(wallet.coins)} xu</b> · <b>{viNumber(wallet.gems)} ngọc</b>. Hôm nay {wallet.earnedToday} / {wallet.dailyCap} xu.</> : "Đang tải ví xu"}
        </Typography>
        <Button variant="outlined" size="small" onClick={onShowShop}>Cửa hàng</Button>
      </Stack>

      {recent.length ? (
        <Stack spacing={0.75}>
          <Caption>Gần đây</Caption>
          {recent.map((e) => { const [l, r] = eventText(e); return <Row key={e.id} left={l} right={r} strong />; })}
        </Stack>
      ) : null}

      {roaming === null ? (pet.hatched ? <Typography variant="body2" color="text.secondary">Lên cấp 2, PET sẽ tự chạy nhảy quanh màn hình.</Typography> : null) : (
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
          <Typography variant="body2" sx={{ flex: 1 }}>{roaming ? "PET đang tự đi dạo quanh màn hình." : "PET đang đứng yên một chỗ."}</Typography>
          <Button variant="text" size="small" aria-pressed={roaming} onClick={onToggleRoam}>{roaming ? "Cho đứng yên" : "Cho đi dạo"}</Button>
        </Stack>
      )}
      {pet.hatched ? <Button variant="outlined" onClick={onShowCollection}>Xem 6 cấp lớn lên và các loài</Button> : (
        <Stack direction="row" spacing={1}>
          <Button variant="outlined" onClick={onShowCollection}>Xem các PET</Button>
          <ErgButton sx={{ flex: 1 }} onClick={onDoAssignments}>Làm bài để ấp trứng</ErgButton>
        </Stack>
      )}
    </Stack>
  );
}
