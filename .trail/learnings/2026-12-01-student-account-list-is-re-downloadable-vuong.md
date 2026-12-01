---
title: Student account list is re-downloadable; the import dialog showed passwords that did not work
author: Vuong
date: 2026-12-01
branch: feat/student-accounts-export
cost: { minutes: 40 }
id: l-dfc5a91e
scope: repo
status: active
src: agent
touches:
  - src/features/lcms/school-management/hooks/use-student-import-with-accounts.tsx
  - src/features/lcms/school-management/utils/student-account-credentials.ts
  - src/features/lcms/school-management/api/school-api/directory-api.ts
---

## Decided
The school students page has a button 'Tải danh sách tài khoản' that downloads every login of the school again, at any time. Passwords are hashed and cannot be read back, so the file carries the one shared default password the backend returns in schoolStudents.studentDefaultPassword (only to callers who may manage students). It is wrong for a student who changed their password until a teacher uses 'Cấp lại mật khẩu'.

## Watch out
buildStudentLogins still returns password = username, but only as a placeholder: since 21/11/2026 the backend stores the default password when the password equals the username. The credentials dialog after an import showed that placeholder, so the passwords it handed out did not work. The hook now reads the default password from the backend (getStudentDefaultPassword) after the import. Never show the placeholder as a password.
The account export uses its own query (LcmsSchoolStudentAccounts) so the normal student list never asks for the default password.
The old admin-operations sheet import (student-sheet-parser.ts) still prefills its password field with the username; it was left alone.
