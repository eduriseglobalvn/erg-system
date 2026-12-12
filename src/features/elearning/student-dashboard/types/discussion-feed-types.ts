import type { StudentDiscussionImageAttachment } from "@/features/elearning/student-dashboard/types/student-dashboard-types";
import type { SocialReactionKey, SocialReactionSummary } from "@/types/social-reactions";

export type StudentDiscussionReactionKey = SocialReactionKey;

export type StudentDiscussionReactionSummary = SocialReactionSummary;

export type StudentDiscussionAuthor = {
  id: string;
  initials: string;
  name: string;
};

export type StudentDiscussionComment = {
  id: string;
  authorName: string;
  /** Written by a teacher or admin; shows the "Giáo viên" badge. */
  authorIsTeacher?: boolean;
  authorInitials: string;
  content: string;
  createdAtLabel: string;
  createdAtMs: number;
  attachments: StudentDiscussionImageAttachment[];
  /** A teacher deleted it: content is empty and the placeholder shows instead. */
  deleted?: boolean;
  moderationWarning?: boolean;
  reactions: StudentDiscussionReactionSummary;
  replies: StudentDiscussionComment[];
  /** Server total of visible replies (the list holds only the first page); absent in fixtures. */
  replyCount?: number;
  /** More replies exist than `replies` holds. */
  hasMoreReplies?: boolean;
  viewerReaction: StudentDiscussionReactionKey | null;
};

export type StudentDiscussionFeedPost = {
  id: string;
  /** Server id of the author; the hook turns it into `mine`. */
  authorId?: string;
  mine?: boolean;
  title?: string;
  subject?: string;
  /** Pinned by the teacher. */
  pinned?: boolean;
  /** Id of the reply the teacher chose as the answer. */
  acceptedReplyId?: string;
  /** The viewer follows this thread. */
  following?: boolean;
  authorName: string;
  /** Written by a teacher or admin; shows the "Giáo viên" badge. */
  authorIsTeacher?: boolean;
  authorInitials: string;
  className: string;
  content: string;
  createdAtLabel: string;
  createdAtMs: number;
  attachments: StudentDiscussionImageAttachment[];
  relatedAssignmentTitle?: string;
  moderationWarning?: boolean;
  reactions: StudentDiscussionReactionSummary;
  comments: StudentDiscussionComment[];
  /** Server total of visible comments and replies (the list holds only the first page); absent in fixtures. */
  commentCount?: number;
  /** More top-level comments exist than `comments` holds. */
  hasMoreComments?: boolean;
  viewerReaction: StudentDiscussionReactionKey | null;
};
