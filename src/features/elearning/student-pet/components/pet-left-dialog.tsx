import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";

import { ErgButton, ErgDialog } from "@/components/erg-mui";
import type { StudentPet } from "@/features/elearning/student-pet/api/student-pet-api";
import { PetFigure } from "@/features/elearning/student-pet/components/pet-art";
import { LEAVE_AFTER_DAYS, petName, STAGE_NAMES, warmthText } from "@/features/elearning/student-pet/pet-model";

type Props = { pet: StudentPet; left: NonNullable<StudentPet["leftPet"]>; onClose: () => void; onDoAssignments: () => void };

const Line = ({ label, value }: { label: string; value: string }) => (
  <Stack direction="row" spacing={1} sx={{ justifyContent: "space-between", typography: "body2", py: 0.75, borderTop: "1px solid", borderColor: "divider" }}>
    <span>{label}</span>
    <b>{value}</b>
  </Stack>
);

/** Board 05: shown once on the next open after the PET left (3 days at 0%). */
export function PetLeftDialog({ pet, left, onClose, onDoAssignments }: Props) {
  const name = petName(left);
  // A resting PET takes the place at once; else an egg does, sometimes one that is already full.
  const next = pet.hatched && pet.species
    ? { text: `${petName(pet)} đi cùng bạn từ hôm nay.`, label: "PET đi cùng", value: petName(pet), action: "Làm bài ngay" }
    : { text: pet.hatched ? "Quả trứng tiếp theo của bạn đã đủ câu đúng, mở được rồi." : "Bạn ấp quả trứng tiếp theo.", label: "Trứng tiếp theo", value: warmthText(pet), action: "Làm bài để ấp trứng" };
  return (
    <ErgDialog
      open
      onClose={onClose}
      maxWidth="xs"
      title={`${name} đã rời đi`}
      description={`${name} đói ${LEAVE_AFTER_DAYS} ngày liền nên không ở lại được. ${next.text}`}
      actions={(
        <>
          <Button variant="outlined" onClick={onClose}>Đóng</Button>
          <ErgButton onClick={onDoAssignments}>{next.action}</ErgButton>
        </>
      )}
    >
      <Stack spacing={1.5} sx={{ alignItems: "center" }}>
        <PetFigure hatched species={left.species ?? null} stage={left.stage} size={88} mood="sad" />
        <Stack sx={{ alignSelf: "stretch" }}>
          <Line label={`${name} đã ở với bạn ${left.days} ngày`} value={`tới cấp ${left.stage} ${STAGE_NAMES[left.stage - 1] ?? ""}`} />
          <Line label={next.label} value={next.value} />
          <Line label="Hạt còn lại" value={`${pet.seeds} hạt, giữ nguyên cho PET sau`} />
          <Line label="Rank và XP" value="Không đổi" />
        </Stack>
      </Stack>
    </ErgDialog>
  );
}
