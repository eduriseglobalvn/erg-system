import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Drawer from "@mui/material/Drawer";
import Popover from "@mui/material/Popover";

import { ergMobileDockClearance } from "@/components/portal/erg-mobile-dock";
import { choosePet, feedPet, loadMyPet, studentPetKeys, type StudentPet } from "@/features/elearning/student-pet/api/student-pet-api";
import { PetFigure, PetSprite } from "@/features/elearning/student-pet/components/pet-art";
import { PetChooseDialog } from "@/features/elearning/student-pet/components/pet-choose-dialog";
import { PetPanel } from "@/features/elearning/student-pet/components/pet-panel";
import { HATCH_WARMTH, hideToday, isHiddenToday, petMood } from "@/features/elearning/student-pet/pet-model";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";

type Props = { accountId: string; mobile: boolean; onDoAssignments: () => void };

/** Mount once in the student shell: the floating PET (egg until the hatch), its care panel and the one-time species choice. */
export default function PetGate({ accountId, mobile, onDoAssignments }: Props) {
  const queryClient = useQueryClient();
  const [hidden, setHidden] = useState(() => isHiddenToday(accountId));
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [chooseDismissed, setChooseDismissed] = useState(false);
  const pet = useQuery({ queryKey: studentPetKeys.mine(accountId), queryFn: ({ signal }) => loadMyPet(signal), enabled: !hidden });
  const store = (next: StudentPet) => queryClient.setQueryData(studentPetKeys.mine(accountId), next);
  const feed = useMutation({ mutationFn: feedPet, onSuccess: store });
  const choose = useMutation({
    mutationFn: ({ species, name }: { species: string; name: string | null }) => choosePet(species, name),
    onSuccess: store,
  });

  const data = pet.data;
  if (hidden || !data) return null;
  const close = () => setAnchor(null);
  const panel = (
    <PetPanel
      pet={data}
      feeding={feed.isPending}
      onFeed={() => feed.mutate()}
      onClose={close}
      onHideToday={() => { hideToday(accountId); close(); setHidden(true); }}
      onDoAssignments={() => { close(); onDoAssignments(); }}
    />
  );

  return (
    <>
      <PetSprite />
      <ButtonBase
        aria-label={data.hatched ? "Mở PET của bạn" : `Mở trứng đang ấp, ${data.warmth} trên ${HATCH_WARMTH} độ`}
        aria-haspopup="dialog"
        // Until a species is chosen the button brings the choice back.
        onClick={(e) => (data.hatched && !data.species ? setChooseDismissed(false) : setAnchor(e.currentTarget))}
        sx={{
          position: "fixed",
          right: { xs: 16, md: 24 },
          bottom: mobile ? ergMobileDockClearance(12) : 24,
          zIndex: (theme) => theme.zIndex.speedDial,
          width: 64,
          height: 64,
          borderRadius: "50%",
          bgcolor: "background.paper",
          border: "1px solid",
          borderColor: "divider",
          boxShadow: tokens.shadow.float,
          "@keyframes petBob": { "0%, 100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-3px)" } },
          animation: "petBob 2.4s ease-in-out infinite",
          "@media (prefers-reduced-motion: reduce)": { animation: "none" },
        }}
      >
        <PetFigure hatched={data.hatched} species={data.species} stage={data.stage} size={52} mood={petMood(data)} />
      </ButtonBase>
      {mobile ? (
        <Drawer anchor="bottom" open={Boolean(anchor)} onClose={close} slotProps={{ paper: { sx: { borderTopLeftRadius: `${tokens.radius.shell}px`, borderTopRightRadius: `${tokens.radius.shell}px`, maxHeight: "85vh" } } }}>
          <Box role="dialog" aria-label="PET">{panel}</Box>
        </Drawer>
      ) : (
        <Popover
          open={Boolean(anchor)}
          anchorEl={anchor}
          onClose={close}
          anchorOrigin={{ vertical: "top", horizontal: "right" }}
          transformOrigin={{ vertical: "bottom", horizontal: "right" }}
          slotProps={{ paper: { role: "dialog", "aria-label": "PET", sx: { mt: -1, borderRadius: `${tokens.radius.shell}px`, boxShadow: tokens.shadow.float } } }}
        >
          {panel}
        </Popover>
      )}
      {data.hatched && !data.species ? (
        <PetChooseDialog
          open={!chooseDismissed}
          pet={data}
          saving={choose.isPending}
          onClose={() => setChooseDismissed(true)}
          onChoose={(species, name) => choose.mutate({ species, name })}
        />
      ) : null}
    </>
  );
}
