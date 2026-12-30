import { useEffect, useState, type ReactNode } from "react";
import { useQuery, type UseQueryResult } from "@tanstack/react-query";

import { loadMyRank, studentRankKeys } from "@/features/elearning/student-tier/api/student-tier-api";
import { StudentGameBanner } from "@/features/elearning/student-tier/components/student-game-banner";
import { importantFeedQueryOptions } from "@/features/notifications/api/important-feed-query";
import type { NotificationPortal } from "@/features/notifications/api/notification-types";
import { ImportantNotificationHost } from "@/features/notifications/components/important-notification-host";
import { NoticeStack } from "@/features/notifications/components/notice-strip";
import { ContentPendingSkeleton } from "@/routes/route-feedback";

type Props = {
  accountId?: string | null;
  /** null: a guest, who has no banners. */
  portal: NotificationPortal | null;
  petSpecies?: string | null;
  /** Phone, away from Tổng quan: only "Khẩn" and what must be confirmed, so a banner does not take a quarter of every tab. */
  urgentOnly?: boolean;
  onOpen: (page: "ranking" | "assignments" | "shop") => void;
  /** The page under the banners. */
  children: ReactNode;
};

/** The longest the page waits for its banners; a slower answer pushes it down, as before. */
const WAIT_MS = 2_000;

/** Offline the answer never comes, so a paused request is not waited for. */
const waiting = (query: Pick<UseQueryResult, "isPending" | "fetchStatus">) => query.isPending && query.fetchStatus === "fetching";

/** Unread messages and the rank game's events, as banners at the top of the student's pages. */
export function StudentBanners({ portal, children, ...props }: Props) {
  return portal ? <BannersThenPage portal={portal} {...props}>{children}</BannersThenPage> : children;
}

/** The page appears together with its banners: shown first, it jumped down when they arrived (CLS 0.2 to 0.6). */
function BannersThenPage({ accountId, portal, petSpecies, urgentOnly = false, onOpen, children }: Props & { portal: NotificationPortal }) {
  const feed = useQuery(importantFeedQueryOptions(portal));
  const rank = useQuery({ enabled: Boolean(accountId), queryKey: studentRankKeys.mine(accountId ?? ""), queryFn: ({ signal }) => loadMyRank(signal), retry: false });
  const [shown, setShown] = useState(false);
  // Kept once shown: a failed request counts as pending again when the banners ask for it a second time.
  if (!shown && !waiting(feed) && (urgentOnly || !waiting(rank))) setShown(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setShown(true), WAIT_MS);
    return () => window.clearTimeout(timer);
  }, []);
  if (!shown) return <ContentPendingSkeleton />;
  return (
    <>
      <NoticeStack>
        <ImportantNotificationHost portal={portal} urgentOnly={urgentOnly} />
        {accountId && !urgentOnly ? <StudentGameBanner accountId={accountId} petSpecies={petSpecies} onViewRank={() => onOpen("ranking")} onDoAssignments={() => onOpen("assignments")} onOpenShop={() => onOpen("shop")} /> : null}
      </NoticeStack>
      {children}
    </>
  );
}
