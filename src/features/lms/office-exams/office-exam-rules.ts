import { foldSearchText } from "@/domain/formatters/search-text";
import type { GradableProperty, OfficeCommand } from "@/features/lms/office-exams/catalog/office-catalog";
import {
  APP_META,
  EXTRA_TYPES,
  MAX_FILE_BYTES,
  isStepsCheck,
  type CheckValue,
  type EditableProject,
  type ExamCheck,
  type ExamProject,
  type ExamTask,
  type FileKind,
  type OfficeApp,
  type ResultCheck,
  type StepsCheck,
  type Suggestion,
} from "@/features/lms/office-exams/office-exam-types";

export const newId = (prefix: string) => `${prefix}-${globalThis.crypto.randomUUID().slice(0, 8)}`;
export const newTask = (text = ""): ExamTask => ({ id: newId("t"), skill: "", text, help: "", checks: [] });
export const newProject = (title: string): EditableProject => ({ id: newId("p"), title, tasks: [newTask()] });

export const OPERATORS: Array<{ value: NonNullable<ResultCheck["op"]> | "eq"; label: string }> = [
  { value: "eq", label: "bằng" },
  { value: "ne", label: "khác" },
  { value: "contains", label: "có chứa" },
  { value: "lacks", label: "không còn" },
  { value: "gte", label: "từ … trở lên" },
  { value: "lte", label: "nhiều nhất" },
];

/** Placeholders of a path or a sentence, in order, each once. */
export const slotsOf = (template: string) => [...new Set([...template.matchAll(/\{(\w+)\}/g)].map((match) => match[1]))];
export const fillSlots = (template: string, values: Record<string, string>) => template.replace(/\{(\w+)\}/g, (whole, key: string) => values[key]?.trim() || whole);

/** Places Office can also be told by their text: the start of a paragraph, a table's first cell, a slide's title, a sheet's name. Unlike a number it stays right when lines are added above. */
const BY_TEXT = /\b(Paragraphs|Slides|Tables|Worksheets)\(\{n\}\)/;
export const namedByText = (path: string, slot: string) => slot === "n" && BY_TEXT.test(path);
export const slotFilled = (path: string, slot: string, value = "") =>
  slot === "range" || slot === "name" ? value.trim() !== "" : /^[1-9]\d*$/.test(value.trim()) || (namedByText(path, slot) && /[^\d\s"]/.test(value));

/** Fills a path: a paragraph, table or slide given by its text goes in quotation marks. */
export const fillPath = (path: string, values: Record<string, string>) =>
  fillSlots(path, namedByText(path, "n") && values.n && /\D/.test(values.n.trim()) ? { ...values, n: `"${values.n.replaceAll('"', "").trim()}"` } : values);
export const fillHint = (hint: string, values: Record<string, string>) =>
  fillSlots(hint, values.n && /\D/.test(values.n.trim()) ? { ...values, n: `“${values.n.trim()}”` } : values);

const SLOT_PATTERN: Record<string, string> = { n: "(\\d+)", m: "(\\d+)", range: "([^\"]+)", name: "([^\"]+)" };

/** Finds the catalogue entry a stored path came from, with the values of its placeholders. */
export function matchProperty(path: string, catalog: GradableProperty[]): { property: GradableProperty; values: Record<string, string> } | null {
  for (const property of catalog) {
    const slots: string[] = [];
    const pattern = property.path
      .split(/(\{\w+\})/)
      .map((part) => {
        const slot = /^\{(\w+)\}$/.exec(part)?.[1];
        if (!slot) return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        slots.push(slot);
        return namedByText(property.path, slot) ? '(\\d+|"[^"]+")' : SLOT_PATTERN[slot] ?? "(.+)";
      })
      .join("");
    const found = new RegExp(`^${pattern}$`).exec(path);
    if (found) return { property, values: Object.fromEntries(slots.map((slot, index) => [slot, (found[index + 1] ?? "").replaceAll('"', "")])) };
  }
  return null;
}

export function sayValue(value: CheckValue, property?: GradableProperty) {
  const choice = property?.choices?.find((item) => item.value === value);
  if (choice) return choice.label;
  if (typeof value === "boolean") return value ? "Có" : "Không";
  if (typeof value === "number" && isColor(property)) return STANDARD_COLORS.find((item) => item.value === value)?.label ?? (value < 0 ? "tự động hoặc theo chủ đề" : colorFromOffice(value));
  if (typeof value === "number" && inPoints(property)) return sayLength(value);
  return typeof value === "string" ? `“${value}”` : String(value).replace(".", ",");
}

const POINTS = { cm: 72 / 2.54, inch: 72, pt: 1 };
const round = (value: number) => Math.round(value * 100) / 100;
const vi = (value: number) => String(round(value)).replace(".", ",");
export const inPoints = (property?: GradableProperty | null) => Boolean(property && /\(pt\b(?! hoặc)/.test(property.label));
/** Office measures in points; teachers and exam sheets speak of centimetres. Its special values (centred, automatic) are far below zero. */
export const sayLength = (points: number) => (points < -9000 ? String(points) : `${vi(points / POINTS.cm)} cm (${vi(points)} pt)`);
/** "3 cm", "1 inch", "85,05" (points) → points. */
export function parseLength(text: string): number | null {
  const [, number, unit] = /^(-?\d+(?:[.,]\d+)?)\s*(cm|inch|in|"|pt)?$/i.exec(text.trim()) ?? [];
  if (!number) return null;
  const factor = !unit || unit.toLowerCase() === "pt" ? POINTS.pt : unit.toLowerCase() === "cm" ? POINTS.cm : POINTS.inch;
  return round(Number(number.replace(",", ".")) * factor);
}

/** A label without the notes on units and colour numbers, which the page now takes care of. */
export const plainLabel = (label: string) => label.replace(/;?\s*màu Office:[^)]*(?=\))/, "").replace(/\s*\((?:pt\b(?! hoặc)[^)]*)?\)/, "");

/** "Đoạn 2: In đậm", "Trang tính 1, ô B2:D8: Giá trị". */
function sayTarget({ property, values }: { property: GradableProperty; values: Record<string, string> }) {
  const where = Object.entries(values).map(([slot, value]) => `${slotLabel(property, slot).replace(/ số$/, "").replace("Ô hoặc vùng ô", "ô")} ${/\D/.test(value) && slot !== "range" ? `“${value}”` : value}`);
  return `${where.length ? where.map((part, index) => (index ? part[0].toLowerCase() + part.slice(1) : part)).join(", ") : property.group}: ${plainLabel(fillSlots(property.label, values))}`;
}

export function sayCheck(check: ExamCheck, catalog: GradableProperty[]): string {
  if (isStepsCheck(check)) {
    const where = check.menu ? "ribbon hoặc menu chuột phải" : "ribbon";
    return `Bấm ${check.steps.map((step) => step.name).join(" → ")} trên ${where}${check.noKeys ? ", không dùng phím tắt" : ""}`;
  }
  const match = matchProperty(check.path, catalog);
  // A suggestion can point outside the list. Its own sentence says more to a teacher than an Office path.
  if (!match) return check.hint || check.path;
  const { property } = match;
  if (typeof check.value === "boolean") return `${sayTarget(match)}${check.value === (check.op !== "ne") ? "" : ": không"}`;
  const operator = property.type === "choice" && !check.op ? "là" : OPERATORS.find((item) => item.value === (check.op ?? "eq"))?.label;
  return `${sayTarget(match)} ${operator} ${sayValue(check.value, property)}`;
}

/** What the teacher typed, in the type the grader compares with. Null when it cannot be read as that type. */
export function parseValue(text: string, type: GradableProperty["type"]): CheckValue | null {
  if (type === "bool") return text === "true";
  if (type === "text") return text.trim() ? text : null;
  const number = Number(text.trim().replace(",", "."));
  if (text.trim() === "" || Number.isNaN(number)) return null;
  return number;
}

export const checkFromSuggestion = ({ path, op, value, hint }: Suggestion): ResultCheck => ({ path, ...(op ? { op } : {}), value, hint });

/** Suggestions no task of the project uses yet. */
export function openSuggestions(suggestions: Suggestion[], tasks: ExamTask[]) {
  const used = new Set(tasks.flatMap((task) => task.checks).map((check) => (isStepsCheck(check) ? "" : check.path)));
  return suggestions.filter((item) => !used.has(item.path));
}

/** Suggestions that speak of what the task asks come first: its quoted words weigh most, then the words both share. */
export function rankSuggestions(suggestions: Suggestion[], task: ExamTask, catalog: GradableProperty[]) {
  const text = ` ${foldSearchText(task.text).replace(/[^a-z0-9]+/g, " ")} `;
  const words = (value: string) => foldSearchText(value).split(/[^a-z0-9]+/).filter((word) => word.length > 2);
  const score = (item: Suggestion) => {
    const value = typeof item.value === "string" ? words(item.value).join(" ") : "";
    return new Set(words(sayCheck(checkFromSuggestion(item), catalog)).filter((word) => text.includes(` ${word} `))).size + (value && text.includes(` ${value} `) ? 5 : 0);
  };
  return suggestions.map((item) => ({ item, score: score(item) })).sort((a, b) => b.score - a.score).map(({ item }) => item);
}

export const stepsHint = ({ steps, menu, noKeys }: Pick<StepsCheck, "steps" | "menu" | "noKeys">) =>
  `Phải dùng nút ${steps.map((step) => step.name).join(", rồi ")} trên ${menu ? "ribbon hoặc menu chuột phải" : "ribbon"}${noKeys ? ", không dùng phím tắt" : ""}.`;

export const taskProblem = (task: ExamTask) => (!task.text.trim() ? "Chưa viết yêu cầu" : task.checks.length === 0 ? "Chưa có điều kiện chấm" : null);

/** The field a gap is about: the editor scrolls there. */
export type Spot = "starter" | "answer" | "tasks" | "text" | "checks";
export type Gap = { projectId: string; taskId?: string; spot: Spot; text: string };

/** Everything still missing, each with the place to fill it in. */
export function gapsOf(projects: ExamProject[]): Gap[] {
  return projects.flatMap((project, index) => {
    const at = `Project ${index + 1}`;
    const own: Array<[Spot, string, boolean]> = [["starter", "Chưa có file gốc", !project.starter], ["answer", "Chưa có file đáp án", !project.answer], ["tasks", "Chưa có nhiệm vụ", project.tasks.length === 0]];
    return [
      ...own.filter(([, , missing]) => missing).map(([spot, text]) => ({ projectId: project.id, spot, text: `${at}: ${text}` })),
      ...project.tasks.flatMap((task, number) => {
        const problem = taskProblem(task);
        return problem ? [{ projectId: project.id, spot: task.text.trim() ? "checks" as const : "text" as const, taskId: task.id, text: `${at} · Nhiệm vụ ${number + 1}: ${problem}` }] : [];
      }),
    ];
  });
}

/** Office keeps a colour as one number, blue first; a colour input speaks "#rrggbb". */
export const colorToOffice = (hex: string) => Number.parseInt(hex.slice(5, 7) + hex.slice(3, 5) + hex.slice(1, 3), 16);
export const colorFromOffice = (value: number) => {
  const hex = Math.max(0, value).toString(16).padStart(6, "0");
  return `#${hex.slice(4, 6)}${hex.slice(2, 4)}${hex.slice(0, 2)}`;
};
export const isColor = (property?: GradableProperty | null) => Boolean(property && /(?:Color|\.RGB)$/.test(property.path) && property.type === "number");
/** Office's row of standard colours, as Office stores them. An exam that says "red" means this red. */
export const STANDARD_COLORS = [
  { value: 0, label: "Đen" }, { value: 16777215, label: "Trắng" }, { value: 192, label: "Đỏ đậm" }, { value: 255, label: "Đỏ" }, { value: 49407, label: "Cam" }, { value: 65535, label: "Vàng" },
  { value: 5296274, label: "Xanh lá nhạt" }, { value: 5287936, label: "Xanh lá" }, { value: 15773696, label: "Xanh dương nhạt" }, { value: 12611584, label: "Xanh dương" }, { value: 6299648, label: "Xanh dương đậm" }, { value: 10498160, label: "Tím" },
];

export type PastedProject = { number: number; title: string; tasks: string[] };

const PROJECT_LINE = /^\W*(?:Project|Dự án|Bài)\s+0*(\d+)\s*(?:[-–—:.]\s*(.*?))?\s*:?\s*$/i;
const TASK_LINE = /^\W*(?:Task|Nhiệm vụ|Câu)\s+\d+\s*[:.)]\s*(.*)$/i;
// Page furniture a PDF puts between the lines of an exam.
const NOISE_LINE = /^(?:Page\s*\|?\s*\d+|MOS[-\s]\S*OTTH|[.…_\s]+)$/i;

/** Reads an exam sheet copied from Word or a PDF: "Project 01 - Name", then "Task 1: …" lines that may wrap. */
export function parseExamText(text: string): PastedProject[] {
  const projects: PastedProject[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/[.…]{6,}/g, "").replace(/\s+/g, " ").trim();
    if (!line || NOISE_LINE.test(line)) continue;
    const project = PROJECT_LINE.exec(line);
    if (project) {
      projects.push({ number: Number(project[1]), title: project[2]?.trim() || `Project ${Number(project[1])}`, tasks: [] });
      continue;
    }
    const current = projects.at(-1);
    if (!current) continue;
    const task = TASK_LINE.exec(line);
    if (task) current.tasks.push(task[1].trim());
    // A number alone after a finished sentence is a page number; after an open one it belongs to the task.
    else if (/^\d{1,3}$/.test(line) && /[.!?]$/.test(current.tasks.at(-1) ?? "")) continue;
    else if (current.tasks.length) current.tasks[current.tasks.length - 1] = `${current.tasks.at(-1)} ${line}`.trim();
  }
  return projects.filter((project) => project.tasks.length > 0);
}

/** "Project 05.docx" or "Project 05_Lop hoc.pptx" → 5. */
export function projectNumberOf(fileName: string) {
  const found = /project\s*0*(\d+)/i.exec(fileName) ?? /^0*(\d+)\b/.exec(fileName);
  return found ? Number(found[1]) : null;
}

/** The words in quotation marks are the ones a student has to type or look for, so they come out bold. */
export const boldQuoted = (text: string) => text.replace(/\*\*/g, "").replace(/(["“”])([^"“”]{1,80})(["“”])/g, "$1**$2**$3");

export const MAX_PROJECTS = 40;

/** Why this file cannot be used, or null. The server checks again; this only saves the teacher a long upload. */
export function fileProblem(file: Pick<File, "name" | "size">, kind: FileKind, app: OfficeApp) {
  const extension = /\.[^.]+$/.exec(file.name)?.[0].toLowerCase() ?? "";
  const { extension: wanted, name } = APP_META[app];
  if (kind === "extra" ? !EXTRA_TYPES.includes(extension) : extension !== wanted) {
    return kind === "extra" ? `Không dùng được loại file của ${file.name}` : `${file.name} không phải file ${wanted}. Mở bằng ${name} rồi lưu lại dạng ${wanted}.`;
  }
  if (file.size === 0) return `${file.name} là file rỗng`;
  return file.size > MAX_FILE_BYTES ? `${file.name} nặng hơn ${MAX_FILE_BYTES / 1024 / 1024} MB` : null;
}

/** "Project 4 · Bank accounts", or just "Project 4" while it has no name of its own. */
export const projectHeading = (number: number, title: string) => (/^Project \d+$/.test(title) ? title : `Project ${number} · ${title}`);

/** What a placeholder stands for, in the words of the sentence it is used in. */
export function slotLabel(property: GradableProperty, slot: string) {
  if (slot === "range") return "Ô hoặc vùng ô";
  if (slot === "name") return "Tên";
  const before = new RegExp(`(\\w+)\\(\\{${slot}\\}\\)`).exec(property.path)?.[1] ?? "";
  return SLOT_LABELS[before] ?? "Số thứ tự";
}

const SLOT_LABELS: Record<string, string> = {
  Bookmarks: "Dấu trang số",
  ChartObjects: "Biểu đồ số",
  Comments: "Nhận xét số",
  Columns: "Cột số",
  Endnotes: "Chú thích cuối số",
  Fields: "Trường số",
  Footnotes: "Cước chú số",
  Hyperlinks: "Liên kết số",
  InlineShapes: "Hình trong dòng chữ số",
  ListObjects: "Bảng số",
  Paragraphs: "Đoạn số",
  Rows: "Hàng số",
  Sections: "Phần số",
  Shapes: "Đối tượng số",
  Slides: "Slide số",
  Tables: "Bảng số",
  TablesOfContents: "Mục lục số",
  Worksheets: "Trang tính số",
};

const MAX_HITS = 40;
export function searchCommands(commands: OfficeCommand[], text: string) {
  const words = foldSearchText(text).split(" ").filter(Boolean);
  const rank = (command: OfficeCommand) => (command.name.toLowerCase().startsWith(words[0] ?? "") ? 0 : 1);
  return commands
    .filter((command) => words.every((word) => foldSearchText(`${command.name} ${command.where}`).includes(word)))
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, MAX_HITS);
}

/** Pairs "Project 05.docx" with project 5. Wrong types, unknown numbers and second files for one project are left over. */
export function matchFiles<T extends Pick<File, "name" | "size">>(files: T[], numbers: number[], app: OfficeApp) {
  const byNumber = new Map<number, T>();
  const unused: T[] = [];
  for (const file of files) {
    const number = projectNumberOf(file.name);
    if (number !== null && numbers.includes(number) && !byNumber.has(number) && !fileProblem(file, "starter", app)) byNumber.set(number, file);
    else unused.push(file);
  }
  return { byNumber, unused };
}
