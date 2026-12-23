import ArticleRoundedIcon from "@mui/icons-material/ArticleRounded";
import AccountTreeRoundedIcon from "@mui/icons-material/AccountTreeRounded";
import FolderRoundedIcon from "@mui/icons-material/FolderRounded";
import QuizRoundedIcon from "@mui/icons-material/QuizRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useNavigate } from "@tanstack/react-router";

import { RESOURCES_ENABLED } from "@/components/learning-resources/learning-resource-workspace-labels";
import { ADMIN_CONTENT_SECTIONS, type AdminContentSectionKey } from "../admin-content-route";

const ICONS: Record<AdminContentSectionKey, typeof FolderRoundedIcon> = {
  structure: AccountTreeRoundedIcon,
  resources: FolderRoundedIcon,
  "quiz-bank": QuizRoundedIcon,
  "quiz-editor": ArticleRoundedIcon,
};

const DESCRIPTIONS: Record<AdminContentSectionKey, string> = {
  structure: "Môn học, module, chủ đề, bài học và khung chương trình của từng module.",
  resources: "Tài liệu và bài giảng dùng chung cho các lớp học.",
  "quiz-bank": "Các bài luyện tập và kiểm tra để giáo viên giao cho lớp.",
  "quiz-editor": "Soạn và nhập câu hỏi theo chủ đề, rồi tạo bài tập từ các câu đã chọn.",
};

export function AdminContentOverview() {
  const navigate = useNavigate();

  return (
    <Box sx={{ display: "grid", gap: 2, maxWidth: 1200, mx: "auto", width: "100%" }}>
      <Box>
        <Typography color="text.primary" sx={{ fontSize: { xs: 24, md: 30 }, fontWeight: 600 }}>
          Nội dung
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 0.75, maxWidth: 720 }}>
          Chương trình học, tài liệu và bài tập dùng chung cho mọi trường.
        </Typography>
      </Box>

      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))" } }}>
        {ADMIN_CONTENT_SECTIONS.filter((section) => RESOURCES_ENABLED || section.key !== "resources").map((section) => {
          const Icon = ICONS[section.key];
          return (
            <Card key={section.key} variant="outlined" sx={{ borderRadius: 2, height: "100%" }}>
              <CardContent sx={{ display: "flex", flexDirection: "column", gap: 1.5, height: "100%", p: 2.5 }}>
                <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
                  <Box sx={{ bgcolor: "primary.50", borderRadius: 1.5, color: "primary.main", display: "grid", p: 1, placeItems: "center" }}>
                    <Icon fontSize="small" />
                  </Box>
                  <Typography sx={{ fontSize: 16, fontWeight: 600 }}>{section.label}</Typography>
                </Stack>
                <Typography color="text.secondary" sx={{ flex: 1, fontSize: 13, lineHeight: 1.6 }}>
                  {DESCRIPTIONS[section.key]}
                </Typography>
                <Button
                  onClick={() => void navigate({ href: section.canonicalPath })}
                  sx={{ alignSelf: "flex-start", textTransform: "none" }}
                  variant="outlined"
                >
                  Mở {section.label.toLocaleLowerCase("vi-VN")}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </Box>
    </Box>
  );
}
