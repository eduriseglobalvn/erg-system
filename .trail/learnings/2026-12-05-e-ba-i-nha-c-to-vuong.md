---
title: "Đề bài nhắc tới hình mà chưa có ảnh chỉ là cảnh báo, không chặn xuất bản"
author: Vuong
date: 2026-12-05
branch: fix/referenced-image-warning
id: l-716e4af0
scope: repo
status: active
src: agent
touches:
  - src/features/lcms/quiz/quiz-editor/components/question-authoring/question-readiness.test.ts
  - src/features/lcms/quiz/quiz-editor/components/question-authoring/question-readiness.ts
---

## Decided
The "Đề bài nhắc tới hình nhưng chưa có ảnh" check only guesses from the wording, so it is a warning. The question still counts as ready, and the topic can still be published.

## Tried and ruled out
Blocking it. Original IC3 exam stems often say "như hình minh họa" when the source file has no picture, and the answer does not depend on it. On 05/12/2026 one such stem blocked a whole 33-question topic on prod. The only workaround was attaching a made-up picture (BUG-C-018).

## Watch out
Any new readiness check that is a guess, not a hard error, should set `warning: true`. Then `ready` and `readinessLabel` skip it, but the question card still shows it to the author.

In the code: question-readiness.ts. `ReadinessIssue.warning`; `ready = issues.every(i => i.warning)`; `readinessLabel` filters out warnings.
