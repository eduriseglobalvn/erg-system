import type { CheckValue, OfficeApp } from "@/features/lms/office-exams/office-exam-types";

/** One thing ERG Exam can read from a document. `{n}`, `{m}` are numbers, `{range}` a cell address, `{name}` a text. */
export type GradableProperty = {
  group: string;
  path: string;
  label: string;
  type: "bool" | "number" | "text" | "choice";
  choices?: Array<{ value: CheckValue; label: string }>;
  hint: string;
};
export type OfficeCommand = { id: string; name: string; where: string; keys?: string[] };

// Both lists are written by the ERG Exam project (docs/thuoc-tinh-cham.json, docs/nut-office.json), where they are checked against real Office.
export const loadGradableProperties = () =>
  import("./gradable-properties.json").then((module) => module.default as unknown as Record<OfficeApp, GradableProperty[]>);
export const loadOfficeCommands = () => import("./office-commands.json").then((module) => module.default as unknown as Record<OfficeApp, OfficeCommand[]>);
