import { useQuery } from "@tanstack/react-query";

import { loadGradableProperties, loadOfficeCommands, type GradableProperty, type OfficeCommand } from "@/features/lms/office-exams/catalog/office-catalog";
import type { OfficeApp } from "@/features/lms/office-exams/office-exam-types";

const NO_PROPERTIES: GradableProperty[] = [];
const NO_COMMANDS: OfficeCommand[] = [];

export function useGradableProperties(app: OfficeApp) {
  return useQuery({ queryKey: ["office-exam-catalog", "properties"], queryFn: loadGradableProperties, staleTime: Infinity }).data?.[app] ?? NO_PROPERTIES;
}
export function useOfficeCommands(app: OfficeApp) {
  return useQuery({ queryKey: ["office-exam-catalog", "commands"], queryFn: loadOfficeCommands, staleTime: Infinity }).data?.[app] ?? NO_COMMANDS;
}
