import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";

import type { GameType } from "@/features/games/game-types";
import { createGameRoom, fetchGameSources } from "@/features/games/game-api";
import { LessonStep } from "@/features/games/teacher/lesson-step";
import { PickerStep } from "@/features/games/teacher/picker-step";
import { buildCreateRoomBody, combineSources, DEFAULT_SETTINGS, latestSources, sortByTopic, validateSettings, type RoomSettings } from "@/features/games/teacher/room-settings";
import { SettingsStep } from "@/features/games/teacher/settings-step";
import { shellSelectedClassId, useTeacherClasses } from "@/features/games/teacher/use-teacher-classes";
import { useQuestionBankWorkspaceQuery } from "@/features/question-bank/api/question-bank-query";
import { ApiClientError } from "@/lib/api-client";
import { teacherPath } from "@/platform/workspaces/workspace-paths";

function createErrorMessage(error: unknown) {
  if (error instanceof ApiClientError && error.status === 403) return "Bạn không có quyền mở phòng cho lớp này.";
  if (error instanceof ApiClientError && error.status === 400) return "Cài đặt phòng chưa hợp lệ. Kiểm tra lại bài và thời lượng.";
  return "Không tạo được phòng. Kiểm tra mạng rồi thử lại.";
}

/**
 * /teacher/games/new: pick the game, then lessons of the class open in the shell switcher, then the room settings; POST /rooms and open the
 * control room. `quizId` (one id or a comma list) ticks lessons beforehand.
 */
export function CreateRoomPage({ quizId, classId: initialClassId, game: initialGame }: { quizId?: string; classId?: string; game?: GameType }) {
  const navigate = useNavigate();
  const { classes, loading: classesLoading } = useTeacherClasses();
  const [step, setStep] = useState<"pick" | "lessons" | "settings">(initialGame ? "lessons" : "pick");
  const [picked, setPicked] = useState<string[]>(() => quizId?.split(",") ?? []);
  const [game, setGame] = useState<GameType>(initialGame ?? "CLIMB");
  const [draft, setDraft] = useState<RoomSettings>({ ...DEFAULT_SETTINGS, classId: initialClassId ?? "" });
  // Default: the class open in the shell switcher, when it is one of this teacher's classes.
  const [shellClassId] = useState(shellSelectedClassId);
  const classId = draft.classId || (classes.some((c) => c.id === shellClassId) ? shellClassId : classes[0]?.id) || "";
  const sources = useQuery({ queryKey: ["games", "sources", classId, game], queryFn: () => fetchGameSources({ classId, gameType: game }), enabled: Boolean(classId), staleTime: 60_000, placeholderData: keepPreviousData });
  // The games API sends no topic: take "Chủ đề N: ..." from the bank, as the assign-homework list does.
  const bank = useQuestionBankWorkspaceQuery();
  const topics = new Map((bank.data?.quizzes ?? []).flatMap((quiz) => (!quiz.offCurriculum && quiz.topicLabels[0] ? [[quiz.id, quiz.topicLabels[0]] as const] : [])));
  const lessons = sortByTopic(latestSources(sources.data ?? []), topics);
  // An id from the URL that is not one of this class's lessons does not count.
  const selected = lessons.filter((lesson) => picked.includes(lesson.quizId));
  const source = combineSources(selected);
  // A class with no wrong questions cannot play CLASS_WRONG: fall back to the whole quiz.
  const questionSet = source?.classWrongCount ? draft.questionSet : "ALL";
  const settings = { ...draft, classId, questionSet };
  const problem = validateSettings(settings, source);
  const create = useMutation({
    mutationKey: ["games", "create"],
    mutationFn: createGameRoom,
    meta: { silent: true }, // the form shows its own error line
    onSuccess: (room) => { void navigate({ href: teacherPath(`/games/${encodeURIComponent(room.id)}`) }); },
  });
  const back = () => { void navigate({ href: teacherPath("/games") }); };
  const toggle = (id: string) => setPicked((ids) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]));

  if (step === "pick") return <PickerStep game={game} onGame={setGame} onBack={back} onNext={() => setStep("lessons")} />;
  if (step === "lessons") {
    return (
      <LessonStep
        game={game}
        className={classes.find((c) => c.id === classId)?.label ?? ""}
        lessons={lessons}
        topics={topics}
        selected={selected}
        loading={classesLoading || bank.isLoading || (Boolean(classId) && (sources.isPending || sources.isPlaceholderData))}
        failed={sources.isError}
        onToggle={toggle}
        // Opened from a game card: the Trò chơi page is where the games and the class switcher are.
        onBack={initialGame ? back : () => setStep("pick")}
        onNext={() => setStep("settings")}
      />
    );
  }
  return (
    <SettingsStep
      game={game}
      settings={settings}
      classes={classes}
      source={source}
      problem={problem}
      failure={create.isError ? createErrorMessage(create.error) : null}
      busy={create.isPending}
      onChange={setDraft}
      onBack={() => setStep("lessons")}
      onSubmit={() => { if (!problem) create.mutate(buildCreateRoomBody(settings, selected, game)); }}
    />
  );
}
