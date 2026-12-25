// One student's game in a room. The server keeps the table (turns, dice, money, who owns what); this shows it on the
// board and sends what the student wants to do. The table's question is asked in the homework player.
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
import { startTown } from "@/features/games/town/engine/start-town";
import { EMPTY_VIEW, type StagePet, type StageView, type TownStage } from "@/features/games/town/engine/town-stage";
import { readTable, tableClock } from "@/features/games/town/engine/town-table";
import { TableTimer, TownHud, stageSx } from "@/features/games/town/student/town-hud";
import { askCopy, describeEvent } from "@/features/games/town/ui/town-copy";
import { QuestionCard } from "@/features/games/ui/question-card";
import { useNow } from "@/features/games/use-now";
import { getAuthScope } from "@/platform/auth/api/auth-storage";

/** The clock turns yellow for the last seconds. */
const HURRY_MS = 30_000;
const NOTES = 2;
const RESULT_SHOWN_MS = 3000;
const PET_ART = /^[a-z0-9]{1,24}$/;

function Clock({ state }: { state: RoomViewState }) {
  const left = remainingMs(state, useNow(250));
  return <Typography role="timer" aria-label="Thời gian còn lại" variant="h4" component="p" sx={{ fontVariantNumeric: "tabular-nums", color: left < HURRY_MS ? "warning.light" : undefined }}>{formatClock(left)}</Typography>;
}

/** The PET the student walks the board with: their hatched one. `?pet=<species>:<stage>` in the address picks one, to try a look. */
function useMyPet(): StagePet | null {
  const { portal, accountId = "" } = getAuthScope();
  const forced = /^([a-z0-9]{1,24}):([1-6])$/.exec(new URLSearchParams(window.location.search).get("pet") ?? "");
  const pet = useQuery({ queryKey: studentPetKeys.mine(accountId), queryFn: ({ signal }) => loadMyPet(signal), enabled: !forced && portal === "elearning" && Boolean(accountId), retry: false, staleTime: Infinity }).data;
  if (forced) return { species: forced[1], stage: Number(forced[2]) };
  return pet?.hatched && pet.species ? { species: pet.species, stage: pet.stage } : null;
}

type TownMatchProps = { state: RoomViewState; me: PlayerState; send: (message: ClientMessage) => boolean };

export function TownMatch({ state, me, send }: TownMatchProps) {
  const meId = me.playerId;
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stage, setStage] = useState<TownStage | null>(null);
  const table = useMemo(() => readTable(state.town?.view), [state.town]);
  const at = state.town?.at ?? 0;
  const running = state.phase === "RUNNING";
  const held = !running || state.connection !== "open";

  const view = useMemo<StageView>(() => {
    if (!table) return EMPTY_VIEW;
    const seatOf = (id: string) => table.seats.findIndex((seat) => seat.id === id);
    return {
      tokens: table.seats.map(({ id, pos, online, pet, petStage }, seat) => ({ id, seat, pos, me: id === meId, away: !online, pet: pet && PET_ART.test(pet) && petStage >= 1 && petStage <= 6 ? { species: pet, stage: petStage } : null })),
      plots: Object.fromEntries(Object.entries(table.plots).map(([tile, { owner, level, rent }]) => [tile, { seat: Math.max(0, seatOf(owner)), level, rent }])),
      active: table.active,
    };
  }, [table, meId]);

  useEffect(() => {
    const parent = stageRef.current;
    if (!parent) return undefined;
    let live = true;
    let started: TownStage | null = null;
    void startTown(parent).then((next) => {
      if (!live) return next.destroy();
      started = next;
      setStage(next);
    });
    return () => {
      live = false;
      started?.destroy();
      setStage(null);
    };
  }, []);

  // A new throw rolls the dice first; the pieces walk when they lie still. What was thrown before this page opened is not thrown again.
  const seen = useRef<number | null>(null);
  useEffect(() => {
    if (!stage || !table) return undefined;
    const last = seen.current;
    seen.current = table.events.at(-1)?.seq ?? last ?? 0;
    const thrown = last === null ? undefined : table.events.findLast((event) => event.seq > last && event.type === "rolled");
    const dice = thrown && Array.isArray(thrown.dice) ? thrown.dice.map(Number) : null;
    if (!dice) return stage.setView(view);
    let live = true;
    void stage.roll([dice[0], dice[1]]).then(() => live && stage.setView(view));
    return () => {
      live = false;
    };
  }, [stage, table, view]);

  // The PET is only a look: the server passes it on to the table and nothing else.
  const pet = useMyPet();
  const [species, petStage] = [pet?.species ?? "", pet?.stage ?? 0];
  const mySeat = table?.seats.find(({ id }) => id === meId);
  const shown = mySeat ? `${mySeat.pet ?? ""}/${mySeat.petStage}` : null;
  const told = useRef("");
  useEffect(() => {
    const wanted = `${species}/${petStage}`;
    if (held || shown === null || !species || shown === wanted || told.current === wanted) return;
    if (send({ type: "town.pet", data: { species, stage: petStage } })) told.current = wanted;
  }, [held, shown, species, petStage, send]);

  const myTurn = table?.active === meId && table.phase === "ROLL" && !held;
  const rollKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.code !== "Space" || event.repeat || !myTurn) return;
    event.preventDefault();
    send({ type: "town.roll", data: {} });
  });
  useEffect(() => {
    window.addEventListener("keydown", rollKey);
    return () => window.removeEventListener("keydown", rollKey);
  }, []);

  // ---- the table's question. An ask is told apart by the moment it starts: the same question can come round again. ----
  const ask = table?.ask ?? null;
  const [kept, setKept] = useState<{ key: number; raw: unknown } | null>(null);
  if (ask?.question && kept?.key !== ask.startsAt) setKept({ key: ask.startsAt, raw: ask.question });
  const [sent, setSent] = useState<{ key: number; error: RoomViewState["error"] } | null>(null);
  const [closed, setClosed] = useState(0);
  const answered = state.townAnswered;
  const asked = ask && kept?.key === ask.startsAt ? kept : null;
  const mineSent = asked !== null && sent?.key === asked.key;
  const question = useMemo(() => {
    if (!asked) return null;
    const plain = normalizeBackendQuestion(asked.raw, 0, {}, "server-authoritative");
    const answerKey = plain && mineSent && answered?.questionId === plain.id ? answered.correctAnswer : null;
    return plain && answerKey ? (normalizeBackendQuestion(asked.raw, 0, { [plain.id]: answerKey }, "client-first") ?? plain) : plain;
  }, [asked, mineSent, answered]);
  const outcome = question && mineSent && answered?.questionId === question.id ? { correct: answered.correct, known: Boolean(answered.correctAnswer), solution: answered.solution ?? "" } : null;
  // After a reload the server knows my answer and this page does not: nothing left to show.
  const mineIn = Boolean(ask && (ask.answered.includes(meId) || ask.marks?.[meId] !== undefined));
  // The question waits until the piece has arrived on its square.
  const [arrived, setArrived] = useState(0);
  const startsAt = ask?.startsAt ?? 0;
  useEffect(() => {
    if (!table || !startsAt || !running) return undefined;
    const timer = window.setTimeout(() => setArrived(startsAt), Math.max(0, startsAt - tableClock(table, at, Date.now(), true)));
    return () => window.clearTimeout(timer);
  }, [table, at, startsAt, running]);
  const card = table && ask && asked && question && arrived === ask.startsAt && closed !== asked.key && (table.phase === "QUESTION" ? !mineIn || mineSent : outcome !== null);

  // The same functions and words from one draw to the next: the homework player restarts its timers when they change.
  const askedKey = asked?.key ?? 0;
  const { error } = state;
  const answer = useCallback((value: AnswerPayload) => {
    if (askedKey && send({ type: "town.answer", data: { answer: value } })) setSent({ key: askedKey, error });
  }, [askedKey, error, send]);
  const close = useCallback(() => setClosed(askedKey), [askedKey]);
  const right = outcome?.correct;
  const marks = useMemo(() => (right === undefined ? [] : [right]), [right]);
  // Once the answer is marked the card goes away by itself, so the player sees the board while the others answer.
  useEffect(() => {
    if (right === undefined) return undefined;
    const timer = window.setTimeout(close, RESULT_SHOWN_MS);
    return () => window.clearTimeout(timer);
  }, [right, close]);

  const nameOf = (id: string) => (id === meId ? "Bạn" : (table?.seats.find((seat) => seat.id === id)?.name ?? "Bạn cùng bàn"));
  const notes = table ? table.events.map((event) => describeEvent(event, nameOf)).filter((note) => note !== null).slice(-NOTES) : [];
  const role = !table || !ask ? "mate" : table.active === meId ? "active" : ask.rival === meId ? "rival" : ask.purpose === "RENT" && table.plots[ask.tile]?.owner === meId ? "owner" : "mate";
  const [purpose, askTile] = [ask?.purpose ?? "BONUS", ask?.tile ?? 0];
  const activeName = table ? nameOf(table.active) : "";
  const copy = useMemo(() => askCopy(purpose, askTile, role, activeName), [purpose, askTile, role, activeName]);

  return (
    <Box sx={stageSx}>
      <Box ref={stageRef} sx={{ position: "absolute", inset: 0 }} />
      {table ? (
        <TownHud
          table={table}
          meId={meId}
          at={at}
          running={running}
          arrived={arrived === startsAt}
          held={held}
          flat={stage?.kind === "2d"}
          notes={notes}
          act={send}
          corner={
            <>
              <Clock state={state} />
              {state.leaderboard?.me && <Typography variant="caption" component="p">Hạng {state.leaderboard.me.rank} của lớp</Typography>}
            </>
          }
        />
      ) : (
        <Typography role="status" variant="h4" component="p" sx={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%, -50%)", color: "common.white", textShadow: "0 1px 6px rgba(0,0,0,.6)" }}>Đang xếp chỗ ở bàn…</Typography>
      )}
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
            locked={held || (mineSent && sent.error === state.error)}
            onSubmit={answer}
            onNext={close}
            quick
          />
          {table.phase === "QUESTION" && <Typography role="timer" aria-label="Thời gian trả lời còn lại" variant="subtitle1" component="p" sx={{ position: "absolute", left: "50%", top: 4, transform: "translateX(-50%)", px: 2, borderRadius: "999px", color: "common.white", bgcolor: "rgba(12,20,44,.85)" }}>⏱ <TableTimer table={table} at={at} running={running} deadline={ask.deadline} /> giây</Typography>}
        </>
      )}
    </Box>
  );
}
