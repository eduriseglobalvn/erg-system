import { useEffect, useRef, useState } from "react";

import { isNameTaken, isStaleSchool, serverLocationErrors } from "@/features/lcms/school-management/types/school-draft";
import type { LocationErrors } from "@/features/timekeeping/site/location-model";

/** What a save of the school was refused for, and focus on the first wrong field. Shared by the create dialog and the information step. */
export function useSchoolFormErrors() {
  const [serverErrors, setServerErrors] = useState<LocationErrors>({});
  const [nameError, setNameError] = useState<string>();
  const [stale, setStale] = useState(false);
  // Grows with every try and refusal; typing does not move the focus.
  const [attention, setAttention] = useState(0);
  const fields = useRef<HTMLDivElement>(null);
  useEffect(() => { if (attention) fields.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(); }, [attention]);
  const clear = () => { setServerErrors({}); setNameError(undefined); setStale(false); };
  return {
    fields, nameError, serverErrors, stale,
    tried: attention > 0,
    attempt: () => { clear(); setAttention((count) => count + 1); },
    edited: (name?: boolean) => { setServerErrors({}); if (name) setNameError(undefined); },
    refused: (reason: unknown) => {
      setServerErrors(serverLocationErrors(reason));
      setNameError(isNameTaken(reason) ? (reason as Error).message : undefined);
      setStale(isStaleSchool(reason));
      setAttention((count) => count + 1);
    },
  };
}
