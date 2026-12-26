import { useState } from "react";
import Stack from "@mui/material/Stack";

import { ErgButton, ErgDialog, ErgTextField } from "@/components/erg-mui";
import type { StudentPet } from "@/features/elearning/student-pet/api/student-pet-api";
import { PetSpeciesPicker } from "@/features/elearning/student-pet/components/pet-species-picker";
import { FIRST_PICK_TIER, PET_NAME_MAX, PET_SPECIES } from "@/features/elearning/student-pet/pet-model";

type Props = { open: boolean; pet: StudentPet; saving: boolean; onClose: () => void; onChoose: (species: string, name: string | null) => void };

export function hatchSummary(pet: StudentPet): string {
  const stats = pet.hatchStats;
  if (!stats) return `Trứng của bạn đã ấm đủ ${pet.hatchWarmth}°.`;
  const average = stats.averageScore == null ? "" : `, điểm trung bình ${stats.averageScore.toLocaleString("vi-VN")}`;
  const early = stats.early > 0 ? `, ${stats.early} bài nộp sớm` : "";
  return `Bạn đã nộp đúng hạn ${stats.onTime} bài${average}${early}.`;
}

/** A name or EXP before any choice means the old species was retired, not a fresh hatch. */
export const isRetired = (pet: StudentPet) => Boolean(pet.name) || pet.growth > 0;

/**
 * Shown once the egg hatches and no species is chosen yet; the choice is final. The first PET is picked among the tier A
 * species; every other egg is opened on PetHatchStage. Also shown to a student whose old species has no 3D counterpart
 * (the backend cleared it): the PET keeps its name, EXP and seeds.
 */
export function PetChooseDialog({ open, pet, saving, onClose, onChoose }: Props) {
  const firstChoices = PET_SPECIES.filter((s) => s.tier === FIRST_PICK_TIER);
  const [species, setSpecies] = useState<string>(firstChoices[0].key);
  const [name, setName] = useState(pet.name ?? "");
  const chosen = PET_SPECIES.find((s) => s.key === species) ?? firstChoices[0];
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
      actions={<ErgButton loading={saving} onClick={() => onChoose(species, name.trim() || null)}>Chọn {chosen.name.toLowerCase()}</ErgButton>}
    >
      <PetSpeciesPicker value={species} onChange={setSpecies} stage={again ? pet.stage : 1} size={80} onlyTier={FIRST_PICK_TIER} />
      {nameField}
    </ErgDialog>
  );
}
