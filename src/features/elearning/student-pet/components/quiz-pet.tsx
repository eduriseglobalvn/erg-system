import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Box from "@mui/material/Box";

import { useRemainingSeconds } from "@/components/quiz/player-countdown";
import { loadMyPet, studentPetKeys } from "@/features/elearning/student-pet/api/student-pet-api";
import { loadMyWallet, studentWalletKeys } from "@/features/elearning/student-pet/api/student-wallet-api";
import { PetFigure } from "@/features/elearning/student-pet/components/pet-art";
import { eventMotion, HUNGRY_BELOW, isHiddenToday, MOTION_CLIP, petMood } from "@/features/elearning/student-pet/pet-model";
import type { PetAct } from "@/features/elearning/student-pet/pet-talk";
import { LINE_MS, newTrack, nextReaction, type QuizLine, REACTION_CLIP, REACTION_EVENT, WATCH_GAP_MS, watchAct } from "@/features/elearning/student-pet/quiz-pet-reactions";
import { usePetPosition, usePetSize } from "@/features/elearning/student-pet/use-pet-position";
import { getAuthScope } from "@/platform/auth/api/auth-storage";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";

type Props = {
  training: boolean;
  questionId: string;
  result?: { questionId: string; correct: boolean } | null;
  countdown: Parameters<typeof useRemainingSeconds>[0];
};

const CHIP = 26;

/** Board 04: the hatched PET sits by the quiz and watches the student work: it reacts to answers (practice only), gives hints, and plays or says a word in between. Double-click hides it until the quiz ends. */
export function QuizPet({ training, questionId, result, countdown }: Props) {
  const { portal, accountId = "" } = getAuthScope();
  const student = portal === "elearning" && Boolean(accountId) && !isHiddenToday(accountId);
  const [hidden, setHidden] = useState(false);
  const [line, setLine] = useState<QuizLine | null>(null);
  const remaining = useRemainingSeconds(countdown);
  // Smaller than on the dashboard so it stays off the question.
  const size = usePetSize(0.2, 120, 200);
  const [watch, setWatch] = useState<PetAct | null>(null);
  const { position, handlers, consumeDrag } = usePetPosition(`erg.student-pet.quiz-position.${accountId}`, size, size + CHIP);
  const pet = useQuery({ queryKey: studentPetKeys.mine(accountId), queryFn: ({ signal }) => loadMyPet(signal), enabled: student });
  const data = pet.data;
  // Only for the outfit; cached from the dashboard's PET, so usually no request here.
  const wallet = useQuery({ queryKey: studentWalletKeys.mine(accountId), queryFn: ({ signal }) => loadMyWallet(signal), enabled: student, staleTime: Infinity });
  const shown = student && !hidden && Boolean(data?.hatched && data.species);
  const hungry = Boolean(data && data.fullness < HUNGRY_BELOW);

  const track = useRef(newTrack());
  const input = useRef({ questionId, result: training ? result ?? null : null, remaining, hungry });
  useEffect(() => {
    // Kiểm tra never passes the answer, so only the hint lines (6, 7, 8) can show there.
    input.current = { questionId, result: training ? result ?? null : null, remaining, hungry };
  });

  useEffect(() => {
    if (!shown) return;
    let clear = 0;
    const tick = () => {
      const i = input.current;
      const next = nextReaction(track.current, { questionId: i.questionId, result: i.result, remainingSeconds: i.remaining, hungry: i.hungry, now: Date.now() });
      if (!next) return;
      setLine(next);
      window.clearTimeout(clear);
      clear = window.setTimeout(() => setLine(null), LINE_MS);
    };
    const timer = window.setInterval(tick, 500);
    return () => { window.clearInterval(timer); window.clearTimeout(clear); };
  }, [shown]);

  // While it has nothing to react to, it watches: a gesture or a word every now and then.
  const idle = shown && !line && !watch;
  useEffect(() => {
    if (!idle) return;
    const timer = window.setTimeout(() => { if (!document.hidden) setWatch(watchAct()); }, WATCH_GAP_MS[0] + Math.random() * (WATCH_GAP_MS[1] - WATCH_GAP_MS[0]));
    return () => window.clearTimeout(timer);
  }, [idle]);
  useEffect(() => {
    if (!watch) return;
    const timer = window.setTimeout(() => setWatch(null), LINE_MS);
    return () => window.clearTimeout(timer);
  }, [watch]);

  if (!shown || !data) return null;
  const event = line ? REACTION_EVENT[line.kind] : null;
  const clip = line ? REACTION_CLIP[line.kind] ?? (event ? MOTION_CLIP[eventMotion(data.species, event)] : undefined) : watch?.clip;
  const text = line?.text ?? watch?.text;

  return (
    <Box
      {...handlers}
      onDoubleClick={() => { if (!consumeDrag()) setHidden(true); }}
      title="Nháy đúp để ẩn PET tới hết bài"
      sx={{
        position: "fixed",
        zIndex: (theme) => theme.zIndex.speedDial,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 0.5,
        width: size,
        touchAction: "none",
        cursor: "grab",
        userSelect: "none",
        ...(position ? { left: position.x, top: position.y } : { right: { xs: 12, md: 24 }, bottom: { xs: 96, md: 96 } }),
      }}
    >
      {text ? (
        <Box
          role="status"
          sx={{
            ...tokens.type.small,
            position: "absolute",
            bottom: "100%",
            right: 0,
            mb: 1,
            width: "max-content",
            maxWidth: 220,
            px: 1.5,
            py: 1,
            borderRadius: `${tokens.radius.card}px`,
            bgcolor: "background.paper",
            border: "1px solid",
            borderColor: "divider",
            boxShadow: tokens.shadow.float,
            color: "text.primary",
          }}
        >
          {text}
        </Box>
      ) : null}
      <Box
        sx={{
          "@keyframes quizPetBob": { "0%, 100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-3px)" } },
          animation: "quizPetBob 2.4s ease-in-out infinite",
          "@media (prefers-reduced-motion: reduce)": { animation: "none" },
        }}
      >
        <PetFigure hatched species={data.species} stage={data.stage} size={size} mood={petMood(data)} clip={clip} worn={wallet.data?.worn} />
      </Box>
      {hungry ? <Box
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
        Đói · no {data.fullness}%
      </Box> : null}
    </Box>
  );
}
