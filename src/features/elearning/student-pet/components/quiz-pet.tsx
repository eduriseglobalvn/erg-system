import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Box from "@mui/material/Box";

import { useRemainingSeconds } from "@/components/quiz/player-countdown";
import { loadMyPet, studentPetKeys } from "@/features/elearning/student-pet/api/student-pet-api";
import { loadMyWallet, studentWalletKeys } from "@/features/elearning/student-pet/api/student-wallet-api";
import { PetFigure } from "@/features/elearning/student-pet/components/pet-art";
import { eventMotion, HUNGRY_BELOW, isHiddenToday, petMood } from "@/features/elearning/student-pet/pet-model";
import { LINE_MS, newTrack, nextReaction, type QuizLine, REACTION_EVENT } from "@/features/elearning/student-pet/quiz-pet-reactions";
import { usePetPosition } from "@/features/elearning/student-pet/use-pet-position";
import { getAuthScope } from "@/platform/auth/api/auth-storage";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";

type Props = {
  training: boolean;
  questionId: string;
  result?: { questionId: string; correct: boolean } | null;
  countdown: Parameters<typeof useRemainingSeconds>[0];
};

const SIZE = 72;
const HEIGHT = SIZE + 26;

/** Board 04: the hatched PET keeps the student company in a quiz. Double-click hides it until the quiz ends. */
export function QuizPet({ training, questionId, result, countdown }: Props) {
  const { portal, accountId = "" } = getAuthScope();
  const student = portal === "elearning" && Boolean(accountId) && !isHiddenToday(accountId);
  const [hidden, setHidden] = useState(false);
  const [line, setLine] = useState<QuizLine | null>(null);
  const remaining = useRemainingSeconds(countdown);
  const { position, handlers, consumeDrag } = usePetPosition(`erg.student-pet.quiz-position.${accountId}`, SIZE, HEIGHT);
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

  if (!shown || !data) return null;
  const event = line ? REACTION_EVENT[line.kind] : null;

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
        width: SIZE,
        touchAction: "none",
        cursor: "grab",
        userSelect: "none",
        ...(position ? { left: position.x, top: position.y } : { right: { xs: 12, md: 24 }, bottom: { xs: 96, md: 96 } }),
      }}
    >
      {line ? (
        <Box
          role="status"
          sx={{
            ...tokens.type.small,
            position: "absolute",
            bottom: "100%",
            right: 0,
            mb: 1,
            width: 200,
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
          {line.text}
        </Box>
      ) : null}
      <Box
        sx={{
          "@keyframes quizPetBob": { "0%, 100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-3px)" } },
          animation: "quizPetBob 2.4s ease-in-out infinite",
          "@media (prefers-reduced-motion: reduce)": { animation: "none" },
        }}
      >
        <PetFigure hatched species={data.species} stage={data.stage} size={SIZE} mood={petMood(data)} motion={event ? eventMotion(data.species, event) : undefined} worn={wallet.data?.worn} />
      </Box>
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
        }}
      >
        {hungry ? "Đói · no" : "No"} {data.fullness}%
      </Box>
    </Box>
  );
}
