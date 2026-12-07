import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";

import { ErgButton, ErgIconButton } from "@/components/erg-mui";
import type { PetEvent, StudentPet } from "@/features/elearning/student-pet/api/student-pet-api";
import { PetFigure } from "@/features/elearning/student-pet/components/pet-art";
import { HATCH_WARMTH, handInsToHatch, MOOD_LABELS, petLine, petMood, signed, speciesName, STAGE_NAMES, stageProgress } from "@/features/elearning/student-pet/pet-model";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";

type Props = { pet: StudentPet; feeding: boolean; onFeed: () => void; onHideToday: () => void; onClose: () => void; onDoAssignments: () => void };

// PetEngine: (8 on time + score×0.8 + 4 early) ÷ 10, rounded up.
const WARMTH_RULES = [
  ["Nộp đúng hạn", "+2°"],
  ["Đúng hạn nhưng dưới 3,2 điểm, hoặc nộp trễ", "+1°"],
  ["Bỏ bài: trứng nguội đi", "−1°"],
] as const;

const Bar = ({ value, label }: { value: number; label: string }) => (
  <Box role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} sx={{ height: 8, bgcolor: "divider", borderRadius: tokens.radius.chip, overflow: "hidden" }}>
    <Box sx={{ width: `${Math.max(0, Math.min(100, value))}%`, height: "100%", bgcolor: "primary.main", borderRadius: tokens.radius.chip }} />
  </Box>
);

const Row = ({ left, right, strong = false }: { left: string; right: string; strong?: boolean }) => (
  <Stack direction="row" spacing={1} sx={{ justifyContent: "space-between", typography: "body2" }}>
    <Box component="span" sx={{ color: "text.secondary", minWidth: 0 }}>{left}</Box>
    <Box component="span" sx={{ flex: "none", fontWeight: strong ? tokens.type.label.fontWeight : undefined }}>{right}</Box>
  </Stack>
);

function eventText(e: PetEvent): [string, string] {
  const what = e.kind === "FEED" ? "Cho ăn 1 hạt" : `${e.assignmentTitle ?? "Bài tập"}${e.kind === "MISSED" ? " · bỏ bài" : ""}`;
  if (e.warmthDelta !== 0) return [what, signed(e.warmthDelta, "°")];
  return [what, e.growthDelta !== 0 ? signed(e.growthDelta, " lớn") : e.kind === "MISSED" ? "Buồn" : "Nở"];
}

const Caption = ({ children }: { children: string }) => <Typography sx={{ ...tokens.type.label, color: "text.secondary", textTransform: "uppercase" }}>{children}</Typography>;

/** Egg panel before the hatch, care panel after it (design boards PetEggPanel / PetHome). */
export function PetPanel({ pet, feeding, onFeed, onHideToday, onClose, onDoAssignments }: Props) {
  const mood = petMood(pet);
  const title = pet.hatched ? (pet.name || speciesName(pet.species)) : "Ấp trứng";
  const recent = pet.recent.slice(0, 3);
  return (
    <Stack spacing={1.75} sx={{ p: 2.25, width: { xs: "100%", sm: 372 }, boxSizing: "border-box" }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="h6" component="h2" sx={{ overflowWrap: "anywhere" }}>{title}</Typography>
          {pet.hatched ? <Typography variant="body2" color="text.secondary">{speciesName(pet.species)} · giai đoạn {pet.stage} trên 6 · {STAGE_NAMES[pet.stage - 1]}</Typography> : null}
        </Box>
        <Button variant="text" size="small" onClick={onHideToday}>Ẩn hôm nay</Button>
        <ErgIconButton label="Đóng" onClick={onClose}><CloseRoundedIcon fontSize="small" /></ErgIconButton>
      </Stack>

      <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
        <PetFigure hatched={pet.hatched} species={pet.species} stage={pet.stage} size={96} mood={mood} />
        <Stack spacing={1} sx={{ flex: 1, minWidth: 0 }}>
          {pet.hatched ? (
            <>
              <Typography variant="body2">{petLine(mood)}</Typography>
              <Row left={MOOD_LABELS[mood]} right={pet.bonusPct > 0 ? `Thưởng +${pet.bonusPct}% LP` : "Chưa thưởng LP"} strong />
            </>
          ) : (
            <>
              <Typography sx={tokens.type.stat}>{pet.warmth}°<Box component="span" sx={{ ...tokens.type.small, color: "text.secondary" }}> / {HATCH_WARMTH}°</Box></Typography>
              <Bar value={(pet.warmth / HATCH_WARMTH) * 100} label="Độ ấm của trứng" />
              <Typography variant="body2" color="text.secondary">Đủ {HATCH_WARMTH}° trứng sẽ nở. Còn khoảng {handInsToHatch(pet.warmth)} bài.</Typography>
            </>
          )}
        </Stack>
      </Stack>

      {pet.hatched ? (
        <>
          <Stack spacing={0.75}>
            <Row left={pet.nextStageAt == null ? "Đã lớn tối đa" : `Lớn lên thành ${STAGE_NAMES[pet.stage]?.toLowerCase()}`} right={pet.nextStageAt == null ? `${pet.growth} điểm lớn` : `${pet.growth} / ${pet.nextStageAt} điểm lớn`} />
            <Bar value={stageProgress(pet)} label="Tiến độ lớn lên" />
          </Stack>
          <Stack spacing={0.75}>
            <Row left="No bụng" right={`${pet.fullness}%`} />
            <Bar value={pet.fullness} label="No bụng" />
          </Stack>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
            <Typography variant="body2" sx={{ flex: 1 }}>Bạn có <b>{pet.seeds} hạt</b>. Mỗi bài nộp đúng hạn tặng 1 đến 3 hạt.</Typography>
            <ErgButton loading={feeding} disabled={pet.seeds < 1 || pet.fullness >= 100} onClick={onFeed}>Cho ăn 1 hạt</ErgButton>
          </Stack>
        </>
      ) : (
        <Stack spacing={0.75}>
          <Caption>Mỗi bài nộp làm trứng ấm thêm</Caption>
          {WARMTH_RULES.map(([left, right]) => <Row key={left} left={left} right={right} />)}
        </Stack>
      )}

      {recent.length ? (
        <Stack spacing={0.75}>
          <Caption>Gần đây</Caption>
          {recent.map((e) => { const [left, right] = eventText(e); return <Row key={e.id} left={left} right={right} strong />; })}
        </Stack>
      ) : null}

      {pet.hatched ? null : <ErgButton fullWidth onClick={onDoAssignments}>Làm bài để ấp trứng</ErgButton>}
    </Stack>
  );
}
