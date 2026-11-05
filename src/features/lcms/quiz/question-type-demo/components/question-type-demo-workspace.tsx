import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import { alpha, type Theme } from "@mui/material/styles";
import type { SystemStyleObject } from "@mui/system";
import { useState } from "react";

import { getLmsPortalUrl } from "@/config/portal-urls";
import {
  questionTypeDemos,
  readinessCopy,
  type QuestionTypeDemo,
} from "@/features/lcms/quiz/question-type-demo/data/question-type-demos";
import type { QuestionType } from "@/features/lcms/quiz/quiz-editor/types/quiz-editor-types";
import { QuestionPreview } from "@/features/lcms/quiz/question-type-demo/components/question-type-mocks/question-preview";

const blue = "var(--erg-blue)";
const blueLight = "var(--erg-blue-light)";

const cardSx = { bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: 1, boxShadow: 1 } as const;

// Not SxProps: an array-typed value cannot be nested inside the sx array at the call site.
const readinessSx: Record<QuestionTypeDemo["readiness"], SystemStyleObject<Theme> | ((theme: Theme) => SystemStyleObject<Theme>)> = {
  "player-ready": (theme: Theme) => ({
    bgcolor: alpha(theme.palette.success.main, 0.08),
    borderColor: alpha(theme.palette.success.main, 0.3),
    color: "success.main",
  }),
  "authoring-ready": { bgcolor: blueLight, borderColor: "info.main", color: blue },
  "mock-only": (theme: Theme) => ({
    bgcolor: alpha(theme.palette.warning.main, 0.08),
    borderColor: alpha(theme.palette.warning.main, 0.3),
    color: "warning.main",
  }),
};

const tagSx = { border: 1, borderColor: "transparent", borderRadius: 1, fontWeight: "fontWeightMedium", px: 1.25, py: 0.5 } as const;

const linkButtonSx = {
  alignItems: "center",
  borderRadius: 1,
  display: "inline-flex",
  fontWeight: "fontWeightMedium",
  height: 36,
  px: 2,
  textDecoration: "none",
  transition: "background-color 150ms, border-color 150ms",
} as const;

export function QuestionTypeDemoWorkspace() {
  const [activeKind, setActiveKind] = useState<QuestionType>(questionTypeDemos[0]!.kind);
  const activeDemo = questionTypeDemos.find((demo) => demo.kind === activeKind) ?? questionTypeDemos[0]!;
  const playerReadyCount = questionTypeDemos.filter((demo) => demo.readiness === "player-ready").length;

  return (
    <Box component="main" sx={{ bgcolor: "background.default", color: "text.primary", minHeight: "100svh" }}>
      <Box sx={{ background: blue, height: 6, width: "100%" }} />
      <Box
        component="section"
        sx={{ display: "flex", flexDirection: "column", gap: 2.5, maxWidth: 1280, mx: "auto", px: { xs: 2, sm: 3, lg: 4 }, py: 2.5, width: "100%" }}
      >
        <Box component="header" sx={{ ...cardSx, overflow: "hidden" }}>
          <Box sx={{ display: "grid", gap: 2.5, gridTemplateColumns: { lg: "minmax(0, 1fr) 340px" }, p: 2.5 }}>
            <Box>
              <Typography
                component="div"
                sx={{ alignItems: "center", bgcolor: blueLight, border: 1, borderColor: "info.main", borderRadius: 1, color: blue, display: "inline-flex", fontWeight: "fontWeightMedium", gap: 1, px: 1.25, py: 0.5 }}
                variant="caption"
              >
                ERG quiz type demo
              </Typography>
              <Typography component="h1" sx={{ maxWidth: 768, mt: 1.5 }} variant="h5">
                Mock đủ 14 loại câu hỏi theo bộ tạo quiz
              </Typography>
              <Typography color="text.secondary" sx={{ maxWidth: 672, mt: 1 }} variant="body2">
                Trang này dùng để demo nhanh UI/UX từng dạng câu hỏi trong ảnh: từ trắc nghiệm, nối cặp, kéo thả,
                hotspot đến tự luận. Màu sắc giữ theo tinh thần ERG: sạch, xanh chủ đạo, đỏ nhấn.
              </Typography>
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mt: 2 }}>
                <Link
                  href="#question-preview"
                  sx={{ ...linkButtonSx, bgcolor: blue, boxShadow: 1, color: "common.white", "&:hover": { bgcolor: "var(--erg-blue-hover)" } }}
                  variant="button"
                >
                  Xem demo đang chọn
                </Link>
                <Link
                  href={getLmsPortalUrl()}
                  sx={{ ...linkButtonSx, bgcolor: "background.paper", border: 1, borderColor: "divider", color: blue, "&:hover": { bgcolor: blueLight, borderColor: "info.main" } }}
                  variant="button"
                >
                  Về dashboard
                </Link>
              </Box>
            </Box>

            <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)", lg: "1fr" } }}>
              <MetricCard label="Tổng loại câu hỏi" value={questionTypeDemos.length.toString()} />
              <MetricCard label="Đã có player/engine" value={playerReadyCount.toString()} />
              <MetricCard label="Mock để nối BE sau" value={(questionTypeDemos.length - playerReadyCount).toString()} />
            </Box>
          </Box>
        </Box>

        <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { lg: "420px minmax(0, 1fr)" } }}>
          <Box component="section" sx={{ ...cardSx, p: 2 }}>
            <Box sx={{ alignItems: "center", display: "flex", gap: 1.5, justifyContent: "space-between", pb: 2, px: 0.5 }}>
              <Box>
                <Typography component="h2" variant="subtitle2">Danh sách dạng câu hỏi</Typography>
                <Typography color="text.secondary" sx={{ mt: 0.5 }} variant="body2">Bấm từng card để xem mock tương tác.</Typography>
              </Box>
              <Typography color="text.secondary" component="span" sx={{ ...tagSx, bgcolor: "action.hover" }} variant="caption">
                14 dạng
              </Typography>
            </Box>
            <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", lg: "1fr" } }}>
              {questionTypeDemos.map((demo, index) => (
                <QuestionTypeCard
                  key={demo.kind}
                  demo={demo}
                  index={index}
                  active={demo.kind === activeKind}
                  onSelect={() => setActiveKind(demo.kind)}
                />
              ))}
            </Box>
          </Box>

          <Box component="section" id="question-preview" sx={{ ...cardSx, overflow: "hidden" }}>
            <Box sx={{ bgcolor: "background.paper", borderBottom: 1, borderColor: "divider", p: 2.5 }}>
              <Box sx={{ alignItems: "flex-start", display: "flex", flexWrap: "wrap", gap: 2, justifyContent: "space-between" }}>
                <Box>
                  <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1 }}>
                    <Typography component="span" sx={{ ...tagSx, bgcolor: blueLight, color: blue }} variant="caption">
                      {activeDemo.shortLabel}
                    </Typography>
                    <Typography component="span" sx={[tagSx, readinessSx[activeDemo.readiness]]} variant="caption">
                      {readinessCopy[activeDemo.readiness].label}
                    </Typography>
                  </Box>
                  <Typography component="h2" sx={{ mt: 1.5 }} variant="h6">
                    {activeDemo.label}
                  </Typography>
                  <Typography color="text.secondary" sx={{ maxWidth: 672, mt: 1 }} variant="body2">
                    {activeDemo.description}
                  </Typography>
                </Box>
                <QuestionTypeMiniature kind={activeDemo.kind} active />
              </Box>
            </Box>

            <Box sx={{ bgcolor: "background.default", p: { xs: 2, sm: 3 } }}>
              <Box sx={{ ...cardSx, p: { xs: 2, sm: 3 } }}>
                <Typography sx={{ bgcolor: blue, borderRadius: 1, color: "common.white", mb: 2.5, px: 2, py: 1.5 }} variant="subtitle1">
                  {getPrompt(activeDemo.kind)}
                </Typography>
                <QuestionPreview kind={activeDemo.kind} />
              </Box>
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <Box sx={{ bgcolor: "action.hover", border: 1, borderColor: "divider", borderRadius: 1, p: 2 }}>
      <Typography variant="subtitle1">{value}</Typography>
      <Typography color="text.secondary" sx={{ mt: 0.5 }} variant="body2">{label}</Typography>
    </Box>
  );
}

function QuestionTypeCard({
  demo,
  index,
  active,
  onSelect,
}: {
  demo: QuestionTypeDemo;
  index: number;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <ButtonBase
      type="button"
      onClick={onSelect}
      sx={{
        alignItems: "center",
        bgcolor: "background.paper",
        border: 1,
        borderColor: active ? "info.main" : "divider",
        borderRadius: 1,
        boxShadow: active ? 1 : 0,
        display: "flex",
        gap: 1.5,
        justifyContent: "flex-start",
        p: 1.5,
        textAlign: "left",
        transition: "background-color 150ms, border-color 150ms",
        width: "100%",
        "&:hover": active ? undefined : { bgcolor: blueLight, borderColor: "info.main" },
        "&:focus-visible": { outline: "2px solid var(--erg-blue-ring)" },
      }}
    >
      <Typography
        component="span"
        sx={{ bgcolor: "action.hover", borderRadius: 1, color: blue, display: "grid", flexShrink: 0, fontWeight: "fontWeightMedium", height: 36, placeItems: "center", width: 36 }}
        variant="body2"
      >
        {index + 1}
      </Typography>
      <QuestionTypeMiniature kind={demo.kind} />
      <Box component="span" sx={{ flex: 1, minWidth: 0 }}>
        <Typography component="span" noWrap sx={{ display: "block" }} variant="subtitle2">{demo.label}</Typography>
        <Typography color="text.secondary" component="span" noWrap sx={{ display: "block", mt: 0.25 }} variant="caption">{demo.description}</Typography>
      </Box>
    </ButtonBase>
  );
}

const miniLine = (active: boolean) => ({ bgcolor: active ? "info.main" : "divider", borderRadius: 0.5, flex: 1, height: 4 });
const miniRow = { alignItems: "center", display: "flex", gap: 0.5 } as const;

function QuestionTypeMiniature({ kind, active = false }: { kind: QuestionType; active?: boolean }) {
  const line = miniLine(active);
  const control = (dashed = false) => ({
    bgcolor: active ? blueLight : "background.paper",
    border: 1,
    borderColor: active ? blue : "divider",
    borderStyle: dashed ? "dashed" : "solid",
    borderRadius: 0.5,
  });
  const index = (n: number) => (
    <Typography color={blue} component="span" sx={{ lineHeight: 1 }} variant="caption">{n}</Typography>
  );

  return (
    <Box component="span" sx={{ bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: 1, boxShadow: 1, display: "grid", flexShrink: 0, height: 56, placeItems: "center", width: 64 }}>
      <Box component="span" sx={{ bgcolor: "action.hover", border: 1, borderColor: "divider", borderRadius: 0.5, display: "flex", flexDirection: "column", gap: 0.5, height: 40, p: 0.75, width: 48 }}>
        <Box component="span" sx={{ bgcolor: "info.main", borderRadius: 0.5, height: 4 }} />
        {kind === "matching" || kind === "sequence" ? (
          <>
            <Box component="span" sx={miniRow}>{index(1)}<Box component="span" sx={line} /></Box>
            <Box component="span" sx={miniRow}>{index(2)}<Box component="span" sx={line} /></Box>
          </>
        ) : kind === "hotspot" ? (
          <Box component="span" sx={{ bgcolor: blueLight, borderRadius: 0.5, height: 24, mt: 0.25, position: "relative" }}>
            <Box component="span" sx={{ border: 1, borderColor: blue, borderRadius: 1, height: 12, left: 20, position: "absolute", top: 8, width: 12 }} />
          </Box>
        ) : kind === "drag-and-drop" || kind === "drag-the-words" ? (
          <Box component="span" sx={{ display: "grid", gap: 0.25, gridTemplateColumns: "repeat(3, 1fr)", mt: 0.5 }}>
            <Box component="span" sx={{ ...control(), height: 8 }} />
            <Box component="span" sx={{ ...control(), height: 8 }} />
            <Box component="span" sx={{ ...control(true), height: 8 }} />
          </Box>
        ) : (
          <>
            <Box component="span" sx={miniRow}><Box component="span" sx={{ ...control(), borderRadius: 1, height: 8, width: 8 }} /><Box component="span" sx={line} /></Box>
            <Box component="span" sx={miniRow}><Box component="span" sx={{ ...control(), borderRadius: 1, height: 8, width: 8 }} /><Box component="span" sx={line} /></Box>
          </>
        )}
      </Box>
    </Box>
  );
}

function getPrompt(kind: QuestionType) {
  const prompts: Record<QuestionType, string> = {
    "multiple-choice": "Bạn không thể gửi tập tin nào sau đây qua một nhà cung cấp email tiêu chuẩn?",
    "multiple-response": "Chọn các hành động giúp bài nộp trực tuyến rõ ràng và dễ chấm hơn.",
    "true-false": "Bật xác thực hai lớp giúp tài khoản học tập an toàn hơn.",
    "short-answer": "Tên định dạng file thường dùng để nộp bài đọc được trên nhiều máy là gì?",
    numeric: "Một tài liệu có giới hạn tối đa bao nhiêu trang?",
    sequence: "Sắp xếp quy trình học tập online theo thứ tự hợp lý.",
    matching: "Ghép các bước trong chu trình quản lý dự án với mô tả của nó.",
    "fill-in-the-blanks": "Điền từ còn thiếu vào câu sau.",
    "select-from-lists": "Với mỗi tình huống, chọn Có nếu nên làm hoặc Không nếu không nên làm.",
    "drag-the-words": "Bấm từ trong ngân hàng để đưa vào đúng chỗ trống.",
    hotspot: "Bấm vào vùng thông tin phiên bản trong màn hình minh họa.",
    "drag-and-drop": "Phân loại các món vào nhóm phù hợp.",
    "likert-scale": "Đánh giá mức độ đồng ý của em sau bài học.",
    essay: "Viết ngắn cách em sẽ giải thích chủ đề này cho bạn cùng lớp.",
  };

  return prompts[kind];
}
