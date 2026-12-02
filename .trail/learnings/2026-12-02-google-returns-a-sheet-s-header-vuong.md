---
title: "Google returns a sheet's header row with cells missing, so the student import must not depend on the STT or LỚP header"
author: Vuong
date: 2026-12-02
branch: fix/roster-header-gviz
id: l-9f1e3751
scope: repo
status: active
src: agent
touches:
  - src/features/lcms/school-management/utils/vietnamese-school-sheet-parser.ts
  - src/features/lcms/imports/google-sheets-csv-adapter.ts
---

## Decided
The row that holds "Họ và tên" (or "Họ" + "Tên") is the roster header, with or without STT / LỚP beside it. The class falls back to the tab name.

## Tried and ruled out
- Blaming the file type or sharing: the file was an uploaded .xlsx shared by link, and Google served it fine (HTTP 200, CORS ok).
- `headers=0` on the gviz request: it stops the title rows being merged, but then a plain sheet loses its header cells in number/date columns too.
- `export?format=csv`: gives the raw cells, but needs the gid of every tab (we only scrape tab names) and redirects to googleusercontent.com.

## Watch out
gviz gives each column one type and blanks cells of another type. "STT" disappears above a number column, and "LỚP" disappears when class names look like dates (6/1, 6/2). A sheet with classes named 9A1 keeps "LỚP", which is why this only showed up at THCS Nguyễn Thái Bình (Dec 2026). The first student's STT can come back empty for the same reason.

In the code: `findRosterHeaderMapping` in src/features/lcms/school-management/utils/vietnamese-school-sheet-parser.ts; request in src/features/lcms/imports/google-sheets-csv-adapter.ts (`gviz/tq?tqx=out:csv`).
