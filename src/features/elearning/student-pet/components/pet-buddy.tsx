import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import ClickAwayListener from "@mui/material/ClickAwayListener";

import { ergMobileDockClearance } from "@/components/portal/erg-mobile-dock";
import { showPet, studentPetKeys } from "@/features/elearning/student-pet/api/student-pet-api";
import { PetFigure, petHeadTop } from "@/features/elearning/student-pet/components/pet-art";
import { PetBubble } from "@/features/elearning/student-pet/components/pet-bubble";
import { usePetClearSpot } from "@/features/elearning/student-pet/pet-clear-spot";
import { petName, tierOf, type MyPet } from "@/features/elearning/student-pet/pet-model";
import { usePetPosition, usePetSize } from "@/features/elearning/student-pet/use-pet-position";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";

/** side: the corner it waits in until the student drags it somewhere. */
type Props = { accountId: string; pet: MyPet & { id: string }; side: "left" | "right"; mobile: boolean; onOpenShop: () => void };

/** A PET the student chose to show beside the one being raised: smaller, a recorded loop instead of a second live 3D model, and only a name and two buttons when tapped. */
export function PetBuddy({ accountId, pet, side, mobile, onOpenShop }: Props) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const size = usePetSize(0.2, 88, 190);
  const { position, handlers, consumeDrag } = usePetPosition(`erg.student-pet.buddy-position.${accountId}.${pet.id}`, size, size);
  const box = useRef<HTMLDivElement | null>(null);
  const edge = mobile ? 8 : 24;
  const waiting = usePetClearSpot(!position && !open, box, mobile ? 96 : 24, edge, side);
  const hide = useMutation({ mutationFn: showPet, onSuccess: (next) => queryClient.setQueryData(studentPetKeys.mine(accountId), next) });
  const spot = position ?? waiting;
  const headTop = petHeadTop(size, pet.stage, pet.species);
  const middle = spot ? spot.x + size / 2 : side === "left" ? 0 : window.innerWidth;
  return (
    <Box
      ref={box}
      {...handlers}
      sx={{ position: "fixed", zIndex: (theme) => theme.zIndex.speedDial, width: size, touchAction: "none", pointerEvents: "none", ...(spot ? { left: spot.x, top: spot.y } : { [side]: edge, bottom: mobile ? ergMobileDockClearance(12) : 24 }) }}
    >
      {open ? (
        <ClickAwayListener onClickAway={() => setOpen(false)}>
          <Box>
            <PetBubble name={petName(pet)} text="Mình đi chơi cùng bạn đây!" tier={tierOf(pet.species)} mood="happy" top={headTop} align={middle < 140 ? "left" : middle > window.innerWidth - 140 ? "right" : "center"} tail={size / 2}>
              <Button variant="outlined" size="small" onClick={() => { setOpen(false); onOpenShop(); }}>Xem PET</Button>
              <Button variant="text" size="small" disabled={hide.isPending} onClick={() => hide.mutate({ petId: pet.id, shown: false })}>Ẩn con này</Button>
            </PetBubble>
          </Box>
        </ClickAwayListener>
      ) : null}
      <PetFigure hatched species={pet.species} stage={pet.stage} size={size} view="loop" />
      <ButtonBase
        data-pet-body
        aria-label={`${petName(pet)}, đi chơi cùng bạn. Bấm để xem, giữ và kéo để đổi chỗ`}
        aria-expanded={open}
        onClick={() => { if (!consumeDrag()) setOpen(!open); }}
        sx={{ position: "absolute", top: headTop, left: "22%", right: "22%", height: size - headTop, borderRadius: `${tokens.radius.card}px`, cursor: "grab", pointerEvents: "auto" }}
      />
    </Box>
  );
}
