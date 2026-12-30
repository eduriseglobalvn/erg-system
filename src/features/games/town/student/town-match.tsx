// One student's game in a room. The server keeps the table (rounds, dice, money, who owns what); this shows it on the
// board and sends what the student wants to do. Their question is asked in the homework player.
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from "react";

import { normalizeBackendQuestion } from "@/domain/quiz/question-normalizers";
import type { AnswerPayload } from "@/domain/quiz/types";
import { loadMyPet, studentPetKeys } from "@/features/elearning/student-pet/api/student-pet-api";
import type { ClientMessage, PlayerState } from "@/features/games/game-types";
import { formatClock } from "@/features/games/hack/ui/hack-ui";
import { remainingMs, type RoomViewState } from "@/features/games/room-state";
import type { HandCard } from "@/features/games/town/engine/town-board";
import { playSound, wakeSound } from "@/features/games/town/engine/town-sound";
import type { StagePet } from "@/features/games/town/engine/town-stage";
import { meetingOf, readTable, type TownEvent } from "@/features/games/town/engine/town-table";
import { CardTarget, TownDialog } from "@/features/games/town/student/town-dialogs";
import { TownHud } from "@/features/games/town/student/town-hud";
import { useTownLayout } from "@/features/games/town/student/town-layout";
import { GOLD, nameIn, NIGHT, Seconds, stageSx } from "@/features/games/town/student/town-parts";
import { OfferMaker, OfferReply } from "@/features/games/town/student/town-trade";
import { useTownStage } from "@/features/games/town/student/use-town-stage";
import { askCopy, describeEvent, meetingCopy } from "@/features/games/town/ui/town-copy";
import { QuestionCard } from "@/features/games/ui/question-card";
import { useNow } from "@/features/games/use-now";
import { getAuthScope } from "@/platform/auth/api/auth-storage";

/** The clock turns yellow for the last seconds. */
const HURRY_MS = 30_000;
const RESULT_SHOWN_MS = 1500;
const NEWS_MS = 3200;

function Clock({ state }: { state: RoomViewState }) {
  const left = remainingMs(state, useNow(250));
  return <Box component="span" role="timer" aria-label="Thời gian còn lại" sx={{ fontVariantNumeric: "tabular-nums", color: left < HURRY_MS ? "warning.light" : undefined }}>{formatClock(left)}</Box>;
}

/** The PET the student walks the board with: their hatched one. `?pet=<species>:<stage>` in the address picks one, to try a look. */
function useMyPet(): StagePet | null {
  const { portal, accountId = "" } = getAuthScope();
  const forced = /^([a-z0-9]{1,24}):([1-6])$/.exec(new URLSearchParams(window.location.search).get("pet") ?? "");
  const pet = useQuery({ queryKey: studentPetKeys.mine(accountId), queryFn: ({ signal }) => loadMyPet(signal), enabled: !forced && portal === "elearning" && Boolean(accountId), retry: false, staleTime: Infinity }).data;
  if (forced) return { species: forced[1], stage: Number(forced[2]) };
  return pet?.hatched && pet.species ? { species: pet.species, stage: pet.stage } : null;
}

/** News too good to stand in the small line: shown large for a moment. */
const isNews = (event: TownEvent, meId: string) => event.type === "group" || event.type === "rush" || event.type === "bell" || (event.by === meId && ["detained", "freed", "pardoned"].includes(event.type));

function News({ text, left }: { text: string; left: number }) {
  return (
    <Box sx={{ position: "absolute", left, right: 0, top: "18%", display: "grid", placeItems: "center", px: 2, pointerEvents: "none" }}>
      <Typography role="status" variant="h3" component="p" sx={{ px: 3, py: 1.25, borderRadius: "18px", textAlign: "center", bgcolor: GOLD, color: NIGHT, boxShadow: "0 12px 34px rgba(6,14,30,.5)", animation: "townNews .32s ease-out", "@keyframes townNews": { from: { transform: "scale(.7)", opacity: 0 } }, "@media (prefers-reduced-motion: reduce)": { animation: "none" } }}>{text}</Typography>
    </Box>
  );
}

type TownMatchProps = { state: RoomViewState; me: PlayerState; send: (message: ClientMessage) => boolean };

export function TownMatch({ state, me, send }: TownMatchProps) {
  const meId = me.playerId;
  const stageRef = useRef<HTMLDivElement | null>(null);
  const table = useMemo(() => readTable(state.town?.view), [state.town]);
  const at = state.town?.at ?? 0;
  const running = state.phase === "RUNNING";
  const held = !running || state.connection !== "open";
  const layout = useTownLayout();
  useTownStage(stageRef, table, meId, layout.insets);

  // The PET is only a look: the server passes it on to the table and nothing else.
  const pet = useMyPet();
  const [species, petStage] = [pet?.species ?? "", pet?.stage ?? 0];
  const mine = table?.seats.find(({ id }) => id === meId);
  const shown = mine ? `${mine.pet ?? ""}/${mine.petStage}` : null;
  const told = useRef("");
  useEffect(() => {
    const wanted = `${species}/${petStage}`;
    if (held || shown === null || !species || shown === wanted || told.current === wanted) return;
    if (send({ type: "town.pet", data: { species, stage: petStage } })) told.current = wanted;
  }, [held, shown, species, petStage, send]);

  const mayRoll = table?.phase === "ROLL" && mine !== undefined && !mine.rolled && !mine.detained && !held;
  const rollKey = useEffectEvent((event: KeyboardEvent) => {
    wakeSound();
    // On a button the space bar presses that button.
    if (event.code !== "Space" || event.repeat || !mayRoll || (event.target instanceof HTMLElement && event.target.closest("button, input, textarea"))) return;
    event.preventDefault();
    send({ type: "town.roll", data: {} });
  });
  useEffect(() => {
    window.addEventListener("keydown", rollKey);
    window.addEventListener("pointerdown", wakeSound);
    return () => {
      window.removeEventListener("keydown", rollKey);
      window.removeEventListener("pointerdown", wakeSound);
    };
  }, []);

  // ---- the player's question. An ask is told apart by the moment it starts: the same question can come round again. ----
  const ask = table?.ask ?? null;
  const [kept, setKept] = useState<{ key: number; raw: unknown } | null>(null);
  if (ask?.question && kept?.key !== ask.startsAt) setKept({ key: ask.startsAt, raw: ask.question });
  // `before`: the last mark when this answer went out, so the mark of an older answer to the same question is not taken for it.
  const [sent, setSent] = useState<{ key: number; error: RoomViewState["error"]; before: RoomViewState["townAnswered"] } | null>(null);
  const [closed, setClosed] = useState(0);
  const { error, townAnswered } = state;
  const asked = ask && kept?.key === ask.startsAt ? kept : null;
  const mineSent = asked !== null && sent?.key === asked.key;
  const marked = mineSent && townAnswered !== sent.before ? townAnswered : null;
  const question = useMemo(() => {
    if (!asked) return null;
    const plain = normalizeBackendQuestion(asked.raw, 0, {}, "server-authoritative");
    const answerKey = plain && marked?.questionId === plain.id ? marked.correctAnswer : null;
    return plain && answerKey ? (normalizeBackendQuestion(asked.raw, 0, { [plain.id]: answerKey }, "client-first") ?? plain) : plain;
  }, [asked, marked]);
  const outcome = question && marked?.questionId === question.id ? { correct: marked.correct, known: Boolean(marked.correctAnswer), solution: marked.solution ?? "" } : null;
  const open = table?.phase === "QUESTION" || (table?.phase === "WALK" && ask?.purpose === "JAIL");
  // After a reload the server knows my answer and this page does not: nothing left to show.
  const card = table && ask && asked && question && closed !== asked.key && (open ? !ask.answered || mineSent : outcome !== null);

  // The same functions and words from one draw to the next: the homework player restarts its timers when they change.
  const askedKey = asked?.key ?? 0;
  const answer = useCallback((value: AnswerPayload) => {
    if (askedKey && send({ type: "town.answer", data: { answer: value } })) setSent({ key: askedKey, error, before: townAnswered });
  }, [askedKey, error, townAnswered, send]);
  const close = useCallback(() => setClosed(askedKey), [askedKey]);
  const right = outcome?.correct;
  const marks = useMemo(() => (right === undefined ? [] : [right]), [right]);
  // Once the answer is marked the card goes away by itself, so the player sees the board while the others answer.
  useEffect(() => {
    if (right === undefined) return undefined;
    playSound(right ? "right" : "wrong");
    if (!right) return undefined;
    const timer = window.setTimeout(close, RESULT_SHOWN_MS);
    return () => window.clearTimeout(timer);
  }, [right, close]);

  const nameOf = table ? nameIn(table, meId) : () => "";
  const others = table && ask ? [...ask.with, ...(ask.rival ? [ask.rival] : [])].map(nameOf).join(", ") : "";
  const [purpose, askTile, streak] = [ask?.purpose ?? "BONUS", ask?.tile ?? 0, mine?.freeStreak ?? 0];
  const copy = useMemo(() => askCopy({ purpose, tile: askTile }, others, streak), [purpose, askTile, others, streak]);

  // ---- news, cards and trades ----
  const latest = table?.events.findLast((event) => isNews(event, meId));
  const [news, setNews] = useState<{ seq: number; over: boolean } | null>(null);
  // What is already there when the page opens is old.
  if (table && news === null) setNews({ seq: latest?.seq ?? 0, over: true });
  else if (latest && news && latest.seq > news.seq) setNews({ seq: latest.seq, over: false });
  const newsSeq = news && !news.over ? news.seq : 0;
  useEffect(() => {
    if (!newsSeq) return undefined;
    const timer = window.setTimeout(() => setNews({ seq: newsSeq, over: true }), NEWS_MS);
    return () => window.clearTimeout(timer);
  }, [newsSeq]);

  const [picked, setPicked] = useState<{ card: HandCard; round: number } | null>(null);
  const [trading, setTrading] = useState(false);
  const meeting = table?.phase === "WALK" ? meetingOf(table, meId) : null;
  const note = table ? (table.events.map((event) => describeEvent(event, nameOf)).findLast((line) => line !== null) ?? null) : null;
  const left = layout.insets.left;
  const offer = table?.offers.find(({ to }) => to === meId);

  let dialog = null;
  if (table && mine && !card) {
    const props = { table, meId, at, running, held, act: send, me: mine, left };
    const playing = picked && picked.round === table.round && table.phase === "ROLL" && !mine.rolled && table.hand.includes(picked.card);
    // A choice with its own short time goes before a trade, which stays open behind it.
    const urgent = table.phase === "DEAL" || table.phase === "AUCTION" || mine.flying || mine.debt > 0;
    if (urgent) dialog = <TownDialog {...props} />;
    else if (offer) dialog = <OfferReply {...props} offer={offer} />;
    else if (playing) dialog = <CardTarget {...props} card={picked.card} onClose={() => setPicked(null)} />;
    else dialog = trading ? null : <TownDialog {...props} />;
  }

  return (
    <Box sx={stageSx}>
      <Box ref={stageRef} sx={{ position: "absolute", inset: 0 }} />
      {table && mine ? (
        <TownHud
          table={table} meId={meId} at={at} running={running} held={held} act={send} layout={layout} note={note} meeting={meeting && meetingCopy(meeting.ids.map(nameOf), meeting.tile, meeting.race)}
          clock={<Clock state={state} />}
          rank={state.leaderboard?.me ? String(state.leaderboard.me.rank) : ""}
          onPlay={(chosen) => setPicked({ card: chosen, round: table.round })}
          onTrade={() => setTrading(true)}
        />
      ) : (
        <Typography role="status" variant="h4" component="p" sx={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%, -50%)", color: "common.white", textShadow: "0 1px 6px rgba(0,0,0,.6)" }}>Đang xếp chỗ ở bàn…</Typography>
      )}
      {/* Kept while something more urgent or a question is over it, so a half-written offer is not lost. */}
      {trading && table && mine && <Box sx={{ display: dialog || card ? "none" : "contents" }}><OfferMaker table={table} meId={meId} at={at} running={running} held={held} act={send} me={mine} left={left} onClose={() => setTrading(false)} /></Box>}
      {dialog}
      {newsSeq > 0 && !card && latest && <News text={describeEvent(latest, nameOf) ?? ""} left={left} />}
      {card && (
        <>
          <QuestionCard
            key={asked.key}
            kind={ask.purpose}
            copy={copy}
            total={1}
            marks={marks}
            question={question}
            outcome={outcome}
            // A refused answer (an error after it was sent) can be sent again.
            locked={held || (mineSent && sent.error === error)}
            onSubmit={answer}
            onNext={close}
            quick
          />
          {open && <Typography role="timer" aria-label="Thời gian trả lời còn lại" variant="subtitle1" component="p" sx={{ position: "absolute", left: "50%", top: 4, transform: "translateX(-50%)", px: 2, borderRadius: "999px", color: "common.white", bgcolor: "rgba(12,20,44,.85)" }}>⏱ <Seconds table={table} at={at} running={running} deadline={ask.deadline} /> giây</Typography>}
        </>
      )}
    </Box>
  );
}
