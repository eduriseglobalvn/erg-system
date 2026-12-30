// The climber on the waiting screen, and the choice between the knight and the student's own PETs.
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";

import { loadMyPet, studentPetKeys } from "@/features/elearning/student-pet/api/student-pet-api";
import { PetFigure } from "@/features/elearning/student-pet/components/pet-art";
import { myPets, petName } from "@/features/elearning/student-pet/pet-model";
import { chosenPet, keepPet } from "@/features/games/climb/student/chosen-pet";
import { Knight } from "@/features/games/climb/teacher/knight";
import { getAuthScope } from "@/platform/auth/api/auth-storage";

const SIZE = 112;
const THUMB = 44;

/** `plain`: the character of a student without a PET, in a game where that is not the knight. */
export function ClimbHero({ plain = (size: number, big: boolean) => <Knight size={size} pose={big ? "jump" : "idle"} /> }: { plain?: (size: number, big: boolean) => ReactNode }) {
  const { portal, accountId = "" } = getAuthScope();
  const pet = useQuery({ queryKey: studentPetKeys.mine(accountId), queryFn: ({ signal }) => loadMyPet(signal), enabled: portal === "elearning" && Boolean(accountId), retry: false }).data;
  const [chosen, setChosen] = useState(chosenPet);
  const owned = pet
    ? myPets(pet).map((one) => ({ species: one.species, stage: one.stage, name: petName(one), look: `${one.species}:${one.stage}` }))
        // Two of the same look are one choice.
        .filter((one, i, all) => all.findIndex((other) => other.look === one.look) === i)
    : [];
  const worn = owned.find((one) => one.look === chosen) ?? null;
  // A PET that grew or left since the last room: back to the knight instead of a look the student no longer has.
  const stale = pet !== undefined && chosen !== undefined && worn === null;
  useEffect(() => {
    if (stale) keepPet(null);
  }, [stale]);

  const pick = (look: string | null) => {
    keepPet(look);
    setChosen(look ?? undefined);
  };
  const choice = (label: string, look: string | null, picture: ReactNode) => {
    const on = (worn?.look ?? null) === look;
    return (
      <ButtonBase
        key={look ?? "knight"}
        aria-label={label}
        aria-pressed={on}
        title={label}
        onClick={() => pick(look)}
        sx={{ width: THUMB, height: THUMB, borderRadius: 2, overflow: "hidden", display: "grid", placeItems: "center", bgcolor: on ? "rgba(255,255,255,.28)" : "rgba(255,255,255,.1)", outline: on ? "2px solid hsl(45 100% 60%)" : "1px solid rgba(255,255,255,.25)", "&:focus-visible": { outline: "3px solid white" } }}
      >
        {picture}
      </ButtonBase>
    );
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 1 }}>
      {worn ? <PetFigure hatched species={worn.species} stage={worn.stage} size={SIZE} view="loop" /> : plain(SIZE, true)}
      {owned.length > 0 && (
        <Box role="group" aria-label="Chọn nhân vật" sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 0.5 }}>
          <Typography variant="caption" sx={{ opacity: 0.85 }}>{worn ? worn.name : "Chọn nhân vật"}</Typography>
          <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 0.75, maxWidth: 320, maxHeight: 2 * THUMB + 12, overflowY: "auto", p: 0.25 }}>
            {choice("Nhân vật mặc định", null, plain(THUMB - 8, false))}
            {owned.map((one) => choice(`PET ${one.name}`, one.look, <PetFigure hatched species={one.species} stage={one.stage} size={THUMB - 4} view="loop" />))}
          </Box>
        </Box>
      )}
    </Box>
  );
}
