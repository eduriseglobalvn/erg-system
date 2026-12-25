import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import useMediaQuery from "@mui/material/useMediaQuery";

import { ergMobileDockClearance } from "@/components/portal/erg-mobile-dock";
import { formatDateVi, inputDateToVi, todayInput } from "@/domain/formatters/format-date";
import { choosePet, feedPet, loadMyPet, studentPetKeys, type StudentPet } from "@/features/elearning/student-pet/api/student-pet-api";
import { PetFigure } from "@/features/elearning/student-pet/components/pet-art";
import { ErgButton, ErgDialog } from "@/components/erg-mui";
import { PetChooseDialog, PetRevealDialog } from "@/features/elearning/student-pet/components/pet-choose-dialog";
import { PetLeftDialog } from "@/features/elearning/student-pet/components/pet-left-dialog";
import { loadMyWallet, studentWalletKeys } from "@/features/elearning/student-pet/api/student-wallet-api";
import { HUNGRY_BELOW, eggArt, giftSeen, hideToday, isHiddenToday, leftSeen, markGiftSeen, markLeftSeen, petMood, petName, ROAM_FROM_STAGE, roamOn, warmthText } from "@/features/elearning/student-pet/pet-model";
import { ACT_GAP_MS, idleAct, PLAY_MS, TALK_MS, tapAct, type PetAct, type TalkContext } from "@/features/elearning/student-pet/pet-talk";
import { usePetPosition, usePetSize } from "@/features/elearning/student-pet/use-pet-position";
import { usePetRoam } from "@/features/elearning/student-pet/use-pet-roam";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";

type Props = { accountId: string; mobile: boolean; floating: boolean; assignments: { status: string; dueAt?: string | null }[]; onDoAssignments: () => void; onOpenShop: () => void };

const CHIP = 26; // the chip under an egg or a hungry PET
const EAT_MS = 2000;

/** Mount once in the student shell: the floating PET (egg until the hatch) that plays, talks and roams by itself, its small menu, the species choice and the "đã rời đi" notice. Its care screen is the shop's first shelf. */
export default function PetGate({ accountId, mobile, floating, assignments, onDoAssignments, onOpenShop }: Props) {
  const queryClient = useQueryClient();
  const [hidden, setHidden] = useState(() => isHiddenToday(accountId));
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [chooseDismissed, setChooseDismissed] = useState(false);
  const [leftClosed, setLeftClosed] = useState(false);
  const [giftClosed, setGiftClosed] = useState(false);
  const [revealed, setRevealed] = useState<StudentPet | null>(null);
  // As large as the screen allows: over a quarter of its short side.
  const size = usePetSize(0.28, 150, 280);
  const { position, handlers, consumeDrag, place } = usePetPosition(`erg.student-pet.position.${accountId}`, size, size + CHIP);
  const pet = useQuery({ queryKey: studentPetKeys.mine(accountId), queryFn: ({ signal }) => loadMyPet(signal), enabled: !hidden });
  const wallet = useQuery({ queryKey: studentWalletKeys.mine(accountId), queryFn: ({ signal }) => loadMyWallet(signal), enabled: !hidden });
  const store = (next: StudentPet) => queryClient.setQueryData(studentPetKeys.mine(accountId), next);
  const [eating, setEating] = useState(false);
  const feed = useMutation({ mutationFn: feedPet, onSuccess: (next) => { store(next); setEating(true); } });
  useEffect(() => {
    if (!eating) return;
    const timer = window.setTimeout(() => setEating(false), EAT_MS);
    return () => window.clearTimeout(timer);
  }, [eating]);
  const choose = useMutation({
    mutationFn: ({ species, name }: { species: string | null; name: string | null }) => choosePet(species, name),
    onSuccess: (next, { species }) => { store(next); if (species == null) setRevealed(next); },
  });

  const data = pet.data;
  const box = useRef<HTMLDivElement | null>(null);
  const stillMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const alive = Boolean(data?.hatched && data.species && !data.paused);
  const mood = data ? petMood(data) : "happy";
  const dueToday = assignments.some((a) => a.status === "not_started" && formatDateVi(a.dueAt) === inputDateToVi(todayInput()));

  // What the PET is doing by itself right now: a gesture, with a speech bubble when it talks.
  const [act, setAct] = useState<(PetAct & { left: boolean }) | null>(null);
  const talk = useRef<TalkContext | null>(null);
  useEffect(() => {
    talk.current = data ? { mood, name: petName(data), dueToday, streak: data.streak, expToNext: data.nextStageAt == null ? null : data.nextStageAt - data.growth, seeds: data.seeds, hour: new Date().getHours() } : null;
  });
  // The bubble opens towards the middle of the screen.
  const perform = (next: PetAct) => setAct({ ...next, left: (box.current?.getBoundingClientRect().left ?? window.innerWidth) < window.innerWidth / 2 });
  useEffect(() => {
    if (!act) return;
    const timer = window.setTimeout(() => setAct(null), act.text ? TALK_MS : PLAY_MS);
    return () => window.clearTimeout(timer);
  }, [act]);
  // Left alone it acts every few seconds; the first act comes right after the portal opens.
  const lively = alive && floating && !anchor && !eating && !stillMotion && !act;
  const acted = useRef(false);
  useEffect(() => {
    if (!lively) return;
    const wait = acted.current ? ACT_GAP_MS[0] + Math.random() * (ACT_GAP_MS[1] - ACT_GAP_MS[0]) : 1200;
    const timer = window.setTimeout(() => {
      if (document.hidden || !talk.current) return;
      acted.current = true;
      setAct({ ...idleAct(talk.current), left: (box.current?.getBoundingClientRect().left ?? window.innerWidth) < window.innerWidth / 2 });
    }, wait);
    return () => window.clearTimeout(timer);
  }, [lively]);

  // From level 2 a happy PET runs around by itself between its acts.
  const canRoam = alive && data!.stage >= ROAM_FROM_STAGE;
  const [roam, clearRoam] = usePetRoam(canRoam && roamOn(accountId) && lively && mood === "happy", box, mobile ? 96 : 24);
  if (hidden || !data || data.paused) return null;
  const close = () => setAnchor(null);
  const doAssignments = () => { close(); onDoAssignments(); };
  const left = data.leftPet && !leftClosed && !leftSeen(accountId, data.leftPet.at) ? data.leftPet : null;
  // The comeback gift (a hand-in after 7 days away): told once, by its time.
  const giftAt = data.recent.find((e) => e.kind === "GIFT")?.at;
  const gift = giftAt && !giftClosed && !giftSeen(accountId, giftAt) ? giftAt : null;
  const closeGift = () => { if (giftAt) markGiftSeen(accountId, giftAt); setGiftClosed(true); };
  const closeLeft = () => { if (data.leftPet) markLeftSeen(accountId, data.leftPet.at); setLeftClosed(true); };
  const hungry = data.hatched && data.fullness < HUNGRY_BELOW;

  return (
    <>
      {/* Off on the shop page: its hero already shows the PET, and on a phone the button covered a shelf card. */}
      {floating ? <Box
        ref={box}
        {...handlers}
        // A drag starts from where the PET roamed to.
        onPointerDown={(e) => { if (roam) { const r = e.currentTarget.getBoundingClientRect(); place({ x: r.left, y: r.top }); clearRoam(); } handlers.onPointerDown(e); }}
        sx={{
          position: "fixed",
          zIndex: (theme) => theme.zIndex.speedDial,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 0.5,
          width: size,
          touchAction: "none",
          ...(roam ? { left: roam.spot.x, top: roam.spot.y, transition: roam.ms ? `left ${roam.ms}ms linear, top ${roam.ms}ms linear` : "none" } : position ? { left: position.x, top: position.y } : { right: { xs: 8, md: 24 }, bottom: mobile ? ergMobileDockClearance(12) : 24 }),
        }}
      >
        {act?.text ? (
          <Box role="status" sx={{ ...tokens.type.small, position: "absolute", bottom: "100%", ...(act.left ? { left: 0 } : { right: 0 }), mb: 0.5, width: "max-content", maxWidth: 220, px: 1.5, py: 1, borderRadius: `${tokens.radius.card}px`, bgcolor: "background.paper", color: "text.primary", border: "1px solid", borderColor: "divider", boxShadow: tokens.shadow.float }}>
            {act.text}
          </Box>
        ) : null}
        <ButtonBase
          aria-label={data.hatched ? `${petName(data)}, PET của bạn. Bấm để trò chuyện, giữ và kéo để đổi chỗ` : `Trứng đang ấp, ${warmthText(data)}`}
          aria-haspopup="menu"
          onClick={(e) => {
            if (consumeDrag()) return;
            // Until a species is chosen the button brings the choice back.
            if (data.hatched && !data.species) { setChooseDismissed(false); return; }
            if (alive && talk.current) perform(tapAct(talk.current));
            setAnchor(e.currentTarget);
          }}
          sx={{
            width: size,
            height: size,
            borderRadius: `${tokens.radius.card}px`,
            cursor: "grab",
            "@keyframes petBob": { "0%, 100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-3px)" } },
            "@keyframes petHop": { "0%, 100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-10px)" } },
            animation: roam?.moving ? "petHop .42s ease-in-out infinite" : "petBob 2.4s ease-in-out infinite",
            "@media (prefers-reduced-motion: reduce)": { animation: "none" },
          }}
        >
          <Box sx={{ display: "flex", transform: roam?.facing === -1 ? "scaleX(-1)" : undefined }}>
            <PetFigure hatched={data.hatched} species={data.species} stage={data.stage} size={size} mood={mood} clip={eating ? "eat" : roam?.moving ? "run" : act?.clip} worn={wallet.data?.worn} egg={eggArt(data)} />
          </Box>
        </ButtonBase>
        {hungry || !data.hatched ? (
          <Box
            component="span"
            sx={{
              ...tokens.type.smallStrong,
              mt: -1,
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
            {data.hatched ? `Đói · no ${data.fullness}%` : warmthText(data)}
          </Box>
        ) : null}
      </Box> : null}
      <Menu open={Boolean(anchor)} anchorEl={anchor} onClose={close} anchorOrigin={{ vertical: "top", horizontal: "center" }} transformOrigin={{ vertical: "bottom", horizontal: "center" }}>
        {alive ? <MenuItem disabled={data.seeds < 1 || data.fullness >= 100 || feed.isPending} onClick={() => { close(); feed.mutate(); }}>Cho ăn 1 hạt (còn {data.seeds})</MenuItem> : null}
        <MenuItem onClick={() => { close(); onOpenShop(); }}>{data.hatched ? "Chăm PET ở Cửa hàng" : "Xem trứng ở Cửa hàng"}</MenuItem>
        <MenuItem onClick={() => { hideToday(accountId); close(); setHidden(true); }}>Ẩn hôm nay</MenuItem>
      </Menu>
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
      {gift && !left ? (
        <ErgDialog open onClose={closeGift} maxWidth="xs" fullWidth title="Mừng bạn quay lại!" description="Bạn được tặng 1 trứng ngẫu nhiên vì đã nộp bài trở lại sau nhiều ngày nghỉ. Trứng nằm ở Cửa hàng, kệ Trứng."
          actions={<ErgButton onClick={() => { closeGift(); close(); onOpenShop(); }}>Xem trứng</ErgButton>}>
          <Box sx={{ display: "flex", justifyContent: "center" }}><PetFigure hatched={false} species={null} stage={1} size={96} /></Box>
        </ErgDialog>
      ) : null}
      {revealed ? <PetRevealDialog pet={revealed} onClose={() => setRevealed(null)} /> : null}
    </>
  );
}
