import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { GraphQlPortal } from "@/lib/graphql-client";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import { chatKeys, loadPeerLocks, setPeerLock, type ChatPeerLock } from "../api/chat-api";

/** Who may also lock whole schools and students for good, and edit the banned words; the server asks the same. */
export const LOCK_ADMIN = "elearning.manage";

export const LOCK_HINT = "Khi khoá, học sinh không nhắn được trong phòng lớp và nhóm, nhưng vẫn nhắn riêng được cho giáo viên và IT. Tin riêng giữa học sinh luôn tắt.";

export const lockCardSx = { bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: `${t.radius.card}px`, "& > * + *": { borderTop: 1, borderColor: "divider" } };

/** `schoolId`: every class of that school instead of the overview. */
export function usePeerLocks(admin: boolean, { enabled = true, portal = admin ? "lcms" : "lms", schoolId }: { enabled?: boolean; portal?: GraphQlPortal; schoolId?: string } = {}) {
  const queryClient = useQueryClient();
  const locks = useQuery({ enabled, queryFn: ({ signal }) => loadPeerLocks(portal, admin, signal, schoolId), queryKey: chatKeys.peerLocks(admin, schoolId) });
  const change = useMutation({
    // One after another: a teacher has a handful of classes.
    mutationFn: async ({ rows, locked }: { rows: ChatPeerLock[]; locked: boolean }) => {
      for (const row of rows) await setPeerLock(portal, row.scope, row.scopeId, locked);
    },
    // Also after a failure: some of the rows may have changed.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["chat", "peerLocks"] }),
  });
  return { locks, change };
}

export type PeerLockChange = ReturnType<typeof usePeerLocks>["change"];
