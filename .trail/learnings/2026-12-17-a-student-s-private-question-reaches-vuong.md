---
title: "A student's private question reaches only the person who assigned the work, and teachers read it under Thảo luận"
author: Vuong
date: 2026-12-17
branch: feat/teacher-question-threads
cost: { minutes: 1, tokens: 1764 }
id: l-fb6207e8
scope: repo
status: active
src: agent
touches:
  - src/features/elearning/discussion-moderation/components/teacher-question-threads.tsx
---

## Decided
Teachers read and answer private questions in a tab of Thảo luận, not in their notification inbox. The tab and the opened question live in the URL, so clicking the same notice twice still opens it.
Teacher notices must go to the teacher inbox and carry a link; the student inbox is a different one that teachers never read. That is why questions went unseen although the server could already answer them.

## Tried and ruled out
Reusing the student's chat bubbles: they only know "mine" and "the teacher", so a super admin reading the thread would see a teacher's answer drawn as the student's, and the wording addresses the student.

## Watch out
If an admin assigned the work, the class teacher sees neither the question nor the notice.
"Answered" is sticky on the server: a follow-up does not turn it back to waiting. Only the notice and the sort order show it.
The server tests for this need Docker and are skipped without it, while the run still reports success.

In the code: `src/features/elearning/discussion-moderation/components/teacher-question-threads.tsx`, `TeacherDiscussionModerationRoute`, `/teacher/discussion?view=questions&thread=<id>`; in erg-spring-boot `StudentQuestionThreadService.notifyOther` (portal "lms" for teachers, "elearning" for students) and `StudentDiscussionPinFollowQuestionThreadIntegrationTest`.
