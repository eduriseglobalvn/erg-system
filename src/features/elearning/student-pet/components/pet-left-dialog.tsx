import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";

import { ErgButton, ErgDialog } from "@/components/erg-mui";
import type { StudentPet } from "@/features/elearning/student-pet/api/student-pet-api";
import { PetFigure } from "@/features/elearning/student-pet/components/pet-art";
import { HATCH_WARMTH, LEAVE_AFTER_DAYS, petName, STAGE_NAMES } from "@/features/elearning/student-pet/pet-model";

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
  return (
    <ErgDialog
      open
      onClose={onClose}
      maxWidth="xs"
      title={`${name} đã rời đi`}
      description={`${name} đói ${LEAVE_AFTER_DAYS} ngày liền nên không ở lại được. Bạn nhận một quả trứng mới và ấp lại từ đầu.`}
      actions={(
        <>
          <Button variant="outlined" onClick={onClose}>Đóng</Button>
          <ErgButton onClick={onDoAssignments}>Làm bài để ấp trứng mới</ErgButton>
        </>
      )}
    >
      <Stack spacing={1.5} sx={{ alignItems: "center" }}>
        <PetFigure hatched species={left.species ?? null} stage={left.stage} size={88} mood="sad" />
        <Stack sx={{ alignSelf: "stretch" }}>
          <Line label={`${name} đã ở với bạn ${left.days} ngày`} value={`tới cấp ${left.stage} ${STAGE_NAMES[left.stage - 1] ?? ""}`} />
          <Line label="Trứng mới" value={`${pet.warmth} / ${HATCH_WARMTH} nấc`} />
          <Line label="Hạt còn lại" value={`${pet.seeds} hạt, giữ nguyên cho PET sau`} />
          <Line label="Rank và XP" value="Không đổi" />
        </Stack>
      </Stack>
    </ErgDialog>
  );
}
