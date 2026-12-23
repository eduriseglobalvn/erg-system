import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useQuery } from "@tanstack/react-query";

import { loadMyPet, studentPetKeys, type StudentPet } from "@/features/elearning/student-pet/api/student-pet-api";
import { PetFigure } from "@/features/elearning/student-pet/components/pet-art";
import { handInsToNext, petName, PRACTICE_EXP_PER_DAY, signed, STAGE_NAMES, stageProgress, stageSpan, viNumber, warmthText } from "@/features/elearning/student-pet/pet-model";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";

export const Bar = ({ value, label, color = "primary.main" }: { value: number; label: string; color?: string }) => (
  <Box role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100} sx={{ height: 8, bgcolor: "divider", borderRadius: tokens.radius.chip, overflow: "hidden" }}>
    <Box sx={{ width: `${Math.max(0, Math.min(100, value))}%`, height: "100%", bgcolor: color, borderRadius: tokens.radius.chip }} />
  </Box>
);

export const Row = ({ left, right, strong = false }: { left: ReactNode; right: ReactNode; strong?: boolean }) => (
  <Stack direction="row" spacing={1} sx={{ justifyContent: "space-between", typography: "body2" }}>
    <Box component="span" sx={{ color: "text.secondary", minWidth: 0 }}>{left}</Box>
    <Box component="span" sx={{ flex: "none", fontWeight: strong ? tokens.type.label.fontWeight : undefined }}>{right}</Box>
  </Stack>
);

/** EXP towards the next stage, with what the PET will look like there. */
export function PetGrowth({ pet, worn }: { pet: StudentPet; worn?: readonly string[] }) {
  const span = stageSpan(pet);
  const left = span ? span.total - span.done : 0;
  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
      <Stack spacing={0.75} sx={{ flex: 1, minWidth: 0 }}>
        <Row left={span ? `Lớn lên thành ${STAGE_NAMES[pet.stage]}` : "Đã lớn tối đa"} right={span ? `${viNumber(span.done)} / ${viNumber(span.total)} EXP` : `${viNumber(pet.growth)} EXP`} strong />
        <Bar value={stageProgress(pet)} label="Tiến độ lớn lên" />
        {span ? <Typography sx={{ ...tokens.type.small, color: "text.secondary" }}>Còn {viNumber(left)} EXP, khoảng {handInsToNext(left)} bài điểm 10</Typography> : null}
      </Stack>
      {span ? (
        <Stack sx={{ flex: "none", alignItems: "center" }}>
          <PetFigure hatched species={pet.species} stage={pet.stage + 1} size={56} worn={worn} />
          <Typography sx={{ ...tokens.type.small, color: "text.secondary" }}>Cấp {pet.stage + 1}</Typography>
        </Stack>
      ) : null}
    </Stack>
  );
}

/** assignmentId: null on a self-practice run, whose PET row cannot be matched to the run. startedAt: server start of this attempt. */
type ResultProps = { accountId: string; assignmentId: string | null; startedAt: string };

/** After a hand-in: what the PET got from it and how far the next stage is. */
export function QuizPetResult({ accountId, assignmentId, startedAt }: ResultProps) {
  const pet = useQuery({ queryKey: studentPetKeys.mine(accountId), queryFn: ({ signal }) => loadMyPet(signal), retry: false }).data;
  if (!pet || pet.paused) return null;
  const card = { border: 1, borderColor: tokens.color.border, borderRadius: `${tokens.radius.card}px`, p: 2 } as const;
  if (!pet.hatched) return <Typography data-design="PetResult.egg" variant="body2" sx={card}>Trứng đang ấp: <b>{warmthText(pet)}</b>. Mỗi câu làm đúng làm trứng ấm thêm.</Typography>;
  if (!pet.species) return null;
  const event = assignmentId ? pet.recent.find((e) => e.kind === "SUBMIT" && e.assignmentId === assignmentId && Date.parse(e.at) >= Date.parse(startedAt)) : undefined;
  return (
    <Stack data-design="PetResult" spacing={1.25} sx={card}>
      <Stack direction="row" spacing={1} sx={{ alignItems: "baseline", justifyContent: "space-between" }}>
        <Typography variant="subtitle2" sx={{ overflowWrap: "anywhere" }}>{petName(pet)}</Typography>
        {event ? <Typography variant="h6" sx={{ color: tokens.color.success, whiteSpace: "nowrap" }}>{signed(event.growthDelta, " EXP")}</Typography> : null}
      </Stack>
      <PetGrowth pet={pet} />
      {event ? null : (
        <Typography variant="caption" sx={{ color: "text.secondary" }}>
          {assignmentId ? "PET chỉ nhận EXP ở lần nộp đầu của mỗi bài. Nếu đây là lần đầu, EXP sẽ hiện ở đây sau ít giây." : `Tự ôn: mỗi câu đúng +1 EXP cho PET, tối đa ${PRACTICE_EXP_PER_DAY} EXP mỗi ngày.`}
        </Typography>
      )}
    </Stack>
  );
}
