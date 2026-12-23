import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Drawer from "@mui/material/Drawer";
import Popover from "@mui/material/Popover";

import { ergMobileDockClearance } from "@/components/portal/erg-mobile-dock";
import { formatDateVi, inputDateToVi, todayInput } from "@/domain/formatters/format-date";
import { choosePet, feedPet, loadMyPet, studentPetKeys, type StudentPet } from "@/features/elearning/student-pet/api/student-pet-api";
import { PetFigure } from "@/features/elearning/student-pet/components/pet-art";
import { PetChooseDialog, PetRevealDialog } from "@/features/elearning/student-pet/components/pet-choose-dialog";
import { PetCollectionDialog } from "@/features/elearning/student-pet/components/pet-collection-dialog";
import { PetLeftDialog } from "@/features/elearning/student-pet/components/pet-left-dialog";
import { PetPanel } from "@/features/elearning/student-pet/components/pet-panel";
import { loadMyWallet, studentWalletKeys } from "@/features/elearning/student-pet/api/student-wallet-api";
import { HUNGRY_BELOW, eggArt, hideToday, isHiddenToday, leftSeen, markLeftSeen, petMood, petName, takeReminder, tierOf, warmthText } from "@/features/elearning/student-pet/pet-model";
import { usePetPosition } from "@/features/elearning/student-pet/use-pet-position";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";

type Props = { accountId: string; mobile: boolean; floating: boolean; assignments: { status: string; dueAt?: string | null }[]; onDoAssignments: () => void; onOpenShop: () => void };

const SIZE = 96;
const HEIGHT = SIZE + 26; // button + chip below it
const REMIND_MS = 8000; // the 2 s wave, four times

const chipText = (pet: StudentPet) => (pet.hatched ? `${pet.fullness < HUNGRY_BELOW ? "Đói · no" : "No"} ${pet.fullness}%` : warmthText(pet));

/** Mount once in the student shell: the floating PET (egg until the hatch), its panel, the species choice, the collection and the "đã rời đi" notice. */
export default function PetGate({ accountId, mobile, floating, assignments, onDoAssignments, onOpenShop }: Props) {
  const queryClient = useQueryClient();
  const [hidden, setHidden] = useState(() => isHiddenToday(accountId));
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [chooseDismissed, setChooseDismissed] = useState(false);
  const [collection, setCollection] = useState(false);
  const [leftClosed, setLeftClosed] = useState(false);
  const [revealed, setRevealed] = useState<StudentPet | null>(null);
  const { position, handlers, consumeDrag } = usePetPosition(`erg.student-pet.position.${accountId}`, SIZE, HEIGHT);
  const pet = useQuery({ queryKey: studentPetKeys.mine(accountId), queryFn: ({ signal }) => loadMyPet(signal), enabled: !hidden });
  const wallet = useQuery({ queryKey: studentWalletKeys.mine(accountId), queryFn: ({ signal }) => loadMyWallet(signal), enabled: !hidden });
  const store = (next: StudentPet) => queryClient.setQueryData(studentPetKeys.mine(accountId), next);
  const [eating, setEating] = useState(false);
  const feed = useMutation({ mutationFn: feedPet, onSuccess: (next) => { store(next); setEating(true); } });
  // The eat motion is one 2 s loop (24 frames, 83 ms each).
  useEffect(() => {
    if (!eating) return;
    const timer = window.setTimeout(() => setEating(false), 2000);
    return () => window.clearTimeout(timer);
  }, [eating]);
  const choose = useMutation({
    mutationFn: ({ species, name }: { species: string | null; name: string | null }) => choosePet(species, name),
    onSuccess: (next, { species }) => { store(next); if (species == null) setRevealed(next); },
  });

  const data = pet.data;
  const [reminding, setReminding] = useState(false);
  const reminded = useRef(false);
  const dueToday = assignments.some((a) => a.status === "not_started" && formatDateVi(a.dueAt) === inputDateToVi(todayInput()));
  const callable = dueToday && floating && data?.hatched && !data.paused ? data.species : null;
  // Once per opening of the portal; the PET's tier decides whether it waves (see takeReminder).
  useEffect(() => {
    if (!callable || reminded.current) return;
    const timer = window.setTimeout(() => { reminded.current = true; setReminding(takeReminder(accountId, callable)); }, 1000);
    return () => window.clearTimeout(timer);
  }, [accountId, callable]);
  useEffect(() => {
    if (!reminding) return;
    const timer = window.setTimeout(() => setReminding(false), REMIND_MS);
    return () => window.clearTimeout(timer);
  }, [reminding]);
  if (hidden || !data || data.paused) return null;
  const close = () => setAnchor(null);
  const doAssignments = () => { close(); setCollection(false); onDoAssignments(); };
  const left = data.leftPet && !leftClosed && !leftSeen(accountId, data.leftPet.at) ? data.leftPet : null;
  const closeLeft = () => { if (data.leftPet) markLeftSeen(accountId, data.leftPet.at); setLeftClosed(true); };
  const panel = (
    <PetPanel
      pet={data}
      feeding={feed.isPending}
      eating={eating}
      wallet={wallet.data}
      onShowShop={() => { close(); onOpenShop(); }}
      onFeed={() => feed.mutate()}
      onClose={close}
      onHideToday={() => { hideToday(accountId); close(); setHidden(true); }}
      onDoAssignments={doAssignments}
      onShowCollection={() => { close(); setCollection(true); }}
    />
  );
  const hungry = data.hatched && data.fullness < HUNGRY_BELOW;

  return (
    <>
      {/* Off on the shop page: its hero already shows the PET, and on a phone the button covered a shelf card. */}
      {floating ? <Box
        {...handlers}
        sx={{
          position: "fixed",
          zIndex: (theme) => theme.zIndex.speedDial,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 0.5,
          width: SIZE,
          touchAction: "none",
          ...(position ? { left: position.x, top: position.y } : { right: { xs: 16, md: 24 }, bottom: mobile ? ergMobileDockClearance(12) : 24 }),
        }}
      >
        {reminding && tierOf(data.species) === "S" ? (
          <Box role="status" sx={{ ...tokens.type.small, position: "absolute", bottom: "100%", right: 0, mb: 1, width: 200, px: 1.5, py: 1, borderRadius: `${tokens.radius.card}px`, bgcolor: "background.paper", border: "1px solid", borderColor: "divider", boxShadow: tokens.shadow.float }}>
            Hôm nay có bài đến hạn, mình làm cùng nhé!
          </Box>
        ) : null}
        <ButtonBase
          aria-label={data.hatched ? "Mở PET của bạn, giữ và kéo để đổi chỗ" : `Mở trứng đang ấp, ${warmthText(data)}`}
          aria-haspopup="dialog"
          onClick={(e) => {
            if (consumeDrag()) return;
            // Until a species is chosen the button brings the choice back.
            if (data.hatched && !data.species) setChooseDismissed(false);
            else setAnchor(e.currentTarget);
          }}
          sx={{
            width: SIZE,
            height: SIZE,
            borderRadius: "50%",
            bgcolor: "background.paper",
            border: "1px solid",
            borderColor: "divider",
            boxShadow: tokens.shadow.float,
            cursor: "grab",
            "@keyframes petBob": { "0%, 100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-3px)" } },
            animation: "petBob 2.4s ease-in-out infinite",
            "@media (prefers-reduced-motion: reduce)": { animation: "none" },
          }}
        >
          <PetFigure hatched={data.hatched} species={data.species} stage={data.stage} size={76} mood={petMood(data)} motion={eating ? "eat" : reminding ? "remind" : undefined} worn={wallet.data?.worn} egg={eggArt(data)} />
        </ButtonBase>
        <Box
          component="span"
          sx={{
            ...tokens.type.smallStrong,
            px: 1,
            py: 0.25,
            borderRadius: tokens.radius.chip,
            border: "1px solid",
            borderColor: hungry ? tokens.statusTint.warning.dot : "divider",
            bgcolor: hungry ? tokens.statusTint.warning.bg : "background.paper",
            color: hungry ? tokens.statusTint.warning.color : "text.primary",
            whiteSpace: "nowrap",
            pointerEvents: "none",
          }}
        >
          {chipText(data)}
        </Box>
      </Box> : null}
      {mobile ? (
        <Drawer anchor="bottom" open={Boolean(anchor)} onClose={close} slotProps={{ paper: { sx: { borderTopLeftRadius: `${tokens.radius.shell}px`, borderTopRightRadius: `${tokens.radius.shell}px`, maxHeight: "85vh" } } }}>
          <Box role="dialog" aria-label="PET">{panel}</Box>
        </Drawer>
      ) : (
        <Popover
          open={Boolean(anchor)}
          anchorEl={anchor}
          onClose={close}
          anchorOrigin={{ vertical: "top", horizontal: "center" }}
          transformOrigin={{ vertical: "bottom", horizontal: "center" }}
          slotProps={{ paper: { role: "dialog", "aria-label": "PET", sx: { mt: -1, maxHeight: "calc(100vh - 32px)", borderRadius: `${tokens.radius.shell}px`, boxShadow: tokens.shadow.float } } }}
        >
          {panel}
        </Popover>
      )}
      <PetCollectionDialog key={data.species ?? "egg"} open={collection} warmth={warmthText(data)} mine={data.hatched && data.species ? { species: data.species, stage: data.stage, name: petName(data) } : null} onClose={() => setCollection(false)} onDoAssignments={doAssignments} />
      {left ? <PetLeftDialog pet={data} left={left} onClose={closeLeft} onDoAssignments={() => { closeLeft(); doAssignments(); }} /> : null}
      {!left && data.hatched && !data.species ? (
        <PetChooseDialog
          open={!chooseDismissed}
          pet={data}
          saving={choose.isPending}
          onClose={() => setChooseDismissed(true)}
          onChoose={(species, name) => choose.mutate({ species, name })}
        />
      ) : null}
      {revealed ? <PetRevealDialog pet={revealed} onClose={() => setRevealed(null)} /> : null}
    </>
  );
}
