/*
 * What the home page offers in the New Year days: once per account, the fireworks someone came too late for;
 * otherwise the greeting owed for the sign-in that just happened. Both are lazy chunks.
 */
import { createElement, lazy, Suspense, useEffect, useState, type ComponentProps, type ComponentType } from "react";

import type AskCard from "@/components/seasonal/new-year/eve/ask-card";
import { usePart } from "@/components/seasonal/new-year/pack";
import { EVE_LIVE } from "@/components/seasonal/new-year/shared/blocked";
import type { GreetingRole } from "@/components/seasonal/new-year/types";
import { useNewYearDate } from "@/components/seasonal/use-new-year-date";
import { useNoelTime } from "@/components/seasonal/use-noel-time";
import { givenName } from "@/domain/formatters/format-initials";
import { newYearTarget } from "@/domain/seasonal/new-year-date";
import { eveAt, eveSeen, markEveSeen, previewEve, type Eve } from "@/domain/seasonal/new-year-eve";
import { greetingOwed, greetingShown, softImport } from "@/domain/seasonal/new-year-season";
import { activePreview } from "@/domain/seasonal/season-preview";
import { serverNow } from "@/lib/server-clock";

import { EveBoundary } from "./eve-boundary";
import type EveShow from "./eve-show";

type Props = { accountId: string | undefined; role: GreetingRole; name?: string };

/** Ten seconds of countdown, and half a second for the sky to darken. */
const LEAD_MS = 10_500;

type Replay = { accountId: string; eve: Eve; zero: number; now: () => number; end: () => void };

/** A replay chosen from the question outlives the gate: the home page remounts it when its layout swaps. */
let replay: Replay | null = null;
/** Set while no gate holds the replay: a layout swap remounts at once, leaving the home page does not. */
let leaving: ReturnType<typeof setTimeout> | undefined;

/** Its clock stands still while the page is hidden, so a look at another app misses nothing. */
function startReplay(accountId: string, eve: Eve) {
  let paused = 0;
  let hiddenAt = document.hidden ? Date.now() : 0;
  const now = () => (hiddenAt || Date.now()) - paused;
  const look = () => {
    if (document.hidden) hiddenAt ||= Date.now();
    else if (hiddenAt) {
      paused += Date.now() - hiddenAt;
      hiddenAt = 0;
    }
  };
  document.addEventListener("visibilitychange", look);
  const end = () => {
    document.removeEventListener("visibilitychange", look);
    replay = null;
  };
  replay = { accountId, eve, zero: now() + LEAD_MS, now, end };
  return replay;
}

/** The replay this account was watching; another account's is over. */
function replayOf(accountId: string) {
  if (replay && replay.accountId !== accountId) replay.end();
  return replay;
}

/** A preview stores nothing, so this is what keeps it to one question per page load. */
let previewAnswered = false;

/** The show or the question broke: no more asking until a reload, which may well succeed. Nothing is stored. */
let broken = false;

/** Stands in for a chunk that did not arrive: on to the greeting card. */
function Failed({ onFail }: { onFail: () => void }) {
  // eslint-disable-next-line react-hooks/exhaustive-deps -- once
  useEffect(() => onFail(), []);
  return null;
}

const loadShow = () => softImport(() => import("./eve-show"));
const Ask = lazy<ComponentType<ComponentProps<typeof AskCard> & { onFail: () => void }>>(() =>
  softImport(() => import("@/components/seasonal/new-year/eve/ask-card")).catch(() => ({ default: Failed })),
);
const Show = lazy<ComponentType<ComponentProps<typeof EveShow> & { onFail: () => void }>>(() => loadShow().catch(() => ({ default: Failed })));

function Popup({ role, name }: Omit<Props, "accountId">) {
  const Greeting = usePart("greeting");
  const time = useNoelTime();
  const year = newYearTarget(useNewYearDate());
  return Greeting ? createElement(Greeting, { name: role === "student" ? givenName(name) : "", onShown: greetingShown, role, time, year }) : null;
}

/** The fireworks to ask about: midnight has passed, the days are not over, this account has not watched. */
function missedEve(accountId: string) {
  if (broken) return null;
  if (activePreview?.event === "tet" && activePreview.phase === "day") return previewAnswered ? null : previewEve();
  const eve = eveAt(serverNow());
  return eve?.state === "after" && !eveSeen(eve.id, accountId) ? eve : null;
}

function Gate({ accountId, ...props }: Props) {
  // Read once: the popups must stay mounted.
  const [show, setShow] = useState(() => (accountId ? replayOf(accountId) : null));
  const [eve] = useState(() => (accountId ? (show?.eve ?? missedEve(accountId)) : null));
  const [step, setStep] = useState<"ask" | "show" | "card" | null>(() => (show ? "show" : eve ? "ask" : accountId && greetingOwed() ? "card" : null));

  useEffect(() => {
    if (replay?.accountId === accountId) clearTimeout(leaving);
    return () => {
      const held = replay;
      if (!held || held.accountId !== accountId) return;
      leaving = setTimeout(() => {
        held.end();
        greetingShown();
      }, 1000);
    };
  }, [accountId]);

  useEffect(() => {
    const drop = () => setStep(null);
    window.addEventListener(EVE_LIVE, drop);
    return () => window.removeEventListener(EVE_LIVE, drop);
  }, []);
  useEffect(() => {
    if (step === "ask") loadShow().catch(() => undefined);
  }, [step]);

  if (step === "card") return <Popup {...props} />;
  if (!step || !eve) return null;
  // Only what the person really got counts: a "no", or a show on the screen. A chunk that failed asks again.
  const spend = () => {
    previewAnswered = Boolean(activePreview);
    markEveSeen(eve.id, accountId!);
  };
  const leave = (next: "card" | null) => {
    show?.end();
    setStep(next);
  };
  const toCard = () => {
    broken = true;
    leave("card");
  };
  return (
    <EveBoundary onError={toCard}>
      <Suspense fallback={null}>
        {step === "ask" ? (
          <Ask
            onFail={toCard}
            onNo={() => (spend(), setStep("card"))}
            onYes={() => (setShow(startReplay(accountId!, eve)), setStep("show"))}
            stillWanted={() => !eveSeen(eve.id, accountId!)}
          />
        ) : (
          <Show eve={eve} now={show!.now} onDone={() => (greetingShown(), leave(null))} onFail={toCard} onShown={spend} zero={show!.zero} />
        )}
      </Suspense>
    </EveBoundary>
  );
}

export function NewYearGreetingGate(props: Props) {
  return <Gate key={props.accountId} {...props} />;
}
