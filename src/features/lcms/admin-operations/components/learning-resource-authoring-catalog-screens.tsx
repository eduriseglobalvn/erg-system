import { useMemo, useState } from "react";
import ArrowUpRight from "@mui/icons-material/NorthEast";
import BookOpen from "@mui/icons-material/AutoStories";
import ChevronRight from "@mui/icons-material/ChevronRight";
import LibraryBig from "@mui/icons-material/LocalLibrary";
import LinkIcon from "@mui/icons-material/Link";
import ListTree from "@mui/icons-material/AccountTree";
import Pencil from "@mui/icons-material/Edit";
import Plus from "@mui/icons-material/Add";
import Settings2 from "@mui/icons-material/Tune";
import Trash2 from "@mui/icons-material/DeleteOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { alpha } from "@mui/material/styles";

import { AppSelect } from "@/components/erg-mui/app-select";
import { ErgEmptyState } from "@/components/erg-mui";
import type { LearningResourceResourceCard } from "@/features/lms/learning-resources/api/learning-resource-authoring-api";
import { ContentLifecycleControls, lifecycleResourceKindForTaxonomyKind, lifecycleStateFromStatus } from "@/features/lcms/content-lifecycle";
import type { QuestionBankQuestion, QuizBankItem } from "@/features/question-bank/types/question-bank-types";
import {
  AuthoringCardDescription,
  AuthoringCardHeader,
  AuthoringCardTitle,
  InfoRow,
  PublishCard,
  PublishStep,
  SearchInput,
} from "@/features/lcms/admin-operations/components/learning-resource-authoring-fields";
import { summarizeLearningResourcePublishReadiness } from "@/features/lcms/admin-operations/components/learning-resource-authoring-screen-model";
import { getPublishStatusLabel } from "@/features/lcms/admin-operations/components/learning-resource-authoring-utils";
import type { StudioSubject } from "@/features/lcms/admin-operations/types/learning-resource-authoring";
import { resolveResourceCurriculumLocation } from "@/features/lcms/admin-operations/utils/learning-resource-curriculum-view-model";

const SUBJECT_GRID_COLUMNS = "minmax(0, 1fr) repeat(4, 120px)";
const HEADER_ROW_SX = { alignItems: "center", display: "flex", flexDirection: { xs: "column", md: "row" }, gap: 1.5, justifyContent: { md: "space-between" } } as const;

export function SubjectsScreen({
  subjects,
  query,
  onQueryChange,
  selectedSubject,
  onSelectSubject,
  onCreateSubject,
  onOpenStructure,
  onEditSubject,
  onDeleteSubject,
  onLifecycleTransitioned,
}: {
  subjects: StudioSubject[];
  query: string;
  onQueryChange: (value: string) => void;
  selectedSubject?: StudioSubject;
  onSelectSubject: (id: string) => void;
  onCreateSubject: () => void;
  onOpenStructure: () => void;
  onEditSubject: (subject: StudioSubject) => void;
  onDeleteSubject: (subject: StudioSubject) => void;
  onLifecycleTransitioned?: () => void | Promise<void>;
}) {
  return (
    <Box sx={{ display: "grid", gap: 2.5, gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 1fr) 360px" }, height: "100%", minHeight: 0 }}>
      <Card sx={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
        <AuthoringCardHeader>
          <Box sx={{ ...HEADER_ROW_SX, alignItems: { md: "center" } }}>
            <Box>
              <AuthoringCardTitle>Danh sách môn học</AuthoringCardTitle>
              <AuthoringCardDescription>Mỗi môn có thể có nhiều level, chủ đề và học liệu khác nhau.</AuthoringCardDescription>
            </Box>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, justifyContent: "flex-end" }}>
              <Button
                type="button"
                variant="outlined"
                onClick={onOpenStructure}
                startIcon={<LibraryBig fontSize="small" />}
                title="Mở cấu trúc để chọn chủ đề và tạo tài nguyên"
              >
                Tạo tài nguyên
              </Button>
              <Button type="button" variant="contained" onClick={onCreateSubject} startIcon={<Plus fontSize="small" />}>
                Tạo môn học
              </Button>
            </Box>
          </Box>
          <SearchInput value={query} onChange={onQueryChange} placeholder="Tìm môn học, chương trình, bộ sách" />
        </AuthoringCardHeader>
        <CardContent sx={{ display: "flex", flex: 1, flexDirection: "column", minHeight: 0 }}>
          <Box sx={{ border: 1, borderColor: "divider", borderRadius: 2, flex: 1, minHeight: 0, overflowY: "auto", scrollbarGutter: "stable" }}>
            <Box
              sx={{ bgcolor: "background.default", display: "grid", gridTemplateColumns: SUBJECT_GRID_COLUMNS, position: "sticky", px: 2, py: 1.5, top: 0, typography: "caption", fontWeight: "fontWeightMedium", zIndex: 10 }}
            >
              <span>Môn học</span><span>Level</span><span>Tài liệu</span><span>Trạng thái</span><Box component="span" sx={{ textAlign: "right" }}>Thao tác</Box>
            </Box>
            {subjects.map((subject) => (
              <Box
                key={subject.id}
                onClick={() => onSelectSubject(subject.id)}
                sx={{
                  alignItems: "center",
                  bgcolor: selectedSubject?.id === subject.id ? (theme) => alpha(theme.palette.primary.main, 0.08) : "background.paper",
                  borderTop: 1,
                  borderColor: "divider",
                  cursor: "pointer",
                  display: "grid",
                  gap: 1.5,
                  gridTemplateColumns: SUBJECT_GRID_COLUMNS,
                  px: 2,
                  py: 2,
                  textAlign: "left",
                  width: "100%",
                  "&:hover": { bgcolor: "action.hover" },
                }}
              >
                <Box component="span" sx={{ minWidth: 0 }}>
                  <Typography component="span" noWrap sx={{ display: "block", fontWeight: "fontWeightMedium" }} variant="body1">{subject.label}</Typography>
                  <Typography color="text.secondary" component="span" noWrap sx={{ display: "block", mt: 0.5 }} variant="body2">{subject.description || "Chưa có mô tả."}</Typography>
                </Box>
                <Typography component="span" sx={{ fontWeight: "fontWeightMedium" }} variant="body2">{subject.groupCount}</Typography>
                <Typography component="span" sx={{ fontWeight: "fontWeightMedium" }} variant="body2">{subject.resourceCount}</Typography>
                <span><Chip label={getPublishStatusLabel(subject.status)} size="small" variant={subject.status === "ACTIVE" || subject.status === "active" ? "filled" : "outlined"} color={subject.status === "ACTIVE" || subject.status === "active" ? "success" : "default"} /></span>
                <Box component="span" sx={{ display: "flex", gap: 1, justifyContent: "flex-end" }}>
                  <Button type="button" variant="outlined" size="small" aria-label={`Sửa ${subject.label}`} onClick={(event) => { event.stopPropagation(); onEditSubject(subject); }}><Pencil fontSize="small" /></Button>
                  <Button type="button" variant="outlined" size="small" aria-label={`Xóa ${subject.label}`} onClick={(event) => { event.stopPropagation(); onDeleteSubject(subject); }}><Trash2 fontSize="small" /></Button>
                </Box>
              </Box>
            ))}
          </Box>
        </CardContent>
      </Card>

      <Card>
        <AuthoringCardHeader>
          <AuthoringCardTitle>Môn đang chọn</AuthoringCardTitle>
          <AuthoringCardDescription>Thông tin tổng quát trước khi vào cấu trúc.</AuthoringCardDescription>
        </AuthoringCardHeader>
        <CardContent sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {selectedSubject ? (
            <>
              <Box sx={{ bgcolor: "background.default", border: 1, borderColor: "divider", borderRadius: 2, p: 2.5 }}>
                <Typography component="div" sx={{ fontWeight: "fontWeightMedium" }} variant="h6">{selectedSubject.label}</Typography>
                <Typography color="text.secondary" component="p" sx={{ mt: 1 }} variant="body2">{selectedSubject.description || "Môn này chưa có mô tả."}</Typography>
              </Box>
              <InfoRow label="Level" value={`${selectedSubject.groupCount} level`} />
              <InfoRow label="Chủ đề" value={`${selectedSubject.lessonCount} chủ đề`} />
              <InfoRow label="Tài liệu" value={`${selectedSubject.resourceCount} tài liệu`} />
              <InfoRow label="Trạng thái" value={getPublishStatusLabel(selectedSubject.status)} />
              <ContentLifecycleControls
                target={{
                  resourceKind: lifecycleResourceKindForTaxonomyKind("subject")!,
                  resourceId: selectedSubject.id,
                  currentState: lifecycleStateFromStatus(selectedSubject.status),
                  label: selectedSubject.label,
                }}
                onTransitioned={() => onLifecycleTransitioned?.()}
              />
              <Box sx={{ display: "grid", gap: 1, gridTemplateColumns: "repeat(2, 1fr)" }}>
                <Button variant="outlined" onClick={() => onEditSubject(selectedSubject)} startIcon={<Pencil fontSize="small" />}>Sửa môn</Button>
                <Button variant="outlined" color="error" onClick={() => onDeleteSubject(selectedSubject)} startIcon={<Trash2 fontSize="small" />}>Xóa</Button>
              </Box>
            </>
          ) : <ErgEmptyState title="Chưa chọn môn" description="Chọn một môn ở danh sách để xem chi tiết." />}
        </CardContent>
      </Card>
    </Box>
  );
}

export function ResourcesScreen({ subjects, resources, onLifecycleTransitioned }: { subjects: StudioSubject[]; resources: LearningResourceResourceCard[]; onLifecycleTransitioned?: () => void | Promise<void> }) {
  const [query, setQuery] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [fileType, setFileType] = useState("");
  const rows = useMemo(() => resources.map((resource) => ({
    resource,
    location: resolveResourceCurriculumLocation(subjects, resource),
  })), [resources, subjects]);
  const normalizedQuery = query.trim().toLocaleLowerCase("vi");
  const visibleRows = rows.filter(({ resource, location }) => {
    if (subjectId && resource.subjectId !== subjectId) return false;
    if (fileType && (resource.fileTypeBadge || resource.selectedFileType) !== fileType) return false;
    if (!normalizedQuery) return true;
    return `${resource.title} ${location.pathLabels.join(" ")}`.toLocaleLowerCase("vi").includes(normalizedQuery);
  });

  return (
    <Card>
      <AuthoringCardHeader>
        <Box sx={HEADER_ROW_SX}>
          <Box><AuthoringCardTitle>Kho tài liệu</AuthoringCardTitle><AuthoringCardDescription>Cập nhật thông tin, trạng thái và nơi gắn tài liệu.</AuthoringCardDescription></Box>
          <Button variant="outlined" startIcon={<LinkIcon fontSize="small" />}>Gắn link tài liệu</Button>
        </Box>
        <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" } }}>
          <SearchInput value={query} onChange={setQuery} placeholder="Tìm tài liệu hoặc vị trí trong cấu trúc" />
          <AppSelect value={subjectId} onChange={(event) => setSubjectId(event.target.value)} style={{ width: "100%" }}><option value="">Tất cả môn học</option>{subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.label}</option>)}</AppSelect>
          <AppSelect value={fileType} onChange={(event) => setFileType(event.target.value)} style={{ width: "100%" }}><option value="">Tất cả định dạng</option><option value="PDF">PDF</option><option value="PPTX">PPTX</option><option value="VIDEO">Video</option><option value="AUDIO">Audio</option><option value="QUIZ">Bài tập</option></AppSelect>
        </Box>
      </AuthoringCardHeader>
      <CardContent>
        {visibleRows.length ? (
          <Box sx={{ display: "grid", gap: 1.5 }}>
            {visibleRows.map(({ resource, location }) => (
              <Stack key={resource.id} direction="row" spacing={2} sx={{ alignItems: "center", bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: 2, p: 2 }}>
                <Box component="span" sx={{ bgcolor: (theme) => alpha(theme.palette.primary.main, 0.08), borderRadius: 2, color: "primary.main", display: "grid", height: 44, placeItems: "center", width: 44 }}><LibraryBig fontSize="medium" /></Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography noWrap sx={{ fontWeight: "fontWeightMedium" }} variant="body1">{resource.title}</Typography>
                  <Typography color="text.secondary" sx={{ mt: 0.5 }} variant="body2">{resource.fileTypeBadge || resource.selectedFileType} · {getPublishStatusLabel(resource.status)}</Typography>
                  <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 0.5, minWidth: 0, mt: 1 }}>
                    {location.pathLabels.map((label, index) => (
                      <Box component="span" sx={{ alignItems: "center", display: "flex", gap: 0.5, minWidth: 0 }} key={`${resource.id}-${label}-${index}`}>
                        {index ? <ChevronRight fontSize="small" sx={{ color: "text.secondary", flexShrink: 0 }} /> : null}
                        <Typography component="span" noWrap sx={{ bgcolor: "action.hover", borderRadius: 1, fontWeight: "fontWeightMedium", maxWidth: 208, px: 1, py: 0.5 }} variant="caption">{label}</Typography>
                      </Box>
                    ))}
                    {!location.isResolved ? <Chip size="small" color="warning" variant="outlined" label="Chưa gắn đủ Level/Chủ đề" /> : null}
                  </Box>
                </Box>
                <ContentLifecycleControls compact target={{ resourceKind: "CONTENT_ITEM", resourceId: resource.id, currentState: lifecycleStateFromStatus(resource.status), label: resource.title }} onTransitioned={() => onLifecycleTransitioned?.()} />
                <Button variant="outlined" size="small" endIcon={<ArrowUpRight fontSize="small" />}>Cập nhật</Button>
              </Stack>
            ))}
          </Box>
        ) : <ErgEmptyState title={resources.length ? "Không tìm thấy tài liệu" : "Chưa có tài liệu"} description={resources.length ? "Thử đổi từ khóa hoặc bộ lọc môn học, định dạng." : "Tài liệu gắn trong Cấu trúc môn học sẽ tự động xuất hiện tại đây cùng đúng Level và Chủ đề."} />}
      </CardContent>
    </Card>
  );
}

export function PublishScreen({ subjects, resources, questions = [], quizBankItems = [], onLifecycleTransitioned }: { subjects: StudioSubject[]; resources: LearningResourceResourceCard[]; questions?: QuestionBankQuestion[]; quizBankItems?: QuizBankItem[]; onLifecycleTransitioned?: () => void | Promise<void> }) {
  const summary = summarizeLearningResourcePublishReadiness(subjects, resources);
  return (
    <Box sx={{ display: "grid", gap: 2.5, gridTemplateColumns: { xs: "1fr", lg: "repeat(3, 1fr)" } }}>
      <PublishCard title="Môn học" value={summary.subjects} description="Sẵn sàng đưa vào catalog." />
      <PublishCard title="Tài liệu" value={summary.resources} description="Đang có trong kho học liệu." />
      <PublishCard title="Cần kiểm tra" value={summary.needsReview} description="Chưa ở trạng thái đã xuất bản." />
      <Card sx={{ gridColumn: { lg: "span 3" } }}>
        <AuthoringCardHeader><AuthoringCardTitle>Luồng xuất bản đề xuất</AuthoringCardTitle><AuthoringCardDescription>Tách khỏi màn hình tạo cấu trúc để admin kiểm tra trước khi public.</AuthoringCardDescription></AuthoringCardHeader>
        <CardContent sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", md: "repeat(4, 1fr)" } }}>
          <PublishStep icon={<BookOpen fontSize="medium" />} title="Môn học" description="Có tên, mô tả và trạng thái." />
          <PublishStep icon={<ListTree fontSize="medium" />} title="Cấu trúc" description="Có môn học, level, chủ đề và học liệu." />
          <PublishStep icon={<LinkIcon fontSize="medium" />} title="Tài liệu" description="Link tài liệu đã được gắn đúng vị trí." />
          <PublishStep icon={<Settings2 fontSize="medium" />} title="Public" description="Kiểm tra visibility trước khi lên web." />
        </CardContent>
      </Card>
      <Card sx={{ gridColumn: { lg: "span 3" } }}>
        <AuthoringCardHeader>
          <AuthoringCardTitle>Governance nội dung</AuthoringCardTitle>
          <AuthoringCardDescription>Chuyển trạng thái qua contract lifecycle của BE; FE chỉ hiển thị trạng thái sau khi server xác nhận.</AuthoringCardDescription>
        </AuthoringCardHeader>
        <CardContent sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", md: "repeat(2, 1fr)" } }}>
          {[...subjects.map((subject) => ({ id: subject.id, label: subject.label, kind: lifecycleResourceKindForTaxonomyKind("subject")!, status: subject.status })),
            ...resources.map((resource) => ({ id: resource.id, label: resource.title, kind: "CONTENT_ITEM" as const, status: resource.status })),
            ...questions.map((question) => ({ id: question.id, label: question.stem, kind: "QUESTION" as const, status: question.status })),
            ...quizBankItems.map((quiz) => ({ id: quiz.id, label: quiz.title, kind: "QUIZ" as const, status: quiz.status })),
          ].map((item) => (
            <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: 2, justifyContent: "space-between", minWidth: 0, p: 1.5 }} key={`${item.kind}:${item.id}`}>
              <Box sx={{ minWidth: 0 }}><Typography noWrap sx={{ fontWeight: "fontWeightMedium" }} variant="body2">{item.label}</Typography><Typography color="text.secondary" component="div" sx={{ mt: 0.25 }} variant="caption">{item.kind}</Typography></Box>
              <ContentLifecycleControls compact target={{ resourceKind: item.kind, resourceId: item.id, currentState: lifecycleStateFromStatus(item.status), label: item.label }} onTransitioned={() => onLifecycleTransitioned?.()} />
            </Stack>
          ))}
          {!subjects.length && !resources.length && !questions.length && !quizBankItems.length ? <ErgEmptyState title="Chưa có nội dung" description="Nội dung sẽ xuất hiện sau khi các workspace trả dữ liệu server." /> : null}
        </CardContent>
      </Card>
    </Box>
  );
}
