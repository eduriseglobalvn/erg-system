import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";

import { StudentGameBanner } from "@/features/elearning/student-tier/components/student-game-banner";
import type { NotificationPortal } from "@/features/notifications/api/notification-types";
import { ImportantNotificationHost } from "@/features/notifications/components/important-notification-host";
import { NoticeStack } from "@/features/notifications/components/notice-strip";
import { getPersistedJsonValue, setPersistedJsonValue } from "@/stores/persisted-store";

type Props = {
  accountId?: string | null;
  portal: NotificationPortal;
  petSpecies?: string | null;
  /** Phone, away from Tổng quan: only "Khẩn" and what must be confirmed, so a banner does not take a quarter of every tab. */
  urgentOnly?: boolean;
  onOpen: (page: "ranking" | "assignments" | "shop") => void;
};

/** How long the space of the last visit's banners is kept while this visit's are loading. */
const HOLD_MS = 4_000;

/**
 * Keeps the height the banners had last time until they arrive, so the page under them does not jump down when they do
 * (it moved 186px on a phone).
 */
function useHeldHeight(storageKey: string, remember: boolean) {
  const [held, setHeld] = useState(() => getPersistedJsonValue<number>(storageKey, 0));
  const content = useRef<HTMLDivElement | null>(null);
  // A phone tab that shows fewer banners must not shrink what Tổng quan keeps for next time.
  const rememberRef = useRef(remember);
  useEffect(() => { rememberRef.current = remember; }, [remember]);
  useEffect(() => {
    const el = content.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    let settled = false;
    const observer = new ResizeObserver(() => {
      const height = Math.round(el.getBoundingClientRect().height);
      if (height > 0 && !settled) { settled = true; setHeld(0); }
      if (settled && rememberRef.current) setPersistedJsonValue(storageKey, height);
    });
    observer.observe(el);
    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      setHeld(0);
      if (rememberRef.current) setPersistedJsonValue(storageKey, 0);
    }, HOLD_MS);
    return () => { observer.disconnect(); window.clearTimeout(timer); };
  }, [storageKey]);
  return { content, held };
}

/** Unread messages and the rank game's events, as banners at the top of the student's pages. */
export function StudentBanners({ accountId, portal, petSpecies, urgentOnly = false, onOpen }: Props) {
  const { content, held } = useHeldHeight(`erg.student-banners.height.${accountId ?? "guest"}`, !urgentOnly);
  return (
    <Box sx={{ minHeight: urgentOnly ? 0 : held }}>
      <Box ref={content} sx={{ display: "flow-root" }}>
        <NoticeStack>
          <ImportantNotificationHost portal={portal} urgentOnly={urgentOnly} />
          {accountId && !urgentOnly ? <StudentGameBanner accountId={accountId} petSpecies={petSpecies} onViewRank={() => onOpen("ranking")} onDoAssignments={() => onOpen("assignments")} onOpenShop={() => onOpen("shop")} /> : null}
        </NoticeStack>
      </Box>
    </Box>
  );
}
