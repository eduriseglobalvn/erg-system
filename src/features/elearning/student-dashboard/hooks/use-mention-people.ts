import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";

import { chatKeys, loadContacts } from "@/features/elearning/chat/api/chat-api";
import type { MentionPerson } from "@/features/elearning/student-dashboard/utils/discussion-mention";
import type { GraphQlPortal } from "@/lib/graphql-client";

const ROLE_NOTE: Record<string, string> = { STUDENT: "Học sinh", TEACHER: "Giáo viên" };

/**
 * People the signed-in user may tag in Thảo luận: the chat contact list (classmates and teachers for a student,
 * students of their classes for a teacher). `classId` keeps only the students of one class.
 */
export function useMentionPeople(portal: GraphQlPortal, enabled: boolean, classId?: string): MentionPerson[] {
  const contacts = useQuery({ enabled, queryFn: ({ signal }) => loadContacts(portal, signal), queryKey: chatKeys.contacts, staleTime: 5 * 60_000 }).data;
  return useMemo(() => (contacts ?? [])
    .filter((contact) => !classId || contact.role !== "STUDENT" || contact.academicClassId === classId)
    .filter((contact) => Boolean(contact.displayName))
    // Teachers first: the short suggestion list must not bury them under a whole class.
    .sort((a, b) => Number(b.role === "TEACHER") - Number(a.role === "TEACHER"))
    .map((contact) => ({ id: contact.userId, name: contact.displayName ?? "", note: [ROLE_NOTE[contact.role] ?? "", contact.classLabel ?? ""].filter(Boolean).join(" · ") })), [classId, contacts]);
}
