# Vượt vách: map vô hạn — kế hoạch làm

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Biến vách 100 m cố định thành vách vô hạn ghép từ 8 đoạn vẽ bằng Blender, xếp theo seed, khó dần theo độ cao, camera lùi xa hơn.

**Architecture:** Blender vẽ 8 đoạn rộng 24 đơn vị, cao 16 đơn vị (2400×1600 px) cùng mặt nạ bám/trơn. `pack.py` đóng gói thành `chunk-N.webp` và một `terrain.json` có danh sách đoạn. `swing-map.ts` tạo `Cliff` từ seed; `SwingRun`, `SwingScene` và `WukongView` dùng `Cliff` thay cho các hằng số toàn cục.

**Tech Stack:** Phaser 4, TypeScript, Vitest, Blender 5.3 (chạy nền), Python để đóng gói.

**Spec:** `docs/superpowers/specs/2026-12-17-swing-infinite-map-design.md`

## Global Constraints

- Mỗi đoạn rộng 2400 px, cao 1600 px (20 m với `PIXELS_PER_METER` 80). Có 8 đoạn: 1 chân, 2 Dễ, 3 Vừa, 2 Khó.
- Đoạn k phủ độ cao `[BOTTOM + k·1600, BOTTOM + (k+1)·1600)`, với `BOTTOM = -150` (giữ như map cũ, để đoạn chân có mặt biển).
- Chỗ bám nối ở x = 500, 1200, 1900 của mọi đoạn, cách mép dưới 48 px và cách mép trên 48 px. Ngoài các chỗ bám nối, không có đá nào cách mép trên hoặc mép dưới dưới 0,5 đơn vị.
- Bậc theo độ cao chân đoạn: 20–60 m lấy Dễ; 60–140 m lấy Dễ hoặc Vừa; 140–240 m lấy Vừa hoặc Khó; từ 240 m trở lên lấy Khó hoặc Vừa, mỗi bậc 50%. Không lấy cùng một đoạn hai lần liền. Đoạn 0 luôn là đoạn chân.
- Tổng dung lượng các tệp `chunk-*.webp` ≤ 1 MB.
- Khung nhìn: `VIEW = { height: 1100, minWidth: 1400 }`. `BODY.arm` vẫn 140.
- Bầu trời: một vòng ngày → đêm → ngày dài 200 m.
- Hình vẽ bằng Blender, không dùng SVG phẳng. Vẽ đoạn mẫu cho chủ dự án duyệt trước khi vẽ cả 8 đoạn.
- Không sửa `src/features/games/climb/`. Không commit `src/platform/workspaces/workspace-route.ts`.
- Mỗi commit: chạy `trail check` trước, cuối message có dòng `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

- **Rơi ngay chỗ nối hai đoạn:** chỗ nghỉ phía dưới có thể nằm ở đoạn dưới. `restBelow` phải tìm qua mọi đoạn đã tạo, không chỉ đoạn hiện tại.
- **Câu hỏi QUICK đưa lên quá các đoạn đã tạo:** `restNear(target)` phải tạo thêm đoạn tới `target + 20 m` trước khi tìm.
- **Camera ở rất cao (trên 1000 m):** ảnh vẫn phải hiện đúng đoạn, không giữ đoạn cũ, và số ảnh đang dùng không tăng mãi.
- **Bàn tay đặt đúng mép giữa hai đoạn:** `surfaceAt` ở `h = BOTTOM + k·1600 ± 1` phải tra đúng đoạn, và vòng `NEARBY` chạy qua mép vẫn tra được cả hai đoạn.
- **Seed ở bản chơi thử:** `Math.random()` không được làm hỏng test. Test luôn truyền seed cố định.

---

### Task 1: Đặt đá và vẽ 1 đoạn mẫu (điểm dừng để chủ dự án duyệt)

**Files:**
- Create: `scripts/game-art/swing/chunks/base.json`, `scripts/game-art/swing/chunks/medium-1.json`
- Modify: `scripts/game-art/swing/world.py`: thêm chế độ `chunk <tên> <tile|mask>`

**Interfaces:**
- Produces: định dạng tệp đoạn, giống `map.json` nhưng có thêm `tier` và `seams`, cao độ z tính từ chân đoạn:
  `{ "tier": "base"|"easy"|"medium"|"hard", "width": 24, "height": 16, "rocks": [...], "slick": [...], "dark": [...], "branches": [...], "chains": [...], "masts": [...], "rests": [...] }`.
  Chỗ bám nối không ghi trong tệp: `world.py` tự thêm 6 hòn đá nhỏ ở (5, 0.48), (12, 0.48), (19, 0.48), (5, 15.52), (12, 15.52), (19, 15.52), bán kính 0.35, cho mọi đoạn.
- Lệnh vẽ: `blender -b --factory-startup --python world.py -- <out.png> <scale%> <samples> chunk <tên> <tile|mask>`.
  Camera chính tả bao trọn 24×16 đơn vị. Đoạn `base` vẽ thêm biển ở dưới, các đoạn khác nền trong suốt.

- [ ] **Step 1:** Chép phần 0–20 m của `map.json` sang `base.json` (z giữ nguyên, vì đoạn chân bắt đầu ở mặt biển). Kéo giãn theo chiều ngang sang 24 đơn vị bằng cách thêm đá ở hai bên.
- [ ] **Step 2:** Viết `medium-1.json`. Khe giữa các chỗ bám khoảng 0.85 tầm tay (1.2 đơn vị). Số đá trơn gấp đôi `base`. Có 2 chỗ nghỉ.
- [ ] **Step 3:** Thêm chế độ `chunk` vào `world.py`. Dùng lại phần dựng khối đá hiện có, chỉ đổi nguồn dữ liệu và khung camera.
- [ ] **Step 4:** Vẽ `base` và `medium-1` ở scale 50% (ra ảnh 1200×800), đổi sang webp chất lượng 80. Kiểm tra mỗi ảnh ≤ 125 KB.
- [ ] **Step 5:** Ghép 2 ảnh (`medium-1` đặt trên `base`) thành một ảnh xem thử. Gửi chủ dự án bằng SendUserFile. **Dừng ở đây, chờ chủ dự án duyệt hình** rồi mới làm Task 2.
- [ ] **Step 6:** Commit `feat(games): first two endless cliff chunks`.

### Task 2: Vẽ đủ 8 đoạn và đóng gói

**Files:**
- Create: `scripts/game-art/swing/chunks/easy-1.json`, `easy-2.json`, `medium-2.json`, `medium-3.json`, `hard-1.json`, `hard-2.json`
- Modify: `scripts/game-art/swing/pack.py`: chế độ `chunks`
- Create: `src/features/games/swing/assets/chunk-0.webp` … `chunk-7.webp`
- Modify: `src/features/games/swing/assets/terrain.json`
- Delete: `src/features/games/swing/assets/cliff-0.webp` … `cliff-9.webp`, `scripts/game-art/swing/map.json` (bỏ sau khi đã chép phần cần dùng)

**Interfaces:**
- Produces: định dạng `terrain.json`:
  `{ "cell": 10, "width": 2400, "chunkHeight": 1600, "bottom": -150, "chunks": [{ "name": "base", "tier": "base", "rows": string[], "rests": {x,h}[] }, ...] }`.
  - Thứ tự trong mảng chính là số N của `chunk-N.webp`, với N = 0 là `base`.
  - Hàng (`rows`) mã hoá giống bây giờ, tính từ chân đoạn lên.
  - `h` của chỗ nghỉ tính từ chân đoạn.

- [ ] **Step 1:** Viết 6 tệp đoạn còn lại theo bảng bậc khó trong spec. Đoạn `hard` có khe 0.95 tầm tay, một dải trơn chắn ngang, và 1 chỗ nghỉ.
- [ ] **Step 2:** Vẽ tile và mask cho 8 đoạn, mỗi lần chạy Blender một việc.
- [ ] **Step 3:** `pack.py chunks` đọc 8 mask, xuất `terrain.json` theo định dạng ở trên, rồi đổi tile sang `chunk-N.webp`.
- [ ] **Step 4:** Kiểm tra tổng `chunk-*.webp` ≤ 1 MB.
- [ ] **Step 5:** Commit `feat(games): eight endless cliff chunks`. Ở commit này, code vẫn đọc định dạng cũ nên sẽ hỏng. Chạy Task 3 ngay sau, rồi gộp Task 2 và Task 3 thành một commit nếu muốn mọi commit đều chạy được.

### Task 3: `Cliff` từ seed

**Files:**
- Modify: `src/features/games/swing/engine/swing-map.ts`
- Modify: `src/features/games/swing/engine/swing-map.test.ts`, `swing-route.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export const PIXELS_PER_METER = 80;
  export const CHUNK: { width: number; height: number; bottom: number; count: number };
  export type Tier = "base" | "easy" | "medium" | "hard";
  export function tierFor(bottomMeters: number, roll: number): Tier; // roll ∈ [0,1)
  export function chunkSurfaceAt(chunk: number, x: number, hInChunk: number): Surface; // tra một đoạn, không có NEARBY
  export const SEAMS: readonly Point[]; // 6 chỗ bám nối, toạ độ trong đoạn
  export interface Cliff {
    readonly seed: number;
    chunkAt(k: number): number;               // k ≥ 0 → số thứ tự đoạn trong terrain.chunks
    surfaceAt(x: number, h: number): Surface; // h toàn cục, có NEARBY như bây giờ
    restsUpTo(h: number): readonly Point[];   // chỗ nghỉ toàn cục, xếp theo h, tạo đủ tới độ cao h
  }
  export function createCliff(seed: number): Cliff;
  ```
- Bỏ: `SUMMIT_METERS`, `WORLD`, `RESTS`, `REST_PATH`, `surfaceAt` toàn cục.
- Số ngẫu nhiên: mulberry32(seed). Đoạn k dùng số thứ k của dãy, để `chunkAt(k)` không phụ thuộc thứ tự gọi.

- [ ] **Step 1: Viết test hỏng** trong `swing-map.test.ts`:
  - `createCliff(7).chunkAt(k)` giống nhau giữa hai lần tạo, với k = 0..50.
  - `chunkAt(0)` là đoạn `base`.
  - Không có k nào mà `chunkAt(k) === chunkAt(k+1)`.
  - Bậc của `chunkAt(k)` khớp `tierFor`: đoạn ở 20–60 m luôn là `easy`; với seed 1..20 thì từ 240 m trở lên không có đoạn `easy`.
  - Với mọi đoạn i và mọi `s` trong `SEAMS`: `chunkSurfaceAt(i, s.x, s.h) === "grip"`.
  - `surfaceAt` ở `h = CHUNK.bottom + CHUNK.height + 1` tra đúng đoạn 1 của seed đó.
  - `restsUpTo(500 * PIXELS_PER_METER)` tăng dần theo h, có điểm trên 490 m, và mọi điểm trong đó là `grip`.
- [ ] **Step 2:** Đổi `swing-route.test.ts`:
  - Với từng đoạn: tìm đường từ mỗi chỗ bám nối dưới tới một chỗ bám nối trên. Mỗi bước tối đa `BODY.arm * 0.95`, dùng `chunkSurfaceAt` của riêng đoạn đó.
  - Với mọi cặp đoạn (a dưới, b trên): mỗi chỗ bám nối trên của a cách chỗ bám nối dưới cùng x của b ≤ `BODY.arm * 0.95`.
  - Bot leo với `createCliff(3)` từ `restsUpTo(0)[0]` lên quá 60 m, với vòng lặp bot như bây giờ.
- [ ] **Step 3:** Chạy `bunx vitest run src/features/games/swing/engine/swing-map.test.ts src/features/games/swing/engine/swing-route.test.ts`. Kết quả mong đợi: FAIL.
- [ ] **Step 4:** Viết code `swing-map.ts` theo interface ở trên. Giải mã các hàng của mỗi đoạn một lần lúc import.
- [ ] **Step 5:** Chạy lại lệnh ở Step 3. Kết quả mong đợi: PASS. Nếu một đoạn không có đường leo thì sửa tệp JSON của đoạn đó rồi vẽ lại (quay về Task 2).
- [ ] **Step 6:** Commit `feat(games): an endless cliff stacked from a seed`.

### Task 4: `SwingRun` không còn đỉnh

**Files:**
- Modify: `src/features/games/swing/engine/swing-run.ts`, `swing-run.test.ts`

**Interfaces:**
- Consumes: `Cliff`, `createCliff`.
- Produces:
  - `new SwingRun(cliff: Cliff)`.
  - `run.meters` không có giới hạn.
  - Thêm `run.best: number`, là mét cao nhất từng đạt.
  - `RunEvent` bỏ `finish`.
  - `Phase` vẫn có `"done"`, kèm hàm `end()` đặt `phase = "done"` (để phòng thi dùng sau).

- [ ] **Step 1: Viết test hỏng:**
  - Khi `run.climber` được đặt cao 150 m, `run.meters > 100`.
  - `best` không giảm khi rơi.
  - Câu hỏi QUICK trả lời đúng 3 câu ở 95 m đưa lên một chỗ nghỉ cao hơn 95 m, kể cả khi lúc đó mới tạo tới đoạn của 100 m.
  - Rơi sâu ngay trên chỗ nối đáp xuống một chỗ nghỉ thấp hơn, nằm ở đoạn dưới.
  - `end()` làm `step()` không đổi gì nữa.
- [ ] **Step 2:** Chạy `bunx vitest run src/features/games/swing/engine/swing-run.test.ts`. Kết quả mong đợi: FAIL.
- [ ] **Step 3:** Viết code:
  - `restNear(target)` dùng `landingLedge(cliff.restsUpTo((target + 20) * PIXELS_PER_METER).map(...), target, 0)`.
  - `restBelow` dùng `cliff.restsUpTo(h)`.
  - Bỏ kiểm tra `SUMMIT_METERS`.
- [ ] **Step 4:** Chạy lại lệnh ở Step 2. Kết quả mong đợi: PASS.
- [ ] **Step 5:** Commit `feat(games): the climb has no top`.

### Task 5: Camera xa, vẽ đoạn theo khung nhìn, trời đổi theo vòng, HUD

**Files:**
- Modify: `src/features/games/swing/engine/swing-scene.ts`, `wukong-view.ts`, `start-swing.ts`, `src/features/games/swing/dev/preview-swing.tsx`

**Interfaces:**
- Consumes: `createCliff`, `CHUNK`, `SwingRun(cliff)`, `run.best`.
- Produces:
  - `startSwing(...)` nhận thêm tham số `seed?: number`; mặc định `Math.floor(Math.random() * 2 ** 31)`.
  - Trong `start-swing.ts`, listener `onFinish` được thay bằng `onBest(meters: number)`.
  - `WukongView` nhận `surfaceAt` qua constructor.

- [ ] **Step 1:** `VIEW = { height: 1100, minWidth: 1400 }`. Zoom và giới hạn x của camera dùng `CHUNK.width`. Bỏ giới hạn trên của camera.
- [ ] **Step 2:** Tải `chunk-0..7`. Giữ một vùng chứa ảnh cho các đoạn `k` từ `floor(viewBottom)` − 1 tới `ceil(viewTop)` + 1. Đoạn ra khỏi vùng thì dùng lại ảnh đó cho đoạn mới (`setTexture` + `setY`), không tạo ảnh mới.
- [ ] **Step 3:** `night.setAlpha((1 - cos(2π · h / (200 · PIXELS_PER_METER))) / 2)`. Biển trôi theo `min(h, 20 m)`. Sóng (`water`) rộng theo `CHUNK.width`.
- [ ] **Step 4:** Trang xem thử:
  - Bỏ hộp thoại "Tới đỉnh".
  - HUD có "X m" và "Cao nhất: Y m".
  - Hướng dẫn chơi không đổi.
- [ ] **Step 5:** Kiểm tra trong trình duyệt ở http://127.0.0.1:3012/student/games/swing (server đang chạy sẵn, không khởi động lại), cả máy tính lẫn giả lập mobile:
  - nhân vật nhỏ hơn;
  - leo qua chỗ nối đoạn 0 → 1;
  - dùng `javascript_tool` đặt người leo lên 300 m, thấy ảnh đúng và trời đổi;
  - không có lỗi trong console.
  Xong thì trả trình duyệt về desktop.
- [ ] **Step 6:** Commit `feat(games): smaller climber, endless cliff on screen`.

### Task 6: Kiểm tra toàn bộ

- [ ] **Step 1:** Chạy `bunx vitest run src/features/games/swing`. Kết quả mong đợi: tất cả PASS.
- [ ] **Step 2:** Chạy `bunx tsc -p tsconfig.app.json --noEmit` và `bunx eslint src/features/games/swing`. Kết quả mong đợi: 0 lỗi.
- [ ] **Step 3:** Chạy `node scripts/check-design-token-baseline.mjs`. Kết quả mong đợi: không tăng.
- [ ] **Step 4:** Chạy `trail check`. Kết quả mong đợi: exit 0.
- [ ] **Step 5:** Chạy `trail note` để ghi lại cách nối đoạn và lý do chọn seed (vì phòng thi cần mọi học sinh cùng một vách). Commit cùng tệp ghi chú.
