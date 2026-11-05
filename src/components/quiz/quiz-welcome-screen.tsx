import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import DescriptionIcon from "@mui/icons-material/Description";
import EditIcon from "@mui/icons-material/Edit";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import GpsFixedIcon from "@mui/icons-material/GpsFixed";
import LayersIcon from "@mui/icons-material/Layers";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import PersonIcon from "@mui/icons-material/Person";
import SchoolIcon from "@mui/icons-material/School";
import ScheduleIcon from "@mui/icons-material/Schedule";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { alpha, type SxProps, type Theme } from "@mui/material/styles";
import type { CSSProperties, ReactNode } from "react";

import type { Question, Quiz } from "@/domain/quiz/types";

export type QuizWelcomeMeta = {
  authorName?: string;
  subjectLabel?: string;
  reviewContent?: string;
  courseLabel?: string;
  focusNote?: string;
  dueLabel?: string;
  audienceLabel?: string;
  estimatedMinutes?: number;
  learningOutcomes?: string[];
  topics?: string[];
};

type QuizWelcomeScreenProps = {
  quiz: Quiz;
  questions: Question[];
  answeredCount: number;
  restoredDraft: boolean;
  isTrainingMode: boolean;
  isTestingMode: boolean;
  playerCardStyle: CSSProperties;
  canvasStyle: CSSProperties;
  modeBadgeStyle: CSSProperties;
  accentButtonStyle: CSSProperties;
  welcomeMeta?: QuizWelcomeMeta;
  onStart: () => void;
};

const ERG_LOGO_URL = "https://media.erg.edu.vn/logo/erg.png";

const NAVY = "#000088";
const RED = "#e82828";
const DARK_RED = "#b91c1c";
const SLATE = "#637381";
const MUTED = "#5d6683";
const BODY = "#40516A";
const GREEN = "#118D57";
const GREEN_DOT = "#22C55E";
const AMBER = "#FFAB00";
const AMBER_ICON = "#B76E00";
const AMBER_TITLE = "#8A4B00";
const AMBER_TEXT = "#9A6B18";
const GREY_LABEL = "#6b7280";

const navy = (opacity: number) => alpha(NAVY, opacity);
const red = (opacity: number) => alpha(RED, opacity);
const white = (opacity: number) => `rgba(255,255,255,${opacity})`;

const fill = { inset: 0, position: "absolute", pointerEvents: "none" } as const;
const eyebrowSx = { fontWeight: "fontWeightBold", textTransform: "uppercase", typography: "caption" } as const;
const iconSx = { height: 14, width: 14 } as const;
const pillSx = {
  alignItems: "center",
  backdropFilter: "blur(24px)",
  borderRadius: 2,
  boxShadow: 1,
  display: "inline-flex",
  fontWeight: "fontWeightBold",
  gap: 1,
  px: 1.5,
  py: 0.75,
  typography: "caption",
} as const;
const infoCardSx = {
  backdropFilter: "blur(24px)",
  border: `1px solid ${navy(0.1)}`,
  borderRadius: "16px",
  boxShadow: `0 16px 34px ${navy(0.06)}`,
  p: 2,
} as const;
const glassSx = { border: `1px solid ${white(0.18)}`, boxShadow: `inset 0 1px 0 ${white(0.16)}` } as const;

export function QuizWelcomeScreen({
  quiz,
  questions,
  answeredCount,
  restoredDraft,
  isTrainingMode,
  isTestingMode,
  playerCardStyle,
  canvasStyle,
  modeBadgeStyle,
  accentButtonStyle,
  welcomeMeta,
  onStart,
}: QuizWelcomeScreenProps) {
  const progressPercent = Math.round((answeredCount / Math.max(questions.length, 1)) * 100);
  const remainingCount = Math.max(questions.length - answeredCount, 0);
  const authorName = welcomeMeta?.authorName?.trim() || "Đội ngũ ERG";
  const subjectLabel = welcomeMeta?.subjectLabel?.trim() || quiz.subtitle;
  const reviewContent = welcomeMeta?.reviewContent?.trim() || quiz.description;
  const courseLabel = welcomeMeta?.courseLabel?.trim() || quiz.title;
  const focusNote =
    welcomeMeta?.focusNote?.trim() ||
    (isTrainingMode
      ? "Luyện chắc từng dạng câu hỏi, lưu tiến độ và rà soát trước khi nộp."
      : "Hoàn thành bài làm trong một lượt, kiểm tra kỹ trước khi nộp.");
  const estimatedMinutes = welcomeMeta?.estimatedMinutes ?? Math.max(8, questions.length * (isTestingMode ? 2 : 1));
  const topics = (welcomeMeta?.topics?.filter(Boolean) ?? quiz.sections.map((section) => section.title).filter(Boolean)).slice(0, 4);
  const learningOutcomes = (
    welcomeMeta?.learningOutcomes?.filter(Boolean) ?? [
      "Nắm lại kiến thức trọng tâm của bài học",
      "Luyện thao tác trả lời trên hệ thống",
      "Rà soát tiến độ trước khi nộp bài",
    ]
  ).slice(0, 3);
  const authorInitial = authorName.charAt(0).toUpperCase();

  return (
    <Box
      component="section"
      sx={{
        border: "1px solid",
        borderRadius: "16px",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        p: 1,
        position: "relative",
        height: { lg: "calc(100vh - 3.75rem)" },
      }}
      style={{
        ...playerCardStyle,
        background:
          "linear-gradient(180deg, rgba(255,255,255,0.72), rgba(255,255,255,0.52)), radial-gradient(120% 88% at 0% 0%, rgba(0,0,136,0.10) 0%, rgba(0,0,136,0.035) 32%, transparent 62%), radial-gradient(86% 70% at 96% 12%, rgba(232,40,40,0.09) 0%, rgba(232,40,40,0.025) 34%, transparent 64%)",
        borderColor: "rgba(0,0,136,0.10)",
        boxShadow: "0 24px 70px rgba(0,0,136,0.08)",
      }}
    >
      <Box sx={{ ...fill, height: 96, bottom: "auto", background: `linear-gradient(180deg, ${navy(0.07)}, ${navy(0)})` }} />

      <Box sx={{ alignItems: "center", color: "text.secondary", display: "flex", gap: 1, justifyContent: "space-between", minHeight: 32, pb: 1, position: "relative", px: 1.5, typography: "caption" }}>
        <Box component="span" sx={{ alignItems: "center", color: NAVY, display: "inline-flex", fontWeight: "fontWeightBold", gap: 1 }}>
          <MenuBookIcon sx={{ color: RED, ...iconSx, height: 16, width: 16 }} />
          Màn chào bài làm
        </Box>
        <Box component="span" sx={{ ...pillSx, bgcolor: alpha(GREEN_DOT, 0.12), border: `1px solid ${alpha(GREEN_DOT, 0.16)}`, color: GREEN, py: 0.5 }}>
          <Box component="span" sx={{ bgcolor: GREEN_DOT, borderRadius: "50%", height: 6, width: 6 }} />
          {isTrainingMode ? "Luyện tập" : "Kiểm tra"}
        </Box>
      </Box>

      <Box
        sx={{ border: "1px solid", borderRadius: "16px", flex: 1, minHeight: 0, overflow: "hidden", position: "relative" }}
        style={{
          ...canvasStyle,
          background:
            "linear-gradient(135deg, rgba(255,255,255,0.86) 0%, rgba(255,255,255,0.68) 48%, rgba(246,247,255,0.58) 100%), radial-gradient(90% 80% at 14% 18%, rgba(0,0,136,0.08) 0%, transparent 58%), radial-gradient(80% 70% at 86% 18%, rgba(232,40,40,0.075) 0%, transparent 58%)",
          borderColor: "rgba(0,0,136,0.10)",
          boxShadow: "inset 0 1px 0 rgba(255,255,255,0.84)",
        }}
      >
        <Box component="img" src={ERG_LOGO_URL} alt="" aria-hidden="true" sx={{ ...fill, height: "auto", inset: "28px 28px auto auto", opacity: 0.08, width: 128 }} />
        <Box sx={{ ...fill, background: `linear-gradient(90deg, transparent 0%, ${white(0.68)} 46%, ${white(0.12)} 62%, transparent 100%)` }} />

        <Box
          sx={{
            display: "grid",
            gap: 3,
            gridTemplateColumns: { lg: "minmax(390px,1fr) minmax(340px,0.82fr)" },
            height: "100%",
            overflow: "auto",
            p: { xs: 2.5, sm: 3.5 },
            position: "relative",
          }}
        >
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2, justifyContent: "center", pl: { lg: 1 } }}>
            <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1 }}>
              <Box component="span" sx={{ ...pillSx, bgcolor: white(0.62), border: `1px solid ${navy(0.12)}`, color: NAVY }}>
                <AutoAwesomeIcon sx={iconSx} />
                {subjectLabel}
              </Box>
              <Box component="span" sx={{ ...pillSx, bgcolor: white(0.58), border: `1px solid ${red(0.12)}`, color: MUTED }}>
                <LayersIcon sx={{ color: RED, ...iconSx }} />
                {questions.length} câu hỏi
              </Box>
              <Box component="span" sx={{ ...pillSx, bgcolor: white(0.58), border: `1px solid ${navy(0.1)}`, color: MUTED }}>
                <ScheduleIcon sx={{ color: NAVY, ...iconSx }} />
                Khoảng {estimatedMinutes} phút
              </Box>
            </Box>

            <Box sx={{ display: "grid", gap: 1.5 }}>
              <Box
                sx={{
                  ...eyebrowSx,
                  alignItems: "center",
                  bgcolor: red(0.08),
                  border: `1px solid ${red(0.16)}`,
                  borderRadius: 9999,
                  color: DARK_RED,
                  display: "inline-flex",
                  gap: 1,
                  px: 1.5,
                  py: 0.5,
                  width: "fit-content",
                }}
              >
                <SchoolIcon sx={iconSx} />
                {courseLabel}
              </Box>
              <Box component="h1" sx={{ color: NAVY, fontWeight: "fontWeightBold", lineHeight: 1.25, m: 0, maxWidth: 760, typography: { xs: "h4", sm: "h3" } }}>
                {quiz.title}
              </Box>
              <Box component="p" sx={{ color: BODY, fontWeight: "fontWeightBold", lineHeight: 1.75, m: 0, maxWidth: 700, typography: "body2" }}>
                {focusNote}
              </Box>
            </Box>

            <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { sm: "1fr 1.25fr" }, maxWidth: 790 }}>
              <Box sx={{ ...infoCardSx, bgcolor: white(0.66) }}>
                <Box sx={{ alignItems: "center", display: "flex", gap: 1.5, mb: 1.5 }}>
                  <Box
                    component="span"
                    sx={{
                      bgcolor: NAVY,
                      borderRadius: "16px",
                      boxShadow: `0 12px 24px ${navy(0.18)}`,
                      color: "common.white",
                      display: "grid",
                      flex: "none",
                      fontWeight: "fontWeightBold",
                      height: 44,
                      placeItems: "center",
                      typography: "body2",
                      width: 44,
                    }}
                  >
                    {authorInitial}
                  </Box>
                  <Box sx={{ minWidth: 0 }}>
                    <Box sx={{ ...eyebrowSx, color: SLATE }}>Tác giả / giáo viên</Box>
                    <Box sx={{ color: NAVY, fontWeight: "fontWeightBold", overflow: "hidden", textOverflow: "ellipsis", typography: "body1", whiteSpace: "nowrap" }}>{authorName}</Box>
                  </Box>
                </Box>
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                  <Box component="span" sx={{ alignItems: "center", bgcolor: navy(0.07), borderRadius: 2, color: NAVY, display: "inline-flex", fontWeight: "fontWeightBold", gap: 0.75, px: 1.25, py: 0.5, typography: "caption" }}>
                    <PersonIcon sx={iconSx} />
                    {welcomeMeta?.audienceLabel || "Học viên ERG"}
                  </Box>
                  {welcomeMeta?.dueLabel ? (
                    <Box component="span" sx={{ alignItems: "center", bgcolor: red(0.08), borderRadius: 2, color: DARK_RED, display: "inline-flex", fontWeight: "fontWeightBold", gap: 0.75, px: 1.25, py: 0.5, typography: "caption" }}>
                      <ScheduleIcon sx={iconSx} />
                      {welcomeMeta.dueLabel}
                    </Box>
                  ) : null}
                </Box>
              </Box>

              <Box sx={{ ...infoCardSx, bgcolor: white(0.66) }}>
                <Box sx={{ ...eyebrowSx, alignItems: "center", color: SLATE, display: "flex", gap: 1, mb: 1 }}>
                  <DescriptionIcon sx={{ color: RED, ...iconSx }} />
                  Nội dung ôn tập
                </Box>
                <Box component="p" sx={{ color: BODY, display: "-webkit-box", fontWeight: "fontWeightBold", lineHeight: 1.5, m: 0, overflow: "hidden", typography: "body2", WebkitBoxOrient: "vertical", WebkitLineClamp: 3 }}>{reviewContent}</Box>
              </Box>
            </Box>

            <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { sm: "repeat(3, minmax(0, 1fr))" }, maxWidth: 790 }}>
              <IntroMetric icon={<EmojiEventsIcon fontSize="small" />} label="Tiến độ" value={`${answeredCount}/${questions.length}`} />
              <IntroMetric icon={<ScheduleIcon fontSize="small" />} label="Chế độ" value={isTrainingMode ? "Luyện tập" : "Kiểm tra"} />
              <IntroMetric icon={<MenuBookIcon fontSize="small" />} label="Phiên bản" value={`v${quiz.version}`} />
            </Box>

            {restoredDraft ? (
              <Box sx={{ bgcolor: "rgba(255,248,225,0.92)", border: `1px solid ${alpha(AMBER, 0.32)}`, borderRadius: 1.5, boxShadow: "0 14px 34px rgba(176,111,0,0.08)", maxWidth: 790, overflow: "hidden" }}>
                <Box sx={{ alignItems: "center", display: "flex", gap: 1.5, px: 2, py: 1.5 }}>
                  <Box component="span" sx={{ bgcolor: alpha(AMBER, 0.16), borderRadius: 2, color: AMBER_ICON, display: "grid", flex: "none", height: 36, placeItems: "center", width: 36 }}>
                    <ScheduleIcon fontSize="small" />
                  </Box>
                  <Box sx={{ minWidth: 0 }}>
                    <Box sx={{ color: AMBER_TITLE, fontWeight: "fontWeightBold", typography: "body2" }}>
                      Đã khôi phục bản nháp: {answeredCount}/{questions.length} câu đã trả lời
                    </Box>
                    <Box sx={{ color: AMBER_TEXT, fontWeight: "fontWeightMedium", typography: "caption" }}>
                      Tiếp tục để giữ mạch làm bài từ thiết bị này.
                    </Box>
                  </Box>
                </Box>
                <Box sx={{ bgcolor: alpha(AMBER, 0.14), height: 4 }}>
                  <Box sx={{ bgcolor: AMBER, borderRadius: "0 9999px 9999px 0", height: "100%" }} style={{ width: `${Math.max(4, progressPercent)}%` }} />
                </Box>
              </Box>
            ) : null}
          </Box>

          <Box
            sx={{ borderRadius: "16px", boxShadow: `0 24px 70px ${navy(0.22)}`, color: "common.white", minHeight: 430, overflow: "hidden", p: 2.5, position: "relative" }}
            style={{ background: "linear-gradient(145deg, rgba(0,0,136,0.90) 0%, rgba(0,0,136,0.98) 48%, rgba(5,11,84,1) 100%)" }}
          >
            <Box
              sx={fill}
              style={{
                background:
                  "linear-gradient(120deg, rgba(255,255,255,0.16), rgba(255,255,255,0.03) 34%, transparent 48%), radial-gradient(70% 55% at 100% 0%, rgba(232,40,40,0.30), transparent 54%), repeating-linear-gradient(90deg, rgba(255,255,255,0.08) 0 1px, transparent 1px 48px), repeating-linear-gradient(0deg, rgba(255,255,255,0.045) 0 1px, transparent 1px 48px)",
              }}
            />
            <Box component="img" src={ERG_LOGO_URL} alt="" aria-hidden="true" sx={{ ...fill, height: "auto", inset: "20px 20px auto auto", opacity: 0.2, width: 116 }} />
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5, height: "100%", position: "relative", zIndex: 10 }}>
              <Box sx={{ alignItems: "flex-start", display: "flex", gap: 2, justifyContent: "space-between" }}>
                <Box sx={{ backdropFilter: "blur(8px)", bgcolor: white(0.92), border: `1px solid ${white(0.24)}`, borderRadius: "16px", boxShadow: "0 18px 40px rgba(0,0,0,0.16)", p: 2 }}>
                  <Box component="span" sx={{ color: NAVY, fontWeight: "fontWeightBold", typography: "caption" }}>
                    {isTrainingMode ? "LUYỆN TẬP" : "KIỂM TRA"}
                  </Box>
                  <Box component="strong" sx={{ color: RED, display: "block", fontWeight: "fontWeightBold", lineHeight: 1.25, mt: 0.5, typography: "h5" }}>
                    {isTrainingMode ? "Học chắc từng bước" : "Sẵn sàng đánh giá"}
                  </Box>
                  <Box component="span" sx={{ color: SLATE, display: "block", fontWeight: "fontWeightBold", mt: 1, typography: "body2" }}>Phiên bản {quiz.version}</Box>
                </Box>
                <Box sx={{ backdropFilter: "blur(8px)", bgcolor: red(0.2), border: `1px solid ${white(0.2)}`, borderRadius: "16px", boxShadow: `inset 0 1px 0 ${white(0.28)}`, display: "grid", height: 48, placeItems: "center", width: 48 }}>
                  <AutoAwesomeIcon sx={{ color: "common.white", height: 20, width: 20 }} />
                </Box>
              </Box>

              <Box sx={{ ...glassSx, backdropFilter: "blur(8px)", bgcolor: white(0.12), borderRadius: "16px", p: 2 }}>
                <Box sx={{ color: white(0.92), display: "flex", fontWeight: "fontWeightBold", justifyContent: "space-between", mb: 1.5, typography: "body2" }}>
                  <span>Tiến độ phiên học</span>
                  <span>{progressPercent}%</span>
                </Box>
                <Box sx={{ bgcolor: white(0.18), borderRadius: 9999, height: 8, overflow: "hidden" }}>
                  <Box sx={{ bgcolor: "common.white", borderRadius: 9999, boxShadow: `0 0 20px ${white(0.65)}`, height: "100%" }} style={{ width: `${Math.max(5, progressPercent)}%` }} />
                </Box>
                <Box sx={{ display: "grid", gap: 1, gridTemplateColumns: "repeat(3, minmax(0, 1fr))", mt: 1.5 }}>
                  <CoverStat label="Đã làm" value={`${answeredCount}`} />
                  <CoverStat label="Còn lại" value={`${remainingCount}`} />
                  <CoverStat label="Tổng" value={`${questions.length}`} />
                </Box>
              </Box>

              <Box sx={{ display: "grid", gap: 1.5 }}>
                <Box sx={{ alignItems: "center", color: "common.white", display: "flex", fontWeight: "fontWeightBold", gap: 1, typography: "body2" }}>
                  <GpsFixedIcon sx={{ color: white(0.82), height: 16, width: 16 }} />
                  Mục tiêu ôn tập
                </Box>
                <Box sx={{ display: "grid", gap: 1 }}>
                  {learningOutcomes.map((item) => (
                    <Box key={item} sx={{ alignItems: "flex-start", bgcolor: white(0.1), border: `1px solid ${white(0.14)}`, borderRadius: 1.5, color: white(0.86), display: "flex", fontWeight: "fontWeightBold", gap: 1, px: 1.5, py: 1, typography: "body2" }}>
                      <Box component="span" sx={{ bgcolor: RED, borderRadius: "50%", flex: "none", height: 6, mt: 0.5, width: 6 }} />
                      <span>{item}</span>
                    </Box>
                  ))}
                </Box>
              </Box>

              <Box sx={{ display: "grid", gap: 2, mt: "auto" }}>
                {topics.length > 0 ? (
                  <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                    {topics.map((topic) => (
                      <Box key={topic} component="span" sx={{ alignItems: "center", bgcolor: white(0.1), border: `1px solid ${white(0.16)}`, borderRadius: 2, color: white(0.82), display: "inline-flex", fontWeight: "fontWeightBold", px: 1.25, py: 0.5, typography: "caption" }}>
                        {topic}
                      </Box>
                    ))}
                  </Box>
                ) : null}
                <Box sx={{ alignItems: "center", borderTop: `1px solid ${white(0.24)}`, color: "common.white", display: "flex", fontWeight: "fontWeightBold", justifyContent: "space-between", pt: 2, typography: "body2" }}>
                  <span>{questions.length} câu hỏi</span>
                  <span>{isTestingMode ? "Chấm điểm cuối bài" : "Luyện theo tiến độ"}</span>
                </Box>
              </Box>
            </Box>
          </Box>
        </Box>
      </Box>

      <Box sx={{ alignItems: "center", display: "flex", gap: 1, justifyContent: "space-between", minHeight: 40, position: "relative", pt: 1, px: 1 }}>
        <Box component="span" sx={{ color: SLATE, display: "-webkit-box", fontWeight: "fontWeightMedium", overflow: "hidden", typography: "caption", WebkitBoxOrient: "vertical", WebkitLineClamp: 1 }}>
          {isTrainingMode ? "Luyện tập: câu trả lời được lưu trên thiết bị cho đến khi nộp bài." : "Kiểm tra: hoàn tất rồi nộp để chấm điểm."}
        </Box>
        <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1, ml: "auto" }}>
          <Box component="span" sx={{ alignItems: "center", borderRadius: 2, display: { xs: "none", sm: "inline-flex" }, fontWeight: "fontWeightBold", px: 1.5, py: 0.75, typography: "caption" }} style={modeBadgeStyle}>
            {isTrainingMode ? "Chế độ luyện tập" : "Chế độ kiểm tra"}
          </Box>
          <Button
            variant="contained"
            onClick={onStart}
            startIcon={<EditIcon fontSize="small" />}
            sx={{
              bgcolor: accentButtonStyle.backgroundColor,
              borderRadius: 9999,
              boxShadow: accentButtonStyle.boxShadow,
              color: "common.white",
              fontWeight: "fontWeightBold",
              minHeight: 36,
              minWidth: 128,
              px: 2.5,
              typography: "caption",
              whiteSpace: "nowrap",
              "&:hover": { bgcolor: accentButtonStyle.backgroundColor, boxShadow: `0 16px 30px ${navy(0.22)}`, transform: "translateY(-2px)" },
            }}
          >
            {restoredDraft ? "TIẾP TỤC" : "BẮT ĐẦU"}
          </Button>
        </Box>
      </Box>
    </Box>
  );
}

function IntroMetric({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  const iconBox: SxProps<Theme> = {
    bgcolor: navy(0.07),
    border: `1px solid ${red(0.1)}`,
    borderRadius: 1.5,
    color: NAVY,
    display: "inline-grid",
    height: 36,
    mb: 1.5,
    placeItems: "center",
    width: 36,
  };
  return (
    <Box sx={{ ...infoCardSx, bgcolor: white(0.58) }}>
      <Box sx={iconBox}>{icon}</Box>
      <Box sx={{ ...eyebrowSx, color: GREY_LABEL }}>{label}</Box>
      <Box sx={{ color: NAVY, fontWeight: "fontWeightBold", mt: 0.5, typography: "h6" }}>{value}</Box>
    </Box>
  );
}

function CoverStat({ label, value }: { label: string; value: string }) {
  return (
    <Box sx={{ ...glassSx, backdropFilter: "blur(8px)", bgcolor: white(0.1), borderRadius: 1.5, px: 1.5, py: 1.5, textAlign: "center" }}>
      <Box sx={{ color: white(0.7), fontWeight: "fontWeightBold", typography: "caption" }}>{label}</Box>
      <Box sx={{ color: "common.white", fontWeight: "fontWeightBold", mt: 0.5, typography: "h6" }}>{value}</Box>
    </Box>
  );
}
