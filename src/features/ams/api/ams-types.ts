export type AssetStatus = "in_stock" | "deployed" | "in_repair" | "lent" | "lost" | "retired";
export type AssetOwnership = "unassigned" | "partnership" | "rental" | "sold";

export interface AmsCategory {
  id: string;
  /** "PC", "MH", "LT", "MC", "SW", "RT" */
  code: string;
  name: string;
  depreciationMonths: number;
}

export interface AmsAsset {
  id: string;
  /** ERG-PC-0301 */
  code: string;
  qrToken: string;
  categoryId: string;
  categoryName: string;
  model: string;
  serial: string | null;
  boardUuid: string | null;
  status: AssetStatus;
  ownership: AssetOwnership;
  schoolId: string | null;
  schoolName: string | null;
  roomId: string | null;
  roomName: string | null;
  seatNo: number | null;
  contractId: string | null;
  contractCode: string | null;
  lotId: string | null;
  lotCode: string | null;
  ownerUserName: string | null;
  /** The staff account behind `ownerUserName`, when the holder was picked from the accounts. */
  ownerUserId: string | null;
  purchaseDate: string | null;
  acceptanceDate: string | null;
  cost: number | null;
  bookValue: number | null;
  warrantyUntil: string | null;
  labelState: "none" | "printed" | "paired";
  note: string | null;
  accessories: AmsAccessory[];
  /** The day it was lost, retired or sold: off the books from then on. */
  disposedOn: string | null;
  /** Its own useful life, else the category's. */
  depreciationMonths: number | null;
}

export type AmsAccessoryKind = "monitor" | "keyboard" | "mouse" | "other";

export interface AmsAccessory {
  kind: AmsAccessoryKind;
  serial: string | null;
}

export interface AmsAssetEvent {
  id: string;
  assetId: string;
  at: string;
  kind: "created" | "label_paired" | "moved" | "incident" | "repaired" | "audited" | "edited" | "depreciated";
  title: string;
  actorName: string;
  refCode: string | null;
}

export interface AmsSchool {
  id: string;
  name: string;
  address: string;
  roomCount: number;
  assetCount: number;
  bookValue: number | null;
  contractCount: number;
  openIncidents: number;
  onboardState: "not_started" | "in_book" | "labelling" | "reconciled";
  /** What was paid for the machines standing at the school; null without the right to see money totals. */
  cost: number | null;
  /** Monthly fee of the school's running contracts; null without the right to see costs. */
  monthlyFee: number | null;
}

export interface AmsSeat {
  seatNo: number;
  assetIds: string[];
  state: "ok" | "warn" | "error" | "empty";
}

export interface AmsRoom {
  id: string;
  schoolId: string;
  name: string;
  seatCount: number;
  rows: number;
  cols: number;
  seats: AmsSeat[];
}

export interface AmsLotLine {
  categoryId: string;
  model: string;
  quantity: number;
  unitCost: number | null;
  warrantyMonths: number;
}

export interface AmsLot {
  id: string;
  /** PN-2026-020 */
  code: string;
  supplier: string;
  invoiceNo: string;
  purchaseDate: string;
  lineCount: number;
  totalCost: number | null;
  lines: AmsLotLine[];
}

export interface AmsContract {
  id: string;
  code: string;
  kind: "partnership" | "rental" | "sale";
  schoolId: string;
  schoolName: string;
  startDate: string;
  endDate: string | null;
  assetCount: number;
  monthlyFee: number | null;
  status: "draft" | "active" | "ended";
  /** Scanned contract on Google Drive, once uploaded. */
  documentUrl: string | null;
  documentName: string | null;
  /** Price and present value of the machines under the contract; null without the right to see costs. */
  assetCost: number | null;
  assetBookValue: number | null;
}

export interface AmsMovement {
  id: string;
  /** PX-2026-031 */
  code: string;
  kind: "handover" | "recall" | "transfer" | "lend";
  status: "draft" | "pending_approval" | "approved" | "installing" | "signed" | "cancelled";
  fromLabel: string;
  toLabel: string;
  schoolId: string | null;
  assetCount: number;
  createdAt: string;
  createdByName: string;
  minutesId: string | null;
  /** Five-minute signed link; only filled when a single movement is read. */
  signatureUrl: string | null;
}

export interface AmsMinutes {
  id: string;
  /** BB-2026-018 */
  code: string;
  movementId: string;
  title: string;
  signedAt: string | null;
  signerName: string | null;
  fileUrl: string | null;
}

export interface AmsIncident {
  id: string;
  /** SC-2026-198 */
  code: string;
  assetId: string;
  assetCode: string;
  schoolName: string;
  title: string;
  severity: "low" | "medium" | "high";
  status: "open" | "assigned" | "in_progress" | "waiting_parts" | "resolved";
  reportedAt: string;
  reporterName: string;
  assigneeName: string | null;
  source: "qr" | "staff" | "audit";
  /** The school the machine stood at when it was reported. */
  schoolId: string | null;
  resolvedAt: string | null;
  resolution: string | null;
  /** Whole VND; null without the right to see costs. */
  repairCost: number | null;
}

export interface AmsIncidentPatch {
  status?: AmsIncident["status"];
  assigneeName?: string | null;
  severity?: AmsIncident["severity"];
  repairCost?: number;
  resolution?: string;
}

export interface AmsAuditRound {
  id: string;
  code: string;
  schoolId: string;
  schoolName: string;
  status: "planned" | "in_progress" | "done";
  expected: number;
  found: number;
  missing: number;
  extra: number;
  dueDate: string;
}

/** A machine booked at the round's school that the round has not scanned. */
export interface AmsAuditMissing {
  assetId: string;
  code: string;
  categoryName: string | null;
  model: string | null;
  serial: string | null;
  roomId: string | null;
  roomName: string | null;
  seatNo: number | null;
  status: AssetStatus;
}

/** A staff account a machine can be held or borrowed by. */
export interface AmsStaffRef {
  id: string;
  fullName: string;
  jobTitle: string | null;
}

export interface AmsDepreciationRow {
  assetId: string;
  assetCode: string;
  categoryName: string;
  cost: number;
  monthly: number;
  accumulated: number;
  bookValue: number;
  schoolName: string | null;
}

export interface AmsDepreciationSummary {
  /** "2026-11" */
  period: string;
  closed: boolean;
  totalCost: number;
  accumulated: number;
  bookValue: number;
  thisMonth: number;
}

export interface AmsPrintJob {
  id: string;
  /** IT-2026-014 */
  code: string;
  title: string;
  labelCount: number;
  printedAt: string | null;
  pairedCount: number;
  damagedCount: number;
  order: "seat" | "code" | "serial";
}

export interface AmsCaptureRow {
  hostName: string | null;
  serial: string | null;
  boardUuid: string | null;
  model: string | null;
  assetCode: string | null;
  seatNo: number | null;
  result: "match" | "filled" | "no_serial" | "mismatch" | "unknown" | "pending";
}

export interface AmsCaptureSession {
  id: string;
  /** TP-PM1-7K4Q */
  code: string;
  schoolName: string;
  roomName: string;
  expiresAt: string;
  rows: AmsCaptureRow[];
}

export interface AmsTask {
  id: string;
  kind: "incident" | "install" | "audit" | "label";
  title: string;
  schoolName: string;
  dueAt: string | null;
  status: "todo" | "doing" | "done";
  refId: string;
}

export interface AmsDashboard {
  assetTotal: number;
  deployed: number;
  inStock: number;
  inRepair: number;
  bookValue: number | null;
  openIncidents: number;
  schoolsOnboarded: number;
  schoolsTotal: number;
  recentEvents: AmsAssetEvent[];
  /** What was paid for everything still on the books; null like bookValue. */
  cost: number | null;
}

export interface AmsCategoryInput {
  code?: string;
  name?: string;
  depreciationMonths?: number;
}

/** Sums of a group of assets; uncostedCount have no price yet, so the money misses them. */
export interface AmsInvestmentLine {
  assetCount: number;
  uncostedCount: number;
  cost: number;
  accumulated: number;
  bookValue: number;
  repairCost: number;
}

export interface AmsSchoolInvestment {
  schoolId: string;
  schoolName: string;
  figures: AmsInvestmentLine;
  monthlyFee: number;
  /** Months of fee to earn the cost back; null without a fee. */
  paybackMonths: number | null;
  contractCount: number;
}

export interface AmsInvestment {
  /** Everything still ours. */
  total: AmsInvestmentLine;
  /** The part of it standing at no school. */
  stock: AmsInvestmentLine;
  /** Lost, retired or sold; bookValue is what was written off. */
  disposed: AmsInvestmentLine;
  monthlyFee: number;
  schools: AmsSchoolInvestment[];
  categories: Array<{ categoryId: string; categoryName: string | null; figures: AmsInvestmentLine }>;
  years: Array<{ year: number; assetCount: number; cost: number }>;
}

export interface AmsSheetLink {
  id: string;
  title: string;
  url: string;
  tabs: string[];
  lastRunAt: string | null;
  lastStatus: "ok" | "error" | null;
  schedule: string;
}

export interface AmsRoleUser {
  id: string;
  name: string;
  email: string;
  role: "admin" | "manager" | "it_staff";
  schoolNames: string[];
}

export interface AmsPage<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
}

export interface AssetListFilter {
  q?: string;
  status?: AssetStatus;
  categoryId?: string;
  schoolId?: string;
  ownership?: AssetOwnership;
  roomId?: string;
  lotId?: string;
  warranty?: "active" | "expiring" | "expired" | "none";
  page?: number;
  size?: number;
}

/** Null or absent leaves the field unchanged; a blank string clears a text field. */
export type AmsAssetBulkChanges = Partial<Pick<AmsAsset, "ownership" | "contractId" | "ownerUserName" | "warrantyUntil" | "cost" | "note">> & {
  depreciationMonths?: number | null;
};

export interface AmsBulkUpdateInput {
  assetIds: string[];
  changes: AmsAssetBulkChanges;
}

export interface AmsCreateLotInput {
  supplier: string;
  invoiceNo: string;
  purchaseDate: string;
  lines: AmsLotLine[];
}

export interface AmsCreateMovementInput {
  kind: AmsMovement["kind"];
  schoolId: string | null;
  assetIds: string[];
  contractId?: string | null;
  roomId?: string | null;
  note?: string;
  /** Borrower of a lend without a staff account. */
  toName?: string;
  /** Borrower of a lend: a staff account. */
  toUserId?: string;
}

export type AmsMovementTargetStatus = "pending_approval" | "approved" | "installing" | "cancelled";

export interface AmsSignMovementInput {
  signerName: string;
  signature: Blob;
  /** Optional minutes PDF. */
  minutes?: Blob;
}

export interface AmsReportIncidentInput {
  assetId: string;
  title: string;
  severity: AmsIncident["severity"];
  photoCount?: number;
  /** Defaults to staff on the server. */
  source?: AmsIncident["source"];
}

export interface AmsPairLabelInput {
  assetCode: string;
  serial: string;
}

export interface AmsBlankLabelBatch {
  batchCode: string;
  tokens: string[];
}

export interface AmsLabelLookup {
  state: "linked" | "blank" | "unknown";
  assetId: string | null;
  assetCode: string | null;
}

export interface AmsAssetFromLabelInput {
  categoryId: string;
  model: string;
  serial: string;
  schoolId: string;
  roomId: string | null;
  seatNo: number | null;
  status?: "deployed" | "in_repair" | "in_stock";
  accessories: Array<{ kind: AmsAccessoryKind; serial: string }>;
}

export interface AmsAuditScanInput {
  roundId: string;
  roomId: string;
  assetCode: string;
}

export interface AmsAuditRoundInput {
  schoolId: string;
  dueDate: string;
}

export interface AmsRoomInput {
  name?: string;
  seatCount?: number;
  rows?: number;
  cols?: number;
}

export interface AmsContractInput {
  kind?: AmsContract["kind"];
  schoolId?: string;
  startDate?: string;
  endDate?: string | null;
  monthlyFee?: number | null;
  status?: AmsContract["status"];
  /** On an update: fields to empty on purpose; a field left out stays as it is. */
  clear?: Array<"endDate" | "monthlyFee">;
}

export interface AmsSheetLinkInput {
  title: string;
  url: string;
  tabs: string[];
  schedule: string;
}

/** Null or absent leaves the field unchanged; a blank string clears a text field. Location changes only through movements. */
export interface AmsAssetPatch {
  model?: string;
  serial?: string;
  boardUuid?: string;
  status?: AssetStatus;
  ownership?: AssetOwnership;
  ownerUserName?: string;
  /** A staff account as the holder; wins over `ownerUserName`. */
  ownerUserId?: string;
  contractId?: string;
  purchaseDate?: string;
  acceptanceDate?: string;
  cost?: number;
  depreciationMonths?: number;
  warrantyUntil?: string;
  note?: string;
  /** Fields to empty on purpose; a field left out stays as it is. */
  clear?: Array<"warrantyUntil" | "purchaseDate" | "acceptanceDate" | "depreciationMonths" | "cost">;
}

/** What the unauthenticated QR page may show. */
export interface AmsPublicAsset {
  code: string;
  categoryName: string;
  model: string;
  status: AssetStatus;
  schoolName: string | null;
}

export interface AmsOnboardResult {
  created: number;
  skipped: number;
}

export interface AmsOnboardInput {
  schoolId: string;
  roomId: string | null;
  handoverDate: string;
  rows: Array<{ model: string; serial: string | null; cost: number | null; categoryId: string; seatNo: number | null }>;
}

export interface AmsDepreciation {
  summary: AmsDepreciationSummary;
  rows: AmsDepreciationRow[];
}

export interface AmsActivityEntry {
  id: string;
  at: string;
  actorId: string;
  actorName: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
}

export interface AmsActivityLogFilter {
  page?: number;
  size?: number;
  actor?: string;
  from?: string;
  to?: string;
}
