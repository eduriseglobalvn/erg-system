import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import ClickAwayListener from "@mui/material/ClickAwayListener";
import useMediaQuery from "@mui/material/useMediaQuery";

import { ergMobileDockClearance } from "@/components/portal/erg-mobile-dock";
import { formatDateVi, inputDateToVi, todayInput } from "@/domain/formatters/format-date";
import { choosePet, feedPet, loadMyPet, studentPetKeys, type StudentPet } from "@/features/elearning/student-pet/api/student-pet-api";
import { BoughtEgg, PetFigure, petHeadTop } from "@/features/elearning/student-pet/components/pet-art";
import { PetBuddy } from "@/features/elearning/student-pet/components/pet-buddy";
import { PetBubble } from "@/features/elearning/student-pet/components/pet-bubble";
import { ErgButton, ErgDialog } from "@/components/erg-mui";
import { hatchSummary, isRetired, PetChooseDialog } from "@/features/elearning/student-pet/components/pet-choose-dialog";
import { PetHatchStage } from "@/features/elearning/student-pet/components/pet-hatch-stage";
import { PetLeftDialog } from "@/features/elearning/student-pet/components/pet-left-dialog";
import { loadMyWallet, studentWalletKeys } from "@/features/elearning/student-pet/api/student-wallet-api";
import { HUNGRY_BELOW, eggArt, eggReady, eggTier, giftSeen, hideToday, isHiddenToday, leftSeen, markClimbsSeen, markGiftSeen, markLeftSeen, myPets, newClimb, petMood, petName, PETS_SHOWN, ROAM_FROM_STAGE, roamOn, tierOf, TIER_LABELS, warmthText } from "@/features/elearning/student-pet/pet-model";
import { ACT_GAP_MS, RECENT_LINES, chatAct, fedAct, givenName, idleAct, PLAY_MS, TALK_MS, tapAct, type PetAct, type TalkContext } from "@/features/elearning/student-pet/pet-talk";
import type { ShopShelf } from "@/features/elearning/student-pet/components/pet-shop-shelves";
import { usePetClearSpot } from "@/features/elearning/student-pet/pet-clear-spot";
import { usePetPosition, usePetSize } from "@/features/elearning/student-pet/use-pet-position";
import { usePetRoam } from "@/features/elearning/student-pet/use-pet-roam";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";

/** studentName: the student's full name; the PET calls them by their given name. */
type Props = { accountId: string; studentName: string; mobile: boolean; floating: boolean; assignments: { status: string; dueAt?: string | null }[]; onDoAssignments: () => void; onOpenShop: (shelf?: ShopShelf) => void };

const CHIP = 26; // the chip under an egg or a hungry PET
const EAT_MS = 2000;

/** Which way the bubble grows so it stays on screen, from the middle of the PET. */
const bubbleSide = (middle: number) => (middle < 140 ? "left" : middle > window.innerWidth - 140 ? "right" : "center");

/** Mount once in the student shell: the floating PET (egg until the hatch) that plays, talks and roams by itself, the speech bubble it answers in, the species choice and the "đã rời đi" notice. Its care screen is the shop's first shelf. */
export default function PetGate({ accountId, studentName, mobile, floating, assignments, onDoAssignments, onOpenShop }: Props) {
  const queryClient = useQueryClient();
  const [hidden, setHidden] = useState(() => isHiddenToday(accountId));
  // The student tapped the PET: its bubble stays open with the answers to pick.
  const [chat, setChat] = useState(false);
  const [chooseDismissed, setChooseDismissed] = useState(false);
  // Entering the shop offers the choice again: its page has no egg button to bring the dialog back.
  const [inShop, setInShop] = useState(!floating);
  if (inShop === floating) {
    setInShop(!floating);
    if (!floating) setChooseDismissed(false);
  }
  const [leftClosed, setLeftClosed] = useState(false);
  const [giftClosed, setGiftClosed] = useState(false);
  const [, setClimbsClosed] = useState(0);
  const [revealed, setRevealed] = useState<StudentPet | null>(null);
  const pet = useQuery({ queryKey: studentPetKeys.mine(accountId), queryFn: ({ signal }) => loadMyPet(signal), enabled: !hidden });
  // As large as the screen allows: over a quarter of its short side. An egg only waits, so it stays small.
  const petSize = usePetSize(0.28, 150, 280);
  const eggSize = usePetSize(0.11, 88, 104);
  const size = pet.data?.hatched ? petSize : eggSize;
  const { position, handlers, consumeDrag, place } = usePetPosition(`erg.student-pet.position.${accountId}`, size, size + CHIP);
  const wallet = useQuery({ queryKey: studentWalletKeys.mine(accountId), queryFn: ({ signal }) => loadMyWallet(signal), enabled: !hidden });
  const store = (next: StudentPet) => queryClient.setQueryData(studentPetKeys.mine(accountId), next);
  const [eating, setEating] = useState(false);
  const feed = useMutation({ mutationFn: feedPet, onSuccess: (next) => { store(next); setEating(true); setChat(false); perform(talk.current ? fedAct(talk.current) : { clip: "eat" }); } });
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
  // The student may hide the PET being raised too; an egg always shows.
  const onScreen = floating && (!alive || Boolean(data?.shown));
  const mood = data ? petMood(data) : "happy";
  const dueCount = assignments.filter((a) => a.status === "not_started" && formatDateVi(a.dueAt) === inputDateToVi(todayInput())).length;

  // What the PET is doing by itself right now: a gesture, with a speech bubble when it talks.
  const [act, setAct] = useState<(PetAct & { align: "left" | "center" | "right" }) | null>(null);
  const talk = useRef<TalkContext | null>(null);
  useEffect(() => {
    talk.current = data ? { mood, name: petName(data), species: data.species, student: givenName(studentName), dueToday: dueCount > 0, dueCount, day: new Date().getDay(), eggReady: data.eggs.some(eggReady), streak: data.streak, expToNext: data.nextStageAt == null ? null : data.nextStageAt - data.growth, seeds: data.seeds, hour: new Date().getHours() } : null;
  });
  // The bubble sits over the head; next to a screen edge it grows inwards.
  const recent = useRef<string[]>([]);
  const perform = (next: PetAct) => {
    // It remembers its last lines so it does not repeat itself.
    if (next.text) recent.current = [...recent.current.slice(-(RECENT_LINES - 1)), next.text];
    const r = box.current?.getBoundingClientRect();
    const middle = r ? r.left + r.width / 2 : window.innerWidth / 2;
    setAct({ ...next, align: bubbleSide(middle) });
  };
  useEffect(() => {
    if (!act || chat) return;
    const timer = window.setTimeout(() => setAct(null), act.text ? TALK_MS : PLAY_MS);
    return () => window.clearTimeout(timer);
  }, [act, chat]);
  // Left alone it acts every few seconds; the first act comes right after the portal opens.
  const lively = alive && onScreen && !chat && !eating && !stillMotion && !act;
  // From level 2 a happy PET runs around by itself between its acts.
  const canRoam = alive && data!.stage >= ROAM_FROM_STAGE;
  const [roam, clearRoam] = usePetRoam(canRoam && roamOn(accountId) && lively && mood === "happy", box, mobile ? 96 : 24);
  // It finishes a run before its next act.
  const running = Boolean(roam?.moving);
  const acted = useRef(false);
  useEffect(() => {
    if (!lively || running) return;
    const wait = acted.current ? ACT_GAP_MS[0] + Math.random() * (ACT_GAP_MS[1] - ACT_GAP_MS[0]) : 1200;
    const timer = window.setTimeout(() => {
      if (document.hidden || !talk.current) return;
      acted.current = true;
      perform(idleAct(talk.current, Math.random, recent.current));
    }, wait);
    return () => window.clearTimeout(timer);
  }, [lively, running]);
  // Nobody placed it and it does not roam: it waits where it hides no button.
  const waiting = usePetClearSpot(onScreen && Boolean(data) && !roam && !position && !chat, box, mobile ? 96 : 24, mobile ? 8 : 24);
  if (hidden || !data || data.paused) return null;
  const close = () => { setChat(false); setAct(null); };
  const doAssignments = () => { close(); onDoAssignments(); };
  const left = data.leftPet && !leftClosed && !leftSeen(accountId, data.leftPet.at) ? data.leftPet : null;
  // The comeback gift (a hand-in after 7 days away): told once, by its time.
  const giftAt = data.recent.find((e) => e.kind === "GIFT")?.at;
  const gift = giftAt && !giftClosed && !giftSeen(accountId, giftAt) ? giftAt : null;
  const closeGift = () => { if (giftAt) markGiftSeen(accountId, giftAt); setGiftClosed(true); };
  // A random egg that glowed up to a new rarity: told once a step.
  const climbed = left || gift ? null : newClimb(accountId, data.eggs);
  const closeClimb = () => { markClimbsSeen(accountId, data.eggs); setClimbsClosed((n) => n + 1); };
  const closeLeft = () => { if (data.leftPet) markLeftSeen(accountId, data.leftPet.at); setLeftClosed(true); };
  // Hatched, but the student closed the choice: the button stays an egg and says what it waits for.
  const unchosen = data.hatched && !data.species;
  // A bought egg that is warm enough waits for the student to open it; nothing else on the page says so.
  const openable = data.hatched && !unchosen && data.eggs.some(eggReady);
  const hungry = data.hatched && !unchosen && !openable && data.fullness < HUNGRY_BELOW;
  const buddies = myPets(data).flatMap((p) => (p.id !== null && p.shown ? [{ ...p, id: p.id }] : [])).slice(0, onScreen ? PETS_SHOWN - 1 : PETS_SHOWN);
  const headTop = petHeadTop(size, data.stage, data.species, data.hatched && !unchosen);

  return (
    <>
      {/* Off on the shop page: its hero already shows the PET, and on a phone the button covered a shelf card. */}
      {onScreen ? <Box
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
          width: size,
          touchAction: "none",
          // Only the PET's body, its bubble and nothing around them take clicks, so the page under the box stays usable.
          pointerEvents: "none",
          ...(roam ? { left: roam.from.x, top: roam.from.y, transform: `translate3d(${roam.spot.x - roam.from.x}px, ${roam.spot.y - roam.from.y}px, 0)`, transition: roam.ms ? `transform ${roam.ms}ms linear` : "none" } : position ?? waiting ? { left: (position ?? waiting)!.x, top: (position ?? waiting)!.y, transition: position ? "none" : `left ${tokens.motion.duration.slow}ms, top ${tokens.motion.duration.slow}ms` } : { right: { xs: 8, md: 24 }, bottom: mobile ? ergMobileDockClearance(12) : 24 }),
        }}
      >
        {act?.text ? (
          <ClickAwayListener onClickAway={() => { if (chat) close(); }}>
            <Box>
              {/* It may have moved to its waiting place since the bubble opened, so the side is worked out again there. */}
              <PetBubble name={alive ? petName(data) : undefined} text={act.text} tier={tierOf(data.species)} mood={alive ? petMood(data) : undefined} top={headTop} align={waiting && !roam && !position ? bubbleSide(waiting.x + size / 2) : act.align} tail={size / 2}>
                {chat ? (
                  <>
                    {alive ? <Button variant="outlined" size="small" onClick={() => { if (talk.current) perform(chatAct(talk.current, recent.current)); }}>Nói tiếp</Button> : null}
                    {alive ? <Button variant="outlined" size="small" disabled={data.seeds < 1 || data.fullness >= 100 || feed.isPending} onClick={() => feed.mutate()}>Cho ăn ({data.seeds} hạt)</Button> : null}
                    {openable ? <Button variant="outlined" size="small" onClick={() => { close(); onOpenShop("eggs"); }}>Mở trứng</Button> : null}
                    <Button variant="outlined" size="small" onClick={() => { close(); onOpenShop(); }}>{alive ? "Chăm PET" : "Xem trứng"}</Button>
                    <Button variant="text" size="small" onClick={() => { hideToday(accountId); close(); setHidden(true); }}>Ẩn hôm nay</Button>
                  </>
                ) : null}
              </PetBubble>
            </Box>
          </ClickAwayListener>
        ) : null}
        <Box
          sx={{
            display: "flex",
            "& > *": {
              "@keyframes petBob": { "0%, 100%": { translate: "0 0" }, "50%": { translate: "0 -3px" } },
              // The run has its own bounce.
              animation: roam?.moving ? "none" : "petBob 2.4s ease-in-out infinite",
              "@media (prefers-reduced-motion: reduce)": { animation: "none" },
            },
          }}
        >
          <PetFigure hatched={data.hatched} species={data.species} stage={data.stage} size={size} mood={mood} clip={eating ? "eat" : roam?.moving ? "run" : act?.clip} turn={roam?.moving ? roam.facing : 0} worn={wallet.data?.worn} egg={eggArt(data)} />
        </Box>
        <ButtonBase
          data-pet-body
          aria-label={unchosen ? "Trứng đã nở. Bấm để chọn thú" : data.hatched ? `${petName(data)}, PET của bạn. Bấm để trò chuyện, giữ và kéo để đổi chỗ` : `Trứng đang ấp, ${warmthText(data)}`}
          aria-expanded={chat}
          onClick={() => {
            if (consumeDrag()) return;
            // Until a species is chosen the button brings the choice back.
            if (unchosen) { setChooseDismissed(false); return; }
            if (chat) { close(); return; }
            perform(alive && talk.current ? tapAct(talk.current, Math.random, recent.current) : { clip: "idle", text: `Trứng đang ấp: ${warmthText(data)}. Mỗi bài đúng từ nửa số câu làm trứng ấm thêm 1°.` });
            setChat(true);
          }}
          sx={{ position: "absolute", top: headTop, left: "22%", right: "22%", height: size - headTop, borderRadius: `${tokens.radius.card}px`, cursor: "grab", pointerEvents: "auto" }}
        />
        {hungry || openable || unchosen || !data.hatched ? (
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
            }}
          >
            {unchosen ? "Chọn thú" : openable ? "Có trứng mở được" : data.hatched ? `Đói · no ${data.fullness}%` : warmthText(data)}
          </Box>
        ) : null}
      </Box> : null}
      {floating ? buddies.map((p, i) => <PetBuddy key={p.id} accountId={accountId} pet={p} side={onScreen || i > 0 ? "left" : "right"} mobile={mobile} onOpenShop={() => onOpenShop()} />) : null}
      {left ? <PetLeftDialog pet={data} left={left} onClose={closeLeft} onDoAssignments={() => { closeLeft(); doAssignments(); }} /> : null}
      {!left && unchosen && data.firstPick ? (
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
          actions={<ErgButton onClick={() => { closeGift(); close(); onOpenShop("eggs"); }}>Xem trứng</ErgButton>}>
          <Box sx={{ display: "flex", justifyContent: "center" }}><PetFigure hatched={false} species={null} stage={1} size={96} /></Box>
        </ErgDialog>
      ) : null}
      {climbed ? (
        <ErgDialog open onClose={closeClimb} maxWidth="xs" fullWidth title={`Trứng phát sáng, lên hạng ${TIER_LABELS[eggTier(climbed.rarity)]}!`}
          description={eggReady(climbed) ? "Trứng đã đủ ấm. Vào Cửa hàng, kệ Trứng để mở nhé." : climbed.rarity === "S" ? `Trong trứng là một thú Huyền thoại. Ấm đủ ${climbed.need}° là nở.` : `Chắc chắn nở ra thú ${TIER_LABELS[eggTier(climbed.rarity)]} hoặc hiếm hơn. Ấm đủ ${climbed.need}° là nở hoặc lên hạng tiếp.`}
          actions={<ErgButton onClick={() => { closeClimb(); close(); onOpenShop("eggs"); }}>Xem trứng</ErgButton>}>
          <Box sx={{ display: "flex", justifyContent: "center" }}><BoughtEgg egg={climbed} size={150} /></Box>
        </ErgDialog>
      ) : null}
      {revealed || (!left && unchosen && !data.firstPick && !chooseDismissed) ? (
        <PetHatchStage
          egg={eggArt(data)}
          name={data.name}
          title={isRetired(data) ? "PET có hình mới, mở trứng nhé" : undefined}
          note={isRetired(data) ? "Tên, EXP, cấp và hạt giữ nguyên." : hatchSummary(data)}
          saving={choose.isPending}
          pet={revealed}
          onOpen={(name) => choose.mutate({ species: null, name })}
          onClose={() => (revealed ? setRevealed(null) : setChooseDismissed(true))}
        />
      ) : null}
    </>
  );
}
