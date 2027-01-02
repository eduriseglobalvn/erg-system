import { useState } from "react";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";

import { ErgButton, ErgDialog, ErgTextField } from "@/components/erg-mui";
import type { StudentPet } from "@/features/elearning/student-pet/api/student-pet-api";
import { PetPreviewDialog } from "@/features/elearning/student-pet/components/pet-preview-dialog";
import { PetSpeciesPicker } from "@/features/elearning/student-pet/components/pet-species-picker";
import { FIRST_PICKS, PET_NAME_MAX, PET_SPECIES } from "@/features/elearning/student-pet/pet-model";

type Props = { open: boolean; pet: StudentPet; saving: boolean; onClose: () => void; onChoose: (species: string, name: string | null) => void };

export function hatchSummary(pet: StudentPet): string {
  const stats = pet.hatchStats;
  if (!stats) return `Trứng của bạn đã ấm đủ ${pet.hatchWarmth}°.`;
  const average = stats.averageScore == null ? "" : `, điểm trung bình ${stats.averageScore.toLocaleString("vi-VN")}`;
  if (stats.onTime === 0) return `Bạn đã ấp đủ ${pet.hatchWarmth}° nhờ Tự ôn.`;
  const early = stats.early > 0 ? `, ${stats.early} bài nộp sớm` : "";
  return `Bạn đã nộp đúng hạn ${stats.onTime} bài${average}${early}.`;
}

/** A name or EXP before any choice means the old species was retired, not a fresh hatch. */
export const isRetired = (pet: StudentPet) => Boolean(pet.name) || pet.growth > 0;

/**
 * Shown once the egg hatches and no species is chosen yet; the choice is final. The first PET is picked among FIRST_PICKS; every other egg is opened on PetHatchStage. Also shown to a student whose old species has no 3D counterpart
 * (the backend cleared it): the PET keeps its name, EXP and seeds.
 */
export function PetChooseDialog({ open, pet, saving, onClose, onChoose }: Props) {
  const firstChoices = PET_SPECIES.filter((s) => FIRST_PICKS.includes(s.key));
  // Nothing picked at first: the choice is final, so no button is ready before the student has looked.
  const [species, setSpecies] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);
  const [name, setName] = useState(pet.name ?? "");
  const chosen = PET_SPECIES.find((s) => s.key === species);
  const again = isRetired(pet);
  const nameField = (
    <Stack sx={{ mt: 2 }}>
      <ErgTextField
        label="Đặt tên (không bắt buộc)"
        value={name}
        onChange={(e) => setName(e.target.value.slice(0, PET_NAME_MAX))}
        helperText={`${name.length}/${PET_NAME_MAX} ký tự`}
      />
    </Stack>
  );
  return (
    <ErgDialog
      open={open}
      maxWidth="md"
      onClose={onClose}
      title={again ? "PET có hình mới, chọn lại loài nhé" : "Trứng nở rồi!"}
      description={again
        ? "Loài cũ của bạn không còn trong bộ hình mới. Tên, EXP, cấp và hạt giữ nguyên. Chọn rồi thì không đổi được."
        : `${hatchSummary(pet)} Chọn bạn đồng hành, chọn rồi thì không đổi được.`}
      actions={<ErgButton disabled={!chosen} loading={saving} onClick={() => chosen && onChoose(chosen.key, name.trim() || null)}>{chosen ? `Chọn ${chosen.name.toLowerCase()}` : "Chọn 1 thú ở trên"}</ErgButton>}
    >
      <PetSpeciesPicker value={species} onChange={setSpecies} stage={again ? pet.stage : 1} size={96} choices={firstChoices} />
      <Button variant="outlined" disabled={!chosen} onClick={() => setPreview(true)} sx={{ mt: 1.5 }}>{chosen ? `Xem ${chosen.name.toLowerCase()} lớn lên qua 6 cấp` : "Bấm vào một thú để xem 6 cấp"}</Button>
      {nameField}
      {chosen ? <PetPreviewDialog key={chosen.key} open={preview} title={chosen.name} species={chosen.key} stage={1} worn={[]} onClose={() => setPreview(false)} /> : null}
    </ErgDialog>
  );
}
