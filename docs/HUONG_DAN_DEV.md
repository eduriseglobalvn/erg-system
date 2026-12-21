# Hướng dẫn cho dev mới — ERG (FE `erg-system` + BE `erg-spring`)

> Đọc hết file này trước khi nhận việc. Mọi luật ở đây đều có công cụ chặn trong CI. Làm sai cấu trúc thì PR đỏ, không merge được.
>
> Bảng phân công module: doc "Phân chia module ERG (FE + BE) cho dev" (Lead gửi link).

---

## 0. Thứ tự ưu tiên của tài liệu

Khi hai tài liệu nói khác nhau, theo thứ tự sau:

1. Lead nói trực tiếp trong issue hoặc PR.
2. `erg-system/CLAUDE.md` (FE) và `erg-spring/CLAUDE.md` + `erg-spring/AGENTS.md` (BE).
3. File này.
4. `erg-system/AGENTS.md` là bản đồ thư mục FE. **Một số chỗ đã cũ**: màu `#696CFF`, `ui/` shadcn, "sidebar 280px". Màu, font và kích thước lấy theo CLAUDE.md.
5. `docs/` của từng repo.

---

## 1. Cài môi trường

| Thứ | Phiên bản | Ghi chú |
|---|---|---|
| Git | mới nhất | `core.autocrlf=true` trên Windows là bình thường; file nguồn vẫn là LF |
| Bun | **1.3.11** (đúng bản trong `packageManager`) | FE dùng bun, không dùng npm/yarn/pnpm để cài |
| Node | 22 LTS | Chạy các script `scripts/*.mjs` / `*.cjs` |
| Java | **25** (Temurin) | BE |
| Maven | dùng wrapper `mvnw.cmd` / `./mvnw` | Không cài Maven riêng |
| PostgreSQL | 17 | Hoặc Docker |
| Docker Desktop | mới nhất | Testcontainers cho integration test BE |

### Lấy code

```powershell
git clone <repo erg-system>  F:\ERG\erg-system
```

```powershell
git clone <repo erg-spring>  F:\ERG\erg-spring
```

Để **hai repo cạnh nhau** trong cùng thư mục cha. Script đồng bộ contract của FE đọc `../erg-spring/contracts/...`.

### Chạy FE

```powershell
bun install
```

```powershell
bun run dev
```

- FE chạy ở `https://localhost:3001`.
- Copy `.env.example` thành `.env.local`. Không commit file env.

### Chạy BE

- Copy `.env.example` thành `.env` rồi điền mật khẩu DB của máy bạn. Không commit `.env`.
- DB có hai user: Flyway chạy bằng `erg`, còn app chạy bằng `erg_app` (NOSUPERUSER, NOBYPASSRLS, để RLS theo tenant có hiệu lực). Đừng cho app chạy bằng superuser "cho nhanh", vì như vậy test RLS mất tác dụng.
- Dev local, API ở `localhost:1606`, FE gọi tới đây.

```powershell
./mvnw.cmd spring-boot:run
```

---

## 2. Claude Code + plugin + MCP (bắt buộc dùng giống nhau)

Cả team dùng chung một bộ, để agent của mọi người đọc cùng luật và ra code cùng kiểu.

### 2.1 Cài

1. Cài Claude Code (desktop app hoặc CLI).
2. Mở **cả hai repo** trong cùng session, hoặc mỗi repo một session. Claude tự đọc `CLAUDE.md` của repo đang mở.
3. Cài plugin. Trong app: Settings → Plugins; ở CLI: lệnh `/plugin`.

| Plugin | Dùng để | Bắt buộc |
|---|---|---|
| **superpowers** | Quy trình: `brainstorming` trước khi làm tính năng, `writing-plans`, `test-driven-development`, `systematic-debugging` khi gặp bug, `verification-before-completion` trước khi báo xong, `requesting-code-review` | ✅ |
| **trail** | Đọc `.trail/learnings/` (những gì team đã quyết, đã thử và bỏ). `trail ask` để tìm code, `trail check` trước khi commit | ✅ |
| **ponytail** | Viết thay đổi nhỏ nhất đủ dùng, không thêm abstraction thừa | ✅ |
| code-review, security-review, simplify | Tự review trước khi mở PR | Nên |

4. Cài CLI của trail:

```powershell
npm install -g @trailhq/trail-code
```

- Hai repo **đã có** `.trail/`, nên **không** chạy `trail init`.
- Hook `SessionStart` trong `.claude/settings.json` (đã commit) tự chạy trail khi mở session.

### 2.2 MCP nên bật

| MCP | Dùng để |
|---|---|
| **Claude Browser** (có sẵn trong desktop app) | Chạy dev server và tự kiểm giao diện sau khi sửa FE: `preview_start` đọc `.claude/launch.json` |
| **Graphify** (nếu được cấp) | Hỏi đồ thị code: ai gọi hàm này, đổi cái này ảnh hưởng gì, test nào phủ |
| **Claude Docs / Artifacts** | Đọc doc phân công, thiết kế (artifact Design của AMS, game, theme học sinh) |
| GitHub (`gh` CLI) | Mở PR, đọc CI |

Không cần Blender, computer-use hay rea cho việc dev web.

### 2.3 File `.claude/` trong repo

| File | Commit? | Ghi chú |
|---|---|---|
| `.claude/settings.json` | ✅ đã có | Chỉ có hook trail. Không tự thêm quyền vào đây |
| `.claude/settings.local.json` | ❌ | Quyền riêng máy bạn |
| `.claude/launch.json` | ❌ (riêng máy) | Tự tạo theo mẫu dưới |
| `.claude/worktrees/` | ❌ | Worktree của agent; Glob/grep nhớ loại thư mục này |

Mẫu `F:\ERG\erg-system\.claude\launch.json`:

```json
{
  "version": "0.0.1",
  "configurations": [
    { "name": "erg-system", "runtimeExecutable": "bun", "runtimeArgs": ["run", "dev"], "port": 3001, "url": "https://localhost:3001" }
  ]
}
```

### 2.4 Luật cho AI agent (dán vào đầu mỗi việc nếu agent quên)

- Đọc `CLAUDE.md`, rồi chạy `trail ask "<việc>"` trước khi grep.
- Làm tính năng: `brainstorming`, sau đó `writing-plans`, rồi TDD. Sửa bug: `systematic-debugging` trước, không đoán rồi vá.
- Không báo "xong" khi chưa chạy lệnh kiểm tra ở mục 6 và dán kết quả.
- Không tự commit, push, merge hay deploy khi dev chưa bảo.
- Không đụng file ngoài module của mình. Cần thì ghi vào PR để chủ module xử lý.
- Không sửa file generated, migration đã merge, hay `.trail/learnings/` của người khác.
- Không mở hàng chục agent song song (máy sẽ đơ). Tối đa 2–3.
- **Production (`ssh.erg.edu.vn`) chỉ Lead được đụng.** Agent không ssh, không chạy SQL vào DB prod. Muốn kiểm dữ liệu prod thì xem qua giao diện web.

---

## 3. Cấu trúc FE (`erg-system`)

Chi tiết: `CLAUDE.md`, `docs/frontend-architecture-rules.md`, `docs/api-contract-workflow.md`.

```
src/
  app/pages/<workspace>/     # page MỎNG: chỉ ghép feature component + layout
  features/<feature>/        # TOÀN BỘ nghiệp vụ
    api/  components/  hooks/  types/  config/  index.ts
  components/erg-mui/        # component UI dùng chung (ErgButton, ErgDialog, ErgTextField...)
  components/portal/         # sidebar, header, layout
  platform/                  # auth, workspaces, offline, i18n (thuộc Lead)
  lib/api/                   # api client, api-endpoints.ts, generated/ (KHÔNG sửa tay)
  routes/                    # cây TanStack Router
  themes/                    # token + theme MUI (thuộc Lead)
```

### Luật cứng

**Workspace**
- Chỉ có 4 workspace: `ADMIN /admin`, `TEACHER /teacher`, `STUDENT /student`, `CRM /`.
- Không dùng chữ "LCMS" hay "E-Learning" trong code mới hoặc giao diện. Thư mục vật lý `lcms/` và `elearning/` vẫn giữ.

**UI**
- UI dùng MUI v9 + `erg-mui`. Không thêm shadcn, Tailwind `className`, hay `lucide-react`.
- Import theo path: `import Button from "@mui/material/Button"`, không import từ `"@mui/material"`. Icon cũng vậy: `@mui/icons-material/Add`.
- Mọi `<Button>` ghi rõ `variant`. Mỗi trang đúng **1** nút `contained`. Nút nguy hiểm dùng `color="error"`.
- **Màu, cỡ chữ, độ đậm lấy từ token** (`src/themes/erg-enterprise-tokens.ts`). Không viết hex, `fontSize` hay `fontWeight` số trong code mới. CI đếm số chỗ viết cứng, tăng là đỏ.
  - Primary `#0071E3`. Các màu `#0F6CBD`, `#2563EB`, `#696CFF` là màu cũ, không dùng.
  - Font: chỉ Be Vietnam Pro (+ JetBrains Mono cho mono).
- Card chỉ có viền 1px, không shadow. Bo góc theo `radius` (shell 20 / card 14 / control 10 / chip 999).

**Loading**
- Loading theo luồng sẵn có: thanh 3px trên cùng khi đổi trang, `ContentPendingSkeleton` trong nội dung, spinner chỉ đặt trong nút.
- Không làm loader toàn màn hình.

**Route**
- Route mới: thêm path vào `portal-route-registry.ts`, gắn vào cây route, **và thêm dòng vào `ROUTE_PERMISSION_MATRIX`**. Thiếu dòng ma trận thì test fail.
  - Ma trận do Lead giữ; gửi dòng mới trong PR để Lead duyệt.

**API**
- Không viết literal URL. Khai trong `src/lib/api/api-endpoints.ts`, dùng type sinh từ OpenAPI.
- Đổi API: BE publish contract trước, sau đó FE chạy `bun run contract:rest:sync` (hoặc `contract:graphql:sync`), rồi `contract:rest:generate`.
- Không import `mock-*` hay fixture vào code production.

**Auth**
- Session đọc qua `useAuthSession` / `getAuthScope`, không đọc localStorage.
- Kiểm quyền dùng `evaluatePermission`.
- `AUTH_BYPASS_ENABLED` chỉ bật ở dev.

**Ngày giờ**
- Dùng `@/domain/formatters/format-date` (`formatDateVi`, `todayInput`...).
- **Cấm** `new Date().toISOString().split("T")[0]`, vì đó là ngày UTC, lệch 1 ngày từ 0h–7h giờ VN.
- **Cấm** gọi `toLocale*String()` mà không truyền locale.

**Thiết bị**
- Thiết bị học sinh thấp nhất là iPhone 7 / Safari 15. Không dùng API hoặc CSS chỉ có từ Safari 16.

**File**
- Shell component không quá 200 dòng.
- Không để code chết.
- File dùng LF.

**Vùng khóa**
- `src/components/quiz/questions/matching-question.tsx`: không đổi layout hay kéo thả.

---

## 4. Cấu trúc BE (`erg-spring`)

Chi tiết: `AGENTS.md`, `docs/engineering/test-strategy.md`, `docs/api-contract-workflow.md`.

Spring Modulith, mỗi module là một package:

```
src/main/java/com/erg/ergspringboot/<module>/
  package-info.java          # @ApplicationModule(displayName=..., allowedDependencies={...})
  <Public API>.java          # interface/record module khác được gọi (vd AmsOperations, AmsViews)
  authorization/             # annotation quyền (vd @AmsRead, @AmsManage)
  internal/                  # service, mapper — module khác KHÔNG được import
  persistence/               # entity + repository
  web/                       # controller mỏng + DTO
```

Mẫu chuẩn để chép: module `ams/`, có đủ các lớp trên.

### Luật cứng

**Ranh giới module**
- Muốn dùng module khác thì khai trong `allowedDependencies` của `package-info.java`, và chỉ gọi public API của module đó.
- Import vào `internal` của module khác thì test Modulith fail.
- `lms.persistence` và `users.persistence` là lõi, rất nhiều module dùng. **Đổi entity ở hai package này phải có Lead review.**

**Controller và DTO**
- Controller mỏng: nhận request, kiểm quyền, gọi service, trả DTO. Không chứa logic nghiệp vụ.
- DTO tách khỏi entity. Không trả entity JPA ra API.

**Tenant**
- Tenant lấy từ security context, **không bao giờ** lấy từ body hay query của client.
- Cache key phải có tenant.

**Lệnh và log**
- Lệnh có thể bị gửi lại (tạo đơn, nộp bài...) phải có idempotency key hoặc optimistic lock.
- Không log token, mật khẩu hay dữ liệu cá nhân.
- Giữ nguyên định dạng envelope lỗi.

**Flyway**
- File ở `src/main/resources/db/migration/postgres/V{n}__snake_case.sql`.
  - **Xin số version với Lead trước khi tạo** (đang tới V218). Hai người lấy trùng số thì CI đỏ cả hai.
- Migration đã merge **không bao giờ sửa**. Muốn sửa thì viết migration mới tiến tới; CI có gate `FlywayMigrationAppendOnly`.
- Tạo index trên bảng lớn phải dùng `CREATE INDEX CONCURRENTLY` (gate `PostgresOnlineIndex`).
- Bảng mới có `tenant_id` thì phải có policy RLS (gate `TenantRlsMatrix`).

**Contract API**
- REST nằm ở `contracts/openapi/erg-openapi.json` (+ `.sha256`); GraphQL ở `src/main/resources/graphql/schema.graphqls`.
- Đổi API theo trình tự: thêm mới, publish contract, FE sync, FE chuyển sang dùng, deprecate cái cũ, rồi mới xóa.
  - Không xóa hay đổi kiểu field ngay. CI `openapi-contract` chặn breaking change.

**Test**
- `mvn test` chạy unit, architecture và Modulith.
- Class đuôi `IT`, `ITCase` hoặc `IntegrationTest` chạy ở `verify` với Postgres thật (Testcontainers).
- Module mới hoặc tính năng mới phải có test. Nhiều module đang thiếu test, đừng làm mỏng thêm.

**Realtime (chat, game)**
- Dùng nền WebSocket sẵn có (`platform/realtime`).
- Hiện chỉ đúng khi BE chạy 1 instance, và mỗi kết nối theo dõi tối đa 16 kênh. Xem mục chat trong doc phân công.

---

## 5. Nhánh, commit, PR

**Nhánh**
- Không push thẳng `main` ở cả hai repo; mọi thay đổi đi qua PR nhắm vào `main`.
- Tên nhánh: `feat/<module>-<việc>`, `fix/<module>-<việc>`, `chore/...`. Ví dụ: `feat/ams-print-label`.
- Riêng code game đi vào nhánh `claude/game`.

**Thay đổi chạm cả FE lẫn BE**
- Mở 2 PR, ghi link chéo nhau.
- Merge PR BE (contract) trước, PR FE sau.

**Commit**
- Commit nhỏ, viết theo kiểu `feat(ams): ...`, `fix(school): ...`.
- Commit nhờ agent viết thì giữ dòng `Co-Authored-By` agent thêm vào.

**PR**
- Mô tả PR gồm: làm gì, tại sao, đã chạy lệnh kiểm tra nào (dán kết quả), và ảnh chụp nếu có đổi giao diện.
- Gắn reviewer: chủ module bị ảnh hưởng. Chạm `platform/`, auth, ma trận route, theme, `lms.persistence`, `users.persistence` hay Flyway thì gắn thêm Lead.
- Chỉ merge khi CI xanh và có ít nhất 1 approve.

**Không commit:**
- `.env`, `settings.local.json`, `launch.json`
- log, ảnh chụp màn hình rác, thư mục `dist/` hay `target/`

**Deploy**
- Deploy production do Lead làm, dev không deploy.

---

## 6. Checklist trước khi mở PR

### FE

| Lệnh | Ghi chú |
|---|---|
| `bun run typecheck` | `tsc -b` (~2,5 phút). **Không** dùng `tsc --noEmit` ở gốc (không kiểm gì). Kiểm nhanh: `bunx tsc -p tsconfig.app.json --noEmit` |
| `bunx eslint .` | 0 lỗi |
| `bun run verify` | Vòng phụ thuộc, ranh giới thư mục, MUI barrel import, literal endpoint, token thiết kế |
| `bun run contract:check` | Nếu có đụng API |
| `bun run test` | ~5 phút. **Không chạy cùng lúc với `typecheck`** (vitest bị kẹt) |
| `trail check` | So thay đổi với các learnings của team |

Đổi giao diện: mở bằng Claude Browser, chụp màn hình desktop + mobile (375px) và dán vào PR.

### BE

| Lệnh | Ghi chú |
|---|---|
| `./mvnw.cmd verify` | Unit + Modulith + integration (cần Docker) |
| `node scripts/export-openapi-contract.cjs --file contracts/openapi/erg-openapi.json --check` | Khi đổi REST |
| `node scripts/check-graphql-schema.cjs` | Khi đổi GraphQL |
| `node --test scripts/openapi-contract-lib.test.cjs scripts/graphql-schema-contract-lib.test.cjs` | Khi đổi contract |
| `trail check` | |

---

## 7. Những việc CẤM

- Push thẳng `main`, force push nhánh người khác, hoặc merge khi CI đỏ.
- Sửa migration đã merge, hay lấy số Flyway khi chưa xin Lead.
- Sửa tay `src/lib/api/generated/`, `contracts/backend/`, hay file `.sha256`.
- Thêm thư viện UI mới (Tailwind, shadcn, lucide, antd...) hay thêm họ font khác.
- Viết hex màu, `fontSize` hay `fontWeight` số trong code mới.
- Lấy tenant hoặc userId từ client gửi lên.
- Log token, mật khẩu hay PII.
- Commit secret: CI có gitleaks và sẽ chặn, nhưng đừng để tới đó.
- ssh vào production, chạy SQL trên DB prod, hay deploy.
- Sửa code module khác khi chưa báo chủ module.
- Sửa `matching-question.tsx`.
- Tạo tài khoản học sinh có onboarding hoặc bắt đổi mật khẩu. Học sinh chỉ vào cổng học sinh; vào nhầm cổng thì redirect.

---

## 8. Ai giữ cái gì (tóm tắt)

Chi tiết từng thư mục FE/BE xem doc phân công.

| # | Mảng | FE chính | BE chính |
|---|---|---|---|
| 1 | LMS lõi – cổng giáo viên | `features/lms` | `lms` (trừ `lms/classlog`) |
| 2 | Lịch dạy + sổ đầu bài | `features/teaching-calendar`, `features/class-log` | `calendar`, `lms/classlog` |
| 3 | Cổng học sinh + game | `features/elearning`, `features/games`, `app/pages/student` | `elearning` |
| 4 | Soạn đề + ngân hàng câu hỏi | `features/lcms` (quiz editor), `features/question-bank`, `features/quiz-reports` | `lcms` (quiz, question bank) |
| 5 | Nội dung + trường + chương trình | `features/lcms` (admin content/operations, school management) | `school`, `curriculum`, `learningcontent`, `learningstandards`, `learningoutcomes` |
| 6 | Nhân sự, chấm công, phân quyền | `employee-management`, `timekeeping`, `rbac` | `users`, `timekeeping`, `authorization`, `organization` |
| 7 | Thông báo + báo cáo | `notifications`, `notification-campaigns`, `reporting`, `audit` | `notifications`, `reporting`, `audit` |
| 8 | AMS (tài sản) | `features/ams` | `ams` |
| 9 | CRM + module nhỏ | `features/crm`, `integrations` | `crm`, `enterpriseconnectors` |
| 10 | Chat realtime | `features/chat` (mới) | `chat` (mới) + `platform/realtime` |
| L | Lead | `platform/`, `routes/`, `themes/`, `components/erg-mui`, ma trận quyền | `auth`, phần dùng chung, `platform`, Flyway, CI, deploy |

Thư mục không có tên ai: hỏi Lead trước khi sửa.

---

## 9. Ngày đầu tiên

1. Cài môi trường (mục 1), chạy được FE + BE ở local.
2. Cài Claude Code, plugin và trail (mục 2).
3. Đọc `CLAUDE.md` của FE, `CLAUDE.md` + `AGENTS.md` của BE, và mục module của mình trong doc phân công.
4. Hỏi agent: `trail ask "tổng quan module <tên module>"`, rồi đọc các learnings liên quan.
5. Nhận 1 issue nhỏ (sửa bug hoặc thêm test) để quen quy trình PR, trước khi làm tính năng lớn.
