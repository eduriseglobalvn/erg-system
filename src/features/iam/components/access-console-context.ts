import { createContext, useContext } from "react";

import type { AccessSearch } from "@/features/iam/lib/access-search";
import type { getIamAbilities } from "@/features/iam/lib/iam-session";

export type AccessConsoleModel = {
  abilities: ReturnType<typeof getIamAbilities>;
  search: AccessSearch;
  /** Replaces the whole URL state, so a tab never inherits the picked row of another one. */
  go: (next: AccessSearch) => void;
  openAuditLog: () => void;
  /** Unsaved role edits: leaving asks first. */
  setDirty: (dirty: boolean) => void;
};

export const AccessConsoleContext = createContext<AccessConsoleModel | null>(null);

export function useAccessConsole() {
  const model = useContext(AccessConsoleContext);
  if (!model) throw new Error("useAccessConsole must be used inside <AccessConsole />");
  return model;
}
