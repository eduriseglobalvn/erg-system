import { useState } from "react";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import Box from "@mui/material/Box";
import InputAdornment from "@mui/material/InputAdornment";
import Stack from "@mui/material/Stack";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgEmptyState, ErgSkeleton, ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ErgDataTableShell, ErgTable, ErgTableToolbar } from "@/components/erg-mui/erg-table";
import { formatDateVi, viDateToInput } from "@/domain/formatters/format-date";
import type {
  QuestionBankLevel,
  QuestionBankSubject,
  QuizBankItem,
  QuizBankStatus,
} from "@/features/question-bank/types/question-bank-types";
import { useMyAccess } from "@/platform/auth/access/my-access";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";
import type { ContentScope } from "@/types/scope-types";
import type { QuestionBankCopy } from "./question-bank-copy";
import { QuestionBankPageHeader } from "./question-bank-page-header";
import { QuestionBankScopeControls, RowActionsMenu } from "./question-bank-scope-controls";
import type { QuizKindFilter } from "./question-bank-workspace-types";

export const QUIZ_STATUS_TONE: Record<QuizBankStatus, "success" | "warning" | "neutral"> = {
  ready: "success",
  reviewing: "warning",
  draft: "neutral",
};

const isTeacherQuiz = (quiz: QuizBankItem) => quiz.scopeLabel === "Giáo viên";
type QuizOwner = "system" | "teacher" | "offCurriculum";
const ownerOf = (quiz: QuizBankItem): QuizOwner => (quiz.offCurriculum ? "offCurriculum" : isTeacherQuiz(quiz) ? "teacher" : "system");

/** `updatedAt` arrives as a dd/MM/yyyy label (no time); "" when it is not a date ("Mới cập nhật"). */
export const updatedLabel = (quiz: QuizBankItem) => formatDateVi(viDateToInput(quiz.updatedAt));

const wideOnly = { display: { xs: "none", md: "table-cell" } } as const;

/** B1: quiz bank list. Rows open the quick view (B2); export and delete sit at the row end. */
export function QuizBankPanel({
  activeLevel,
  activeSubject,
  copy,
  deletingQuizId,
  isLoading,
  kindCounts,
  onCreateQuiz,
  onOpenQuestions,
  onDeleteQuiz,
  onKindChange,
  onExportPortable,
  onLevelChange,
  onPreviewQuiz,
  onPublishQuiz,
  onSearchChange,
  publishingQuizId,
  onSubjectChange,
  quizKind,
  quizzes: allQuizzes,
  searchValue,
  subjects,
  title,
}: {
  activeLevel: QuestionBankLevel;
  activeSubject: QuestionBankSubject;
  contentScope: ContentScope;
  copy: QuestionBankCopy;
  deletingQuizId?: string;
  isLoading: boolean;
  /** Matches per kind after search, before the kind filter. */
  kindCounts: Record<QuizKindFilter, number>;
  onCreateQuiz: () => void;
  /** Admin content only: every question of the module, in the editor. */
  onOpenQuestions?: () => void;
  onDeleteQuiz: (quiz: QuizBankItem) => void;
  onExportPortable: (quiz: QuizBankItem) => void;
  onKindChange: (value: QuizKindFilter) => void;
  onLevelChange: (levelId: string) => void;
  onPreviewQuiz: (quiz: QuizBankItem) => void;
  onPublishQuiz: (quiz: QuizBankItem) => void;
  publishingQuizId?: string;
  onSearchChange: (value: string) => void;
  onSubjectChange: (subjectId: string) => void;
  quizKind: QuizKindFilter;
  quizzes: QuizBankItem[];
  searchValue: string;
  subjects: QuestionBankSubject[];
  title: string;
}) {
  // Readers of the bank (a director, software IT) get no button the server would refuse.
  const mayCreate = useMyAccess().mayRead("lms.quiz.create", "lms.exercise.create");
  // The server labels a quiz a teacher built for their own classes; the list opens on the system quizzes.
  const [owner, setOwner] = useState<QuizOwner>("system");
  const ownerCounts: Record<QuizOwner, number> = { system: 0, teacher: 0, offCurriculum: 0 };
  allQuizzes.forEach((quiz) => { ownerCounts[ownerOf(quiz)] += 1; });
  const quizzes = allQuizzes.filter((quiz) => ownerOf(quiz) === owner);
  // A column where every row reads «—» is noise; it returns once the server sends update times.
  const showUpdated = isLoading || quizzes.some((quiz) => updatedLabel(quiz));
  const columnCount = showUpdated ? 8 : 7;
  return (
    <Stack spacing={2}>
      <QuestionBankPageHeader
        title={title}
        meta={[activeSubject.label, activeLevel.label, isLoading ? "" : copy.quizBankMeta(kindCounts.all)].filter(Boolean).join(" · ")}
        actions={
          <>
            {onOpenQuestions ? (
              <ErgButton variant="text" onClick={onOpenQuestions}>{copy.createExercise.allQuestions}</ErgButton>
            ) : null}
            {mayCreate ? (
              <ErgButton startIcon={<AddRoundedIcon />} onClick={onCreateQuiz}>
                {copy.createQuizFromBank}
              </ErgButton>
            ) : null}
          </>
        }
      />
      <ErgDataTableShell
        sx={{ borderRadius: `${t.radius.card}px` }}
        footer={
          <Typography variant="caption" component="p" sx={{ color: t.color.textMuted, px: 2, py: 1.5 }}>
            {isLoading ? copy.quizBankRowHint : `${copy.quizBankMeta(quizzes.length)} · ${copy.quizBankRowHint}`}
          </Typography>
        }
        toolbar={
          <ErgTableToolbar
            title={
              <Stack direction="row" spacing={1.25} sx={{ alignItems: "center", flexWrap: "wrap" }} useFlexGap>
                <TextField
                  value={searchValue}
                  onChange={(event) => onSearchChange(event.target.value)}
                  placeholder={copy.searchQuizPlaceholder}
                  size="small"
                  slotProps={{
                    htmlInput: { "aria-label": copy.searchQuizPlaceholder },
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <SearchRoundedIcon sx={{ color: t.color.textMuted, fontSize: t.size.iconMd }} />
                        </InputAdornment>
                      ),
                    },
                  }}
                  sx={{ width: { xs: "100%", sm: 200 } }}
                />
                <QuestionBankScopeControls
                  activeLevel={activeLevel}
                  activeSubject={activeSubject}
                  copy={copy}
                  onLevelChange={onLevelChange}
                  onSubjectChange={onSubjectChange}
                  subjects={subjects}
                />
                <ToggleButtonGroup
                  exclusive
                  size="small"
                  sx={segmentSx}
                  value={quizKind}
                  aria-label={copy.quizTable.kind}
                  onChange={(_, value) => {
                    if (value) onKindChange(value as QuizKindFilter);
                  }}
                >
                  <ToggleButton value="all">{copy.allQuizKinds}{isLoading ? "" : ` · ${kindCounts.all}`}</ToggleButton>
                  <ToggleButton value="train">{copy.quizKind.train}{isLoading ? "" : ` · ${kindCounts.train}`}</ToggleButton>
                  <ToggleButton value="test">{copy.quizKind.test}{isLoading ? "" : ` · ${kindCounts.test}`}</ToggleButton>
                </ToggleButtonGroup>
                {ownerCounts.teacher > 0 || ownerCounts.offCurriculum > 0 || owner !== "system" ? (
                  <ToggleButtonGroup
                    exclusive
                    size="small"
                    sx={segmentSx}
                    value={owner}
                    aria-label={copy.quizOwnerFilter.label}
                    onChange={(_, value) => {
                      if (value) setOwner(value as QuizOwner);
                    }}
                  >
                    <ToggleButton value="system">{copy.quizOwnerFilter.system} · {ownerCounts.system}</ToggleButton>
                    <ToggleButton value="teacher">{copy.quizOwnerFilter.teacher} · {ownerCounts.teacher}</ToggleButton>
                    <ToggleButton value="offCurriculum">{copy.quizOwnerFilter.offCurriculum} · {ownerCounts.offCurriculum}</ToggleButton>
                  </ToggleButtonGroup>
                ) : null}
              </Stack>
            }
          />
        }
      >
        <ErgTable size="small" aria-label={copy.quizBankTitle} sx={{ "& .MuiTableCell-root": { px: 1.25 } }}>
          <TableHead>
            <TableRow>
              <TableCell>{copy.quizTable.title}</TableCell>
              <TableCell sx={{ ...wideOnly, width: 110 }}>{copy.quizTable.kind}</TableCell>
              <TableCell sx={{ ...wideOnly, width: 72 }} align="right">{copy.quizTable.count}</TableCell>
              <TableCell sx={{ ...wideOnly, width: 96 }}>{copy.quizTable.duration}</TableCell>
              <TableCell sx={{ ...wideOnly, width: 130 }}>{copy.quizTable.source}</TableCell>
              <TableCell sx={{ width: 130 }}>{copy.quizTable.status}</TableCell>
              {showUpdated ? <TableCell sx={{ ...wideOnly, width: 120 }}>{copy.quizTable.updated}</TableCell> : null}
              <TableCell align="right" sx={{ width: 44 }}>
                <Box component="span" sx={visuallyHidden}>{copy.quizTable.actions}</Box>
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {isLoading ? (
              <SkeletonRows />
            ) : quizzes.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columnCount} sx={{ py: 6 }}>
                  <ErgEmptyState title={copy.noQuizzes} description={copy.noQuizzesHint} />
                </TableCell>
              </TableRow>
            ) : (
              quizzes.map((quiz) => (
                <TableRow
                  hover
                  key={quiz.id}
                  aria-label={`${copy.openQuiz}: ${quiz.title}`}
                  onClick={() => onPreviewQuiz(quiz)}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter" && event.key !== " ") return;
                    event.preventDefault();
                    onPreviewQuiz(quiz);
                  }}
                  role="button"
                  tabIndex={0}
                  sx={{ cursor: "pointer" }}
                >
                  <TableCell sx={{ maxWidth: 0 }}>
                    <Typography variant="subtitle2" noWrap title={quiz.title}>{quiz.title}</Typography>
                    <Typography variant="caption" component="p" noWrap sx={{ color: t.color.textMuted }}>
                      {quiz.offCurriculum
                        ? [copy.offCurriculum.tag, quiz.collectionLabel].filter(Boolean).join(" · ")
                        : isTeacherQuiz(quiz)
                        ? `${copy.quizOwnerFilter.teacher}: ${quiz.ownerLabel}`
                        : `${quiz.topicLabels.join(", ") || copy.otherTopic} · ${copy.scopeLabel(quiz.scope)}`}
                    </Typography>
                  </TableCell>
                  <TableCell sx={wideOnly}>
                    <ErgStatusChip dot={false} label={copy.quizKind[quiz.kind]} tone={quiz.kind === "test" ? "warning" : "info"} />
                  </TableCell>
                  <TableCell sx={wideOnly} align="right">{quiz.questionCount}</TableCell>
                  <TableCell sx={{ ...wideOnly, color: t.color.textSecondary }}>{quiz.durationLabel}</TableCell>
                  <TableCell sx={{ ...wideOnly, color: t.color.textSecondary }}>{copy.sourceMode[quiz.sourceMode]}</TableCell>
                  <TableCell>
                    {quiz.questionCount === 0 ? (
                      <ErgStatusChip label={copy.quizNoQuestions} tone="warning" />
                    ) : (
                      <QuizStatusText label={copy.quizStatus[quiz.status]} status={quiz.status} />
                    )}
                  </TableCell>
                  {showUpdated ? (
                    <TableCell sx={{ ...wideOnly, color: t.color.textSecondary, whiteSpace: "nowrap" }}>
                      {updatedLabel(quiz) || "—"}
                    </TableCell>
                  ) : null}
                  <TableCell align="right">
                    <RowActionsMenu
                      label={copy.moreActions(quiz.title)}
                      items={[
                        { key: "open", label: copy.openQuiz, onClick: () => onPreviewQuiz(quiz) },
                        quiz.status === "ready"
                          ? { key: "export", label: copy.exportPortableAction, onClick: () => onExportPortable(quiz) }
                          : { key: "publish", label: copy.publishQuiz, disabled: publishingQuizId === quiz.id, onClick: () => onPublishQuiz(quiz) },
                        { key: "delete", label: copy.deleteQuiz, danger: true, disabled: deletingQuizId === quiz.id, onClick: () => onDeleteQuiz(quiz) },
                      ]}
                    />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </ErgTable>
      </ErgDataTableShell>
    </Stack>
  );
}

/** Status as a coloured dot and text (canvas QuizBank), not a filled chip. */
function QuizStatusText({ label, status }: { label: string; status: QuizBankStatus }) {
  const tint = t.statusTint[QUIZ_STATUS_TONE[status]];
  return (
    <Box component="span" sx={{ alignItems: "center", color: tint.dot, display: "inline-flex", gap: 1, typography: "body2", whiteSpace: "nowrap" }}>
      <Box component="span" sx={{ bgcolor: tint.dot, borderRadius: "50%", flex: "none", height: 8, width: 8 }} />
      {label}
    </Box>
  );
}

/** Sentence-case segments on a white field, matching the selects beside them. */
const segmentSx = {
  "& .MuiToggleButton-root": { bgcolor: t.color.surface, textTransform: "none" },
  "& .MuiToggleButton-root.Mui-selected": { bgcolor: t.color.primarySofter, color: "primary.main" },
} as const;

const visuallyHidden = {
  border: 0,
  clip: "rect(0 0 0 0)",
  height: 1,
  margin: -1,
  overflow: "hidden",
  padding: 0,
  position: "absolute",
  whiteSpace: "nowrap",
  width: 1,
} as const;

function SkeletonRows() {
  return (
    <>
      {Array.from({ length: 5 }, (_, index) => (
        <TableRow key={index}>
          <TableCell><ErgSkeleton width="60%" /><ErgSkeleton width="35%" /></TableCell>
          <TableCell sx={wideOnly}><ErgSkeleton width={64} /></TableCell>
          <TableCell sx={wideOnly}><ErgSkeleton width={24} sx={{ ml: "auto" }} /></TableCell>
          <TableCell sx={wideOnly}><ErgSkeleton width={56} /></TableCell>
          <TableCell sx={wideOnly}><ErgSkeleton width={80} /></TableCell>
          <TableCell><ErgSkeleton variant="rounded" width={72} height={22} /></TableCell>
          <TableCell sx={wideOnly}><ErgSkeleton width={110} /></TableCell>
          <TableCell align="right"><ErgSkeleton width={56} sx={{ ml: "auto" }} /></TableCell>
        </TableRow>
      ))}
    </>
  );
}
