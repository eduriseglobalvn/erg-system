import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { acknowledgeRankMove, loadGradeRankBoard, loadMasterRankBoard, loadMyFrames, loadMyRank, selectFrame, studentRankKeys, studentTierKeys } from "@/features/elearning/student-tier/api/student-tier-api";

export const GRADE_BOARD_LIMIT = 50;
export const MASTER_BOARD_LIMIT = 50;

export const useMyRank = (accountId: string) => useQuery({ queryKey: studentRankKeys.mine(accountId), queryFn: ({ signal }) => loadMyRank(signal) });

export const useGradeRankBoard = (accountId: string) =>
  useQuery({ queryKey: studentRankKeys.board(accountId), queryFn: ({ signal }) => loadGradeRankBoard(GRADE_BOARD_LIMIT, signal) });

export const useMasterRankBoard = (accountId: string) =>
  useQuery({ queryKey: studentRankKeys.master(accountId), queryFn: ({ signal }) => loadMasterRankBoard(MASTER_BOARD_LIMIT, signal) });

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
