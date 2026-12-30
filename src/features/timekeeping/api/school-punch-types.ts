/**
 * The extra punch at school (#584), hand-written from the backend design, section 3.
 * shortcut: replace with `Schemas[...]` once the contract is exported.
 */
export type SchoolSlot = {
  /** Opaque key of a weekly lesson. */
  slotId: string;
  /** 1 = Monday. */
  weekday: number;
  start: string;
  end: string;
  className?: string | null;
  subjectName?: string | null;
  /** No published lesson matches it any more. */
  missing: boolean;
};

export type SchoolAssignmentStatus = "ACTIVE" | "UPCOMING" | "ENDED" | "STOPPED";

export type SchoolAssignment = {
  id: string;
  userId: string;
  userName: string;
  schoolId: string;
  from: string;
  to: string;
  status: SchoolAssignmentStatus;
  slots: readonly SchoolSlot[];
};

export type SchoolAssignmentCommand = { userId: string; schoolId: string; slotIds: string[]; from: string; to: string };
export type SchoolCandidate = { userId: string; userName: string };
export type SchoolPeriodOptions = { hasSite: boolean; slots: readonly SchoolSlot[] };
