import { useState } from "react";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { ErgButton, ErgDialog, ErgTextField } from "@/components/erg-mui";
import type { StudentPet } from "@/features/elearning/student-pet/api/student-pet-api";
import { EggFigure, PetFigure } from "@/features/elearning/student-pet/components/pet-art";
import { PetSpeciesPicker } from "@/features/elearning/student-pet/components/pet-species-picker";
import { eggArt, FIRST_PICK_TIER, PET_NAME_MAX, PET_SPECIES, petName, speciesName, tierOf, TIER_LABELS } from "@/features/elearning/student-pet/pet-model";

type Props = { open: boolean; pet: StudentPet; saving: boolean; onClose: () => void; onChoose: (species: string | null, name: string | null) => void };

function hatchSummary(pet: StudentPet): string {
  const stats = pet.hatchStats;
  if (!stats) return `Bạn đã làm đúng đủ ${pet.hatchWarmth} câu.`;
  const average = stats.averageScore == null ? "" : `, điểm trung bình ${stats.averageScore.toLocaleString("vi-VN")}`;
  const early = stats.early > 0 ? `, ${stats.early} bài nộp sớm` : "";
  return `Bạn đã nộp đúng hạn ${stats.onTime} bài${average}${early}.`;
}

/**
 * Shown once the egg hatches and no species is chosen yet; the choice is final. The first PET is picked among the tier A
 * species; later eggs are opened (species null) and the server draws one. Also shown to a student whose old species
 * has no 3D counterpart (the backend cleared it): the PET keeps its name, EXP and seeds.
 */
export function PetChooseDialog({ open, pet, saving, onClose, onChoose }: Props) {
  const firstChoices = PET_SPECIES.filter((s) => s.tier === FIRST_PICK_TIER);
  const [species, setSpecies] = useState<string>(firstChoices[0].key);
  const [name, setName] = useState(pet.name ?? "");
  const chosen = PET_SPECIES.find((s) => s.key === species) ?? firstChoices[0];
  // A name or EXP before any choice means the old species was retired, not a fresh hatch.
  const again = Boolean(pet.name) || pet.growth > 0;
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
  if (!pet.firstPick) {
    return (
      <ErgDialog
        open={open}
        onClose={onClose}
        title={again ? "PET có hình mới, mở trứng nhé" : "Trứng nở rồi!"}
        description={again
          ? "Loài cũ của bạn không còn trong bộ hình mới. Tên, EXP, giai đoạn và hạt giữ nguyên. Mở trứng để biết thú mới."
          : `${hatchSummary(pet)} Mở trứng để biết bạn đồng hành là thú nào.`}
        actions={<ErgButton loading={saving} onClick={() => onChoose(null, name.trim() || null)}>Mở trứng</ErgButton>}
      >
        {eggArt(pet) ? <Stack sx={{ alignItems: "center" }}><EggFigure egg={eggArt(pet)} size={120} hatching /></Stack> : null}
        {nameField}
      </ErgDialog>
    );
  }
  return (
    <ErgDialog
      open={open}
      maxWidth="md"
      onClose={onClose}
      title={again ? "PET có hình mới, chọn lại loài nhé" : "Trứng nở rồi!"}
      description={again
        ? "Loài cũ của bạn không còn trong bộ hình mới. Tên, EXP, giai đoạn và hạt giữ nguyên. Chọn rồi thì không đổi được."
        : `${hatchSummary(pet)} Chọn bạn đồng hành, chọn rồi thì không đổi được.`}
      actions={<ErgButton loading={saving} onClick={() => onChoose(species, name.trim() || null)}>Chọn {chosen.name.toLowerCase()}</ErgButton>}
    >
      <PetSpeciesPicker value={species} onChange={setSpecies} stage={again ? pet.stage : 1} size={80} onlyTier={FIRST_PICK_TIER} />
      {nameField}
    </ErgDialog>
  );
}

/** After "Mở trứng": the species the server drew. */
export function PetRevealDialog({ pet, onClose }: { pet: Pick<StudentPet, "species" | "name" | "stage">; onClose: () => void }) {
  const tier = tierOf(pet.species);
  return (
    <ErgDialog open onClose={onClose} title={`Bạn nhận được ${speciesName(pet.species).toLowerCase()}!`} actions={<ErgButton onClick={onClose}>Tuyệt vời</ErgButton>}>
      <Stack spacing={1} sx={{ alignItems: "center", textAlign: "center" }}>
        <PetFigure hatched species={pet.species} stage={pet.stage} size={140} />
        <Typography variant="h6" component="p">{petName(pet)}</Typography>
        {tier ? <Typography variant="body2" color="text.secondary">Hạng {TIER_LABELS[tier]}</Typography> : null}
      </Stack>
    </ErgDialog>
  );
}
