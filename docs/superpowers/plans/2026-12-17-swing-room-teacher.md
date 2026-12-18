# Vượt vách — phòng chơi + màn giáo viên — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Vượt vách chơi được trong phòng do giáo viên mở (mã phòng, phòng chờ, đếm ngược, chơi, kết quả), câu hỏi dùng màn câu hỏi LMS to giữa màn hình với nền mờ, giáo viên theo dõi trên màn riêng dùng chung khung với Leo núi.

**Architecture:** Tách phần màn GV không phụ thuộc game của Leo núi sang `src/features/games/teacher/host/`, và `QuestionCard` sang `src/features/games/ui/`. Mỗi game cắm phần riêng (tên, logo, nền, cài đặt phòng chờ, hình sân). Vượt vách thêm `swing/student/` (phòng học sinh) và `swing/teacher/` (màn GV) dùng lại `useGameSocket`, `useRounds`. Server chỉ thêm `SWING.json`.

**Tech Stack:** React 19, MUI 9, Phaser 4, TanStack Router/Query, Vitest; backend Spring (chỉ file JSON + test).

**Spec:** `docs/superpowers/specs/2026-12-17-swing-room-teacher-design.md`

## Global Constraints

- MUI import theo path (`@mui/material/Button`), ưu tiên `erg-mui`; mọi `<Button>` có `variant`; mỗi màn đúng 1 nút `contained`.
- Màu/cỡ chữ/độ đậm từ token, không hex mới (`bun run verify` chặn tăng baseline).
- Mỗi file ≤ 200 dòng; không code chết (xoá `swing/ui/swing-question.tsx` sau khi thay).
- Safari 15 / iPhone 7: blur phải có cả `WebkitBackdropFilter`; nếu giật thì chỉ giữ lớp tối.
- Không literal đường dẫn API; route mới phải có dòng `ROUTE_PERMISSION_MATRIX`.
- Test Leo núi (`src/features/games/climb`) phải xanh sau mỗi task.
- Không commit `src/platform/workspaces/workspace-route.ts` (thay đổi tạm cho tunnel).
- Backend: worktree riêng của `F:\ERG\erg-spring` trên nhánh `claude/game`; không đổi nhánh checkout chính (`feat/xp-rank-v2`).
- Không push / PR khi chưa được bảo. `docs/` bị gitignore → `git add -f`.
- Không chạy `bun run test` toàn bộ; chạy vitest theo thư mục.

## Review Focus

1. **Vào lại giữa trận** — học sinh tải lại trang: phải tiếp tục ở độ cao và số tim cũ, không về 0 m. Test ở Task 3 (`SwingRun` resume) và Task 4 (`firstRun` lấy từ `state`).
2. **Server cắt tốc độ** — đu nhanh ~14 m/s: `SWING.json` có `perSecond: 20`, test backend ở Task 6 đọc đúng giá trị.
3. **Leo núi đổi hình sau khi tách** — `ClimbHostRoom` phải render y như cũ; test read-room/climb-room giữ nguyên, thêm test `HostStage` nhận `backdrop` url (Task 2).
4. **Cả lớp cùng vách** — seed lấy từ room id phải ổn định và giống nhau giữa các máy: test `seedFromRoom("abc") === seedFromRoom("abc")` và khác nhau giữa 2 id (Task 4).
5. **Trục mét màn GV khi chưa ai leo** — leader 0 m không được chia cho 0: test `cliffScale(0)` trả trục tối thiểu (Task 9).

---

### Task 1: QuestionCard dùng chung, to, nền mờ

> **Cập nhật:** `claude/game` (commit `56768ffa`) đã đổi `climb/ui/question-card.tsx` sang màn làm bài LMS (`PlayerDesktopLayout` / `MobilePlayerShell`, prop `embedded`, nền mờ, luồng Kết quả / Câu tiếp / Nộp bài). **Bước 0:** hỏi user rồi merge `refs/heads/claude/game` vào nhánh này, và lấy bản đó làm gốc: chỉ chuyển file sang `games/ui/` và thêm prop `copy`, không viết lại màn thứ hai. Test ở Step 1 kiểm chữ theo `copy` và việc Vượt vách dùng đúng component đó; bỏ các kiểm về blur/960px nếu bản LMS đã tự lo.

**Files:**
- Move: `src/features/games/climb/ui/question-card.tsx` → `src/features/games/ui/question-card.tsx`
- Modify: `src/features/games/climb/student/climb-play.tsx:191`, `src/features/games/climb/student/use-rounds.ts` (import `AnswerOutcome`)
- Create: `src/features/games/climb/ui/round-copy.ts` (chuyển `ROUND_COPY` của Leo núi ra đây)
- Create: `src/features/games/swing/ui/round-copy.ts`
- Modify: `src/features/games/swing/dev/preview-swing.tsx`
- Delete: `src/features/games/swing/ui/swing-question.tsx`
- Test: `src/features/games/ui/question-card.test.tsx`

**Interfaces:**
- Produces: `QuestionCard(props: { kind: RoundKind; copy: RoundCopy; total; marks; question; outcome; locked; onSubmit; onNext })`; `type RoundCopy = Record<RoundKind, { title: string; hint: string }>`; `AnswerOutcome` export từ `games/ui/question-card.tsx`; `SWING_ROUND_COPY: RoundCopy`, `CLIMB_ROUND_COPY: RoundCopy`.

- [ ] **Step 1: Viết test fail** — `question-card.test.tsx`: render với `copy={SWING_ROUND_COPY}`, kind `"START"` → thấy `SWING_ROUND_COPY.START.title`; overlay (`data-testid="question-overlay"`) có style `backdropFilter` chứa `blur(` và `WebkitBackdropFilter` chứa `blur(`; panel có `maxWidth` 960.
- [ ] **Step 2: Chạy** `bunx vitest run src/features/games/ui` → FAIL (module chưa có).
- [ ] **Step 3: Chuyển file, thêm prop `copy`, overlay `position: fixed; inset: 0; zIndex: modal`, nền tối + blur 6px, panel `width: min(960px, 100%)`, trên `xs` gần full màn (`maxHeight: 100dvh` có fallback `100vh`), cuộn trong panel.** Copy Vượt vách theo spec (vd START: "Đúng càng nhiều, càng được đưa lên cao"; không nhắc "máy bắn đá"). Climb truyền `CLIMB_ROUND_COPY` (giữ nguyên chữ cũ). `preview-swing` thay `SwingQuestion` bằng `QuestionCard` với câu hỏi mẫu dạng LMS (`SINGLE_CHOICE`), xoá `swing-question.tsx`.
- [ ] **Step 4: Chạy** `bunx vitest run src/features/games/ui src/features/games/climb src/features/games/swing` → PASS.
- [ ] **Step 5: Commit** `refactor(games): one LMS question screen for both games, centred and blurred`.

### Task 2: Tách khung màn GV ra `teacher/host/`

**Files:**
- Move tới `src/features/games/teacher/host/`: `host-ui.tsx`, `host-styles.ts`, `host-live-panels.tsx`, `host-ended.tsx`, `climber-dialog.tsx` (đổi tên `player-dialog.tsx`), phần chung của `host-live.tsx` (khung + đồng hồ + nút) thành `host-live-frame.tsx`, phần chung của `host-lobby.tsx` thành `host-lobby-frame.tsx`.
- Giữ ở `climb/teacher/`: `mountain.tsx`, `climb-room.ts`, `read-room.ts`, `host-settings.tsx`, `climb-host-room.tsx`, `climb-host-view.tsx` + phần riêng Leo núi của lobby/live.
- Test: `src/features/games/teacher/host/host-ui.test.tsx`; test cũ của climb giữ nguyên.

**Interfaces:**
- Produces:
  - `type HostGame = { name: string; logo: string; backdrop: string }`
  - `HostStage({ backdrop: string; label; children })` (trước nhận `map`; Leo núi truyền `artUrl(map)`)
  - `HostLobbyFrame({ game: HostGame; roomCode; players; settings: ReactNode; onStart; ... })`
  - `HostLiveFrame({ game: HostGame; room; field: ReactNode; ... })`
  - `HostEnded({ game: HostGame; ranking; ... })`
  - `Leaders`, `Concerns`, `MissedQuestions`, `PlayerTable` (đổi từ `ClimberTable`) nhận `RoomPlayerRow = { id; name; value: number; unit: string; status; ... }` (kiểu chung, `RoomClimber` của Leo núi map sang).
- Consumes: không.

- [ ] **Step 1: Test fail** — `host-ui.test.tsx`: `HostStage backdrop="/x.webp"` → phần tử nền có `background-image` chứa `/x.webp`; `HostLobbyFrame` hiện `game.name`.
- [ ] **Step 2: Chạy** `bunx vitest run src/features/games/teacher/host` → FAIL.
- [ ] **Step 3: Di chuyển + tham số hoá.** Chữ "Leo núi" và `climb.webp` cố định trong code chuyển thành `game.name` / `game.logo`. Không đổi hành vi Leo núi.
- [ ] **Step 4: Chạy** `bunx vitest run src/features/games/teacher src/features/games/climb` → PASS; `bunx tsc -p tsconfig.app.json --noEmit` không lỗi mới.
- [ ] **Step 5: Mở** `preview-teacher` Leo núi trên dev server 3012 → phòng chờ, theo dõi, kết quả trông như trước (chụp màn so sánh).
- [ ] **Step 6: Commit** `refactor(games): teacher host frame shared by every game`.

### Task 3: `SwingRun` tiếp tục từ độ cao + tim cũ

**Files:**
- Modify: `src/features/games/swing/engine/swing-run.ts:42`, `start-swing.ts:17`, `swing-scene.ts:68`
- Test: `src/features/games/swing/engine/swing-run.test.ts`

**Interfaces:**
- Produces: `new SwingRun(cliff: Cliff, resume?: { meters: number; hearts: number })`; `startSwing(parent, events, seed, resume?)`; `SwingScene(controls, listeners, seed, resume?)`. Không có `resume` → như cũ.

- [ ] **Step 1: Test fail** — `resume={meters: 120, hearts: 2}`: `run.hearts === 2`; `run.meters` trong khoảng [110, 120] (đứng ở mỏm đá gần nhất không cao hơn 120 m, dùng `cliff.restsUpTo`); `run.best >= 120`. `hearts: 0` → kẹp về 1.
- [ ] **Step 2: Chạy** `bunx vitest run src/features/games/swing/engine/swing-run.test.ts` → FAIL.
- [ ] **Step 3: Cài đặt** — điểm xuất phát chọn mỏm cao nhất ≤ `meters` thay vì `restsUpTo(0)[0]`; truyền `resume` qua `startSwing` → `SwingScene` → `SwingRun`.
- [ ] **Step 4: Chạy** `bunx vitest run src/features/games/swing` → PASS.
- [ ] **Step 5: Commit** `feat(games): swing climb resumes height and hearts`.

### Task 4: Phòng học sinh Vượt vách

**Files:**
- Create: `src/features/games/swing/student/swing-room.tsx` (vỏ: lobby/đếm ngược/chơi/tạm dừng/mất mạng/kết quả/huỷ; mẫu `climb-room.tsx`)
- Create: `src/features/games/swing/student/swing-match.tsx` (gắn `startSwing`, `useRounds`, gửi progress)
- Create: `src/features/games/swing/student/swing-screens.tsx` (Lobby, Countdown, Notice, Result — art Vượt vách, không dùng map Leo núi)
- Create: `src/features/games/swing/student/room-seed.ts`
- Test: `src/features/games/swing/student/room-seed.test.ts`, `src/features/games/swing/student/swing-progress.test.ts`

**Interfaces:**
- Consumes: `useGameSocket`, `useRounds(state, send)`, `QuestionCard` + `SWING_ROUND_COPY` (Task 1), `startSwing(..., resume)` (Task 3).
- Produces: `default export SwingRoom({ roomId }: { roomId: string })`; `seedFromRoom(roomId: string): number` (FNV-1a 32-bit, `>>> 0`, < 2^31); `toProgress(snapshot: { meters: number; hearts: number; phase }): { value; stage: 0; lives; activity }`; `firstSwing(state: RoomViewState): { meters; hearts } | undefined` (từ bản ghi progress của chính mình).

- [ ] **Step 1: Test fail** — `seedFromRoom` ổn định và khác nhau giữa 2 id; `toProgress({meters: 12.6, hearts: 2, phase: "climb"})` → `{ value: 12.6, stage: 0, lives: 2, activity: "climb" }`; `firstSwing` trả `{meters, hearts}` khi state có progress của mình, `undefined` khi chưa có.
- [ ] **Step 2: Chạy** `bunx vitest run src/features/games/swing/student` → FAIL.
- [ ] **Step 3: Cài đặt.** Gửi progress mỗi 500 ms như Leo núi. `onRound(kind)` → `rounds.open(kind)`; trả lời xong → `game.finishRound(paid.right)`. Hết giờ / GV kết thúc → màn kết quả (độ cao tốt nhất, số câu đúng). HUD tim/khiên/nút Nhảy lấy từ `preview-swing`.
- [ ] **Step 4: Chạy** `bunx vitest run src/features/games/swing` → PASS.
- [ ] **Step 5: Commit** `feat(games): swing student room`.

### Task 5: Nối `GameType` SWING vào trang, route, danh mục

**Files:**
- Modify: `src/features/games/game-types.ts` (`GameType` thêm `"SWING"`)
- Modify: `src/features/games/teacher/game-catalog.ts` (mục SWING: tên "Vượt vách", logo, nền, mô tả)
- Modify: `src/app/pages/student/student-game-room-page.tsx:31`, `src/app/pages/teacher/teacher-game-room-page.tsx:24` (lazy theo `gameType`)
- Modify: `src/routes/portals/teacher-routes.tsx:128` (nhận `game=SWING`)
- Modify: `src/features/games/teacher/settings-step.tsx:89,137` (chữ theo game: SWING "Trò chơi dừng và hiện top 5 bạn leo cao nhất."; Alert SWING: "Chế độ chơi (đơn, đội) và thời lượng còn đổi được ở phòng chờ…")
- Modify: `src/features/games/teacher/dev/preview-teacher.tsx` (thêm Vượt vách)
- Test: `src/features/games/teacher/game-catalog.test.ts`

**Interfaces:**
- Consumes: `SwingRoom` (Task 4). Trang GV chưa nối ở task này (nối ở Task 9).
- Produces: `GAMES.SWING`.

- [ ] **Step 1: Test fail** — `GAMES.SWING.name === "Vượt vách"`, `modes` = `["SOLO","TEAM"]`.
- [ ] **Step 2: Chạy** `bunx vitest run src/features/games/teacher/game-catalog.test.ts` → FAIL.
- [ ] **Step 3: Cài đặt.** Kiểm `ROUTE_PERMISSION_MATRIX`: route game hiện có dùng chung path có tham số → không thêm dòng nếu không có path mới; nếu có, thêm.
- [ ] **Step 4: Chạy** `bunx vitest run src/features/games` → PASS; `bunx tsc -p tsconfig.app.json --noEmit` sạch; `bunx eslint src/features/games src/app/pages src/routes` 0 lỗi.
- [ ] **Step 5: Commit** `feat(games): swing in the game list and room pages`.

### Task 6: Backend `SWING.json`

**Files (repo `F:\ERG\erg-spring`, worktree mới trên `claude/game`):**
- Create: `src/main/resources/games/SWING.json` (nội dung đúng như spec)
- Test: cạnh test đang đọc `CLIMB.json` (tìm bằng `grep -rl "GameDefinition.of" src/test`)

- [ ] **Step 1:** `git -C F:/ERG/erg-spring worktree add ../erg-spring-game claude/game` (nếu đã có worktree của `claude/game` thì dùng lại).
- [ ] **Step 2: Test fail** — `GameDefinition.of("SWING")`: `progress.perSecond == 20`, `burst == 100`, modes có `SOLO`, `TEAM` (sizes `[4,3,5]`), không có `ROPE`.
- [ ] **Step 3: Chạy** `./mvnw -q test -Dtest=<TênTest>` → FAIL.
- [ ] **Step 4: Thêm file JSON.**
- [ ] **Step 5: Chạy lại** → PASS.
- [ ] **Step 6: Commit** trên `claude/game`: `feat(games): swing game definition`.

### Task 7: Logo Vượt vách (Blender)

**Files:**
- Create: `scripts/game-art/swing/logo.py`
- Create: `public/games/swing/logo.webp` (cùng thư mục/cỡ với logo Leo núi)

- [ ] **Step 1:** Render nền bằng Blender 5.3 (script chạy nền): khỉ Ngộ Không đang đu dây trên vách, góc nghiêng, không SVG phẳng.
- [ ] **Step 2:** Xuất webp cùng cỡ với `climb.webp`; xem ảnh, nếu xấu thì sửa trước khi gắn.
- [ ] **Step 3:** Gắn vào `GAMES.SWING.logo`, commit `art(games): swing logo`.

### Task 8: Thiết kế màn GV trong artifact, chờ duyệt

- [ ] **Step 1:** Thêm 3 khung vào page "Vượt vách" của artifact `3cb87fdf-…` (phòng chờ GV, theo dõi vách, kết quả), dựng trên khung thật của Leo núi, gắn nhãn "Mới" cho phần khác.
- [ ] **Step 2:** Gửi user duyệt. **Dừng** đến khi user duyệt.

### Task 9: Màn GV Vượt vách

**Files:**
- Create: `src/features/games/swing/teacher/swing-host-room.tsx`
- Create: `src/features/games/swing/teacher/cliff-field.tsx` (dải vách dọc, chấm theo độ cao)
- Create: `src/features/games/swing/teacher/read-swing-room.ts`
- Modify: `src/app/pages/teacher/teacher-game-room-page.tsx` (SWING → `SwingHostRoom`)
- Test: `src/features/games/swing/teacher/read-swing-room.test.ts`

**Interfaces:**
- Consumes: `HostLobbyFrame`, `HostLiveFrame`, `HostEnded`, `HostGame`, `RoomPlayerRow` (Task 2); `GAMES.SWING` (Task 5).
- Produces: `default export SwingHostRoom({ roomId, room })`; `readSwingRoom(state): { players: RoomPlayerRow[]; leaderMeters }`; `rankSwing(rows)` (độ cao tốt nhất giảm dần, hoà thì số câu đúng); `rankSwingTeams(rows)` (trung bình độ cao); `cliffScale(leaderMeters): { top: number; ticks: number[] }` (top = max(50, làm tròn lên bội 25 của leader × 1.1)).

- [ ] **Step 1: Test fail** — `rankSwing`: 80 m/3 đúng đứng trên 80 m/2 đúng; `rankSwingTeams` dùng trung bình; `cliffScale(0).top === 50`, `cliffScale(230).top === 275`.
- [ ] **Step 2: Chạy** `bunx vitest run src/features/games/swing/teacher` → FAIL.
- [ ] **Step 3: Cài đặt** theo thiết kế đã duyệt ở Task 8. Cài đặt phòng chờ: chế độ (Đơn/Đội) + thời lượng.
- [ ] **Step 4: Chạy** `bunx vitest run src/features/games` → PASS; mở preview-teacher Vượt vách trên 3012 xem cả 3 màn.
- [ ] **Step 5: Commit** `feat(games): swing teacher screens`.

### Task 10: Kiểm tra cuối

- [ ] `bunx tsc -p tsconfig.app.json --noEmit`, `bunx eslint .`, `bun run verify`, `bunx vitest run src/features/games` → sạch.
- [ ] Chơi thử đầu-cuối trên dev server: GV tạo phòng SWING → 2 tab học sinh vào → chơi → tải lại 1 tab (giữ độ cao) → GV kết thúc → kết quả.
- [ ] Review toàn nhánh (reviewer mới), `trail check`, nhắc revert `workspace-route.ts` trước PR.
