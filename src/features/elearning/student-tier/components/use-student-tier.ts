import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { type RankBoardScope, acknowledgeRankMove, loadGradeRankBoard, loadMasterRankBoard, loadMyFrames, loadMyRank, loadMyRankHistory, loadSelfPracticeCatalog, selectFrame, studentRankKeys, studentTierKeys } from "@/features/elearning/student-tier/api/student-tier-api";

export const GRADE_BOARD_LIMIT = 50;
export const MASTER_BOARD_LIMIT = 50;

export const useMyRank = (accountId: string) => useQuery({ queryKey: studentRankKeys.mine(accountId), queryFn: ({ signal }) => loadMyRank(signal) });

export const useMyRankHistory = (accountId: string) => useQuery({ queryKey: studentRankKeys.history(accountId), queryFn: ({ signal }) => loadMyRankHistory(signal) });

export const useGradeRankBoard = (accountId: string, scope: RankBoardScope = "SCHOOL") =>
  useQuery({ queryKey: [...studentRankKeys.board(accountId), scope], queryFn: ({ signal }) => loadGradeRankBoard(GRADE_BOARD_LIMIT, scope, signal) });

export const useMasterRankBoard = (accountId: string, limit = MASTER_BOARD_LIMIT) =>
  useQuery({ queryKey: [...studentRankKeys.master(accountId), limit], queryFn: ({ signal }) => loadMasterRankBoard(limit, signal) });

export const useSelfPracticeCatalog = (accountId: string) =>
  useQuery({ queryKey: studentRankKeys.selfPractice(accountId), queryFn: ({ signal }) => loadSelfPracticeCatalog(signal) });

export const useMyFrames = (accountId: string) => useQuery({ queryKey: studentTierKeys.frames(accountId), queryFn: ({ signal }) => loadMyFrames(signal) });

/** Select a frame (`null` = none) and refresh the frame list and the boards that draw it. */
export function useSelectFrame(accountId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (tierKey: string | null) => selectFrame(tierKey),
    onSuccess: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: studentTierKeys.frames(accountId) }),
      queryClient.invalidateQueries({ queryKey: studentRankKeys.board(accountId) }),
      queryClient.invalidateQueries({ queryKey: studentRankKeys.master(accountId) }),
      queryClient.invalidateQueries({ queryKey: ["class-leaderboard", "student", accountId] }),
    ]),
  });
}

export function useAcknowledgeRankMove(accountId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => acknowledgeRankMove(id),
    meta: { silent: true },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: studentRankKeys.mine(accountId) }),
  });
}
