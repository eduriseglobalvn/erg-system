import type {
  AmsActivityEntry,
  AmsActivityLogFilter,
  AmsAsset,
  AmsAssetFromLabelInput,
  AmsAssetPatch,
  AmsCategoryInput,
  AmsIncidentPatch,
  AmsInvestment,
  AmsAssetEvent,
  AmsAuditRound,
  AmsAuditRoundInput,
  AmsAuditScanInput,
  AmsBlankLabelBatch,
  AmsBulkUpdateInput,
  AmsCaptureSession,
  AmsCategory,
  AmsContract,
  AmsContractInput,
  AmsCreateLotInput,
  AmsCreateMovementInput,
  AmsDashboard,
  AmsDepreciation,
  AmsIncident,
  AmsLabelLookup,
  AmsLot,
  AmsMinutes,
  AmsMovement,
  AmsMovementTargetStatus,
  AmsOnboardInput,
  AmsOnboardResult,
  AmsPage,
  AmsPairLabelInput,
  AmsPrintJob,
  AmsPublicAsset,
  AmsReportIncidentInput,
  AmsRoleUser,
  AmsRoom,
  AmsRoomInput,
  AmsSchool,
  AmsSheetLink,
  AmsSheetLinkInput,
  AmsSignMovementInput,
  AmsAuditMissing,
  AmsStaffRef,
  AmsTask,
  AssetListFilter,
} from "@/features/ams/api/ams-types";
import { API_ENDPOINTS } from "@/lib/api/api-endpoints";
import { createApiClient } from "@/lib/api/create-api-client";
import type { ContractPath } from "@/lib/api/contract-types";
import { runtimeFixturesEnabled } from "@/lib/runtime-fixtures";

type Fixtures = typeof import("@/test/fixtures/ams-fixtures");

const ams = API_ENDPOINTS.ams;
const FIXTURE_DELAY_MS = 150;
const client = () => createApiClient({ portal: "lms", auth: "required" });
const json = (body: unknown) => JSON.stringify(body);

/** Query string without empty values; "" when nothing is set. */
function searchString(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value !== undefined && value !== "") search.set(key, String(value));
  const text = search.toString();
  return text ? `?${text}` : "";
}

const withQuery = (path: ContractPath, params: Record<string, string | number | undefined>) =>
  `${path}${searchString(params)}` as `${ContractPath}?${string}`;

/** Dev fixtures when enabled, otherwise the REST call. The fixture module is only ever imported inside the gate. */
async function run<T>(fixture: (fx: Fixtures) => T, remote: () => Promise<T>): Promise<T> {
  if (runtimeFixturesEnabled()) {
    const fx = await import("@/test/fixtures/ams-fixtures");
    await new Promise((resolve) => setTimeout(resolve, FIXTURE_DELAY_MS));
    return fixture(fx);
  }
  return remote();
}

function need<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw new Error(`Không tìm thấy ${what}`);
  return value;
}

function filterAssets(all: AmsAsset[], f: AssetListFilter): AmsPage<AmsAsset> {
  const q = f.q?.trim().toLowerCase();
  const hit = all.filter(
    (a) =>
      (!q || [a.code, a.model, a.serial ?? "", a.schoolName ?? ""].some((v) => v.toLowerCase().includes(q))) &&
      (!f.status || a.status === f.status) &&
      (!f.categoryId || a.categoryId === f.categoryId) &&
      (!f.schoolId || a.schoolId === f.schoolId) &&
      (!f.ownership || a.ownership === f.ownership),
  );
  const size = f.size ?? 25;
  const page = f.page ?? 0;
  return { items: hit.slice(page * size, page * size + size), total: hit.length, page, size };
}

function filterActivity(all: AmsActivityEntry[], f: AmsActivityLogFilter): { items: AmsActivityEntry[]; total: number } {
  const actor = f.actor?.trim().toLowerCase();
  const hit = all.filter(
    (e) => (!actor || e.actorName.toLowerCase().includes(actor)) && (!f.from || e.at.slice(0, 10) >= f.from) && (!f.to || e.at.slice(0, 10) <= f.to),
  );
  const size = f.size ?? 25;
  const page = f.page ?? 0;
  return { items: hit.slice(page * size, page * size + size), total: hit.length };
}

const post = <T>(path: ContractPath, body: unknown) => client().request<T>(path, { method: "POST", body: json(body) });

export const amsApi = {
  dashboard: (): Promise<AmsDashboard> => run((fx) => fx.amsDashboard, () => client().request(ams.dashboard)),
  listAssets: (filter: AssetListFilter = {}): Promise<AmsPage<AmsAsset>> =>
    run(
      (fx) => filterAssets(fx.amsAssets, filter),
      () => client().request(withQuery(ams.assets, { ...filter })),
    ),
  getAsset: (id: string): Promise<AmsAsset> =>
    run((fx) => need(fx.amsAssets.find((a) => a.id === id), "tài sản"), () => client().request(ams.asset(id))),
  assetEvents: (id: string): Promise<AmsAssetEvent[]> =>
    run((fx) => fx.amsAssetEvents.filter((e) => e.assetId === id), () => client().request(ams.assetEvents(id))),
  findByQr: (token: string): Promise<AmsAsset> =>
    run(
      (fx) => need(fx.amsAssets.find((a) => a.qrToken === token || a.code === token), "tài sản theo mã QR"),
      () => client().request(ams.qr(token)),
    ),
  /** No sign-in: the public view of a linked label. */
  publicByToken: (token: string): Promise<AmsPublicAsset> =>
    run(
      (fx) => {
        const a = need(fx.amsAssets.find((x) => x.qrToken === token), "thiết bị");
        return { code: a.code, model: a.model, categoryName: a.categoryName ?? "", schoolName: a.schoolName, status: a.status };
      },
      () => createApiClient({ portal: "lms", auth: "public" }).request(ams.publicQr(token)),
    ),
  listCategories: (): Promise<AmsCategory[]> => run((fx) => fx.amsCategories, () => client().request(ams.categories)),
  listSchools: (): Promise<AmsSchool[]> => run((fx) => fx.amsSchools, () => client().request(ams.schools)),
  getSchool: (id: string): Promise<AmsSchool> =>
    run((fx) => need(fx.amsSchools.find((s) => s.id === id), "trường"), () => client().request(ams.school(id))),
  listRooms: (schoolId: string): Promise<AmsRoom[]> =>
    run((fx) => fx.amsRooms.filter((r) => r.schoolId === schoolId), () => client().request(ams.rooms(schoolId))),
  getRoom: (roomId: string): Promise<AmsRoom> =>
    run((fx) => need(fx.amsRooms.find((r) => r.id === roomId), "phòng máy"), () => client().request(ams.room(roomId))),
  listLots: (): Promise<AmsLot[]> => run((fx) => fx.amsLots, () => client().request(ams.lots)),
  getLot: (id: string): Promise<AmsLot> =>
    run((fx) => need(fx.amsLots.find((l) => l.id === id), "lô mua"), () => client().request(ams.lot(id))),
  listContracts: (): Promise<AmsContract[]> => run((fx) => fx.amsContracts, () => client().request(ams.contracts)),
  listMovements: (kind?: AmsMovement["kind"]): Promise<AmsMovement[]> =>
    run(
      (fx) => fx.amsMovements.filter((m) => !kind || m.kind === kind),
      () => client().request(withQuery(ams.movements, { kind })),
    ),
  getMovement: (id: string): Promise<AmsMovement> =>
    run((fx) => need(fx.amsMovements.find((m) => m.id === id), "phiếu"), () => client().request(ams.movement(id))),
  listMinutes: (): Promise<AmsMinutes[]> => run((fx) => fx.amsMinutes, () => client().request(ams.minutes)),
  listIncidents: (status?: AmsIncident["status"]): Promise<AmsIncident[]> =>
    run(
      (fx) => fx.amsIncidents.filter((i) => !status || i.status === status),
      () => client().request(withQuery(ams.incidents, { status })),
    ),
  getIncident: (id: string): Promise<AmsIncident> =>
    run((fx) => need(fx.amsIncidents.find((i) => i.id === id), "sự cố"), () => client().request(ams.incident(id))),
  listAuditRounds: (): Promise<AmsAuditRound[]> => run((fx) => fx.amsAuditRounds, () => client().request(ams.auditRounds)),
  depreciation: (period: string): Promise<AmsDepreciation> =>
    run(
      (fx) => ({ summary: fx.amsDepreciationSummary(period), rows: fx.amsDepreciationRows() }),
      () => client().request(ams.depreciation(period)),
    ),
  listPrintJobs: (): Promise<AmsPrintJob[]> => run((fx) => fx.amsPrintJobs, () => client().request(ams.printJobs)),
  getPrintJob: (id: string): Promise<AmsPrintJob> =>
    run((fx) => need(fx.amsPrintJobs.find((j) => j.id === id), "lượt in"), () => client().request(ams.printJob(id))),
  getCaptureSession: (id: string): Promise<AmsCaptureSession> =>
    run((fx) => ({ ...fx.amsCaptureSession, id }), () => client().request(ams.captureSession(id))),
  listTasks: (): Promise<AmsTask[]> => run((fx) => fx.amsTasks, () => client().request(ams.tasks)),
  listSheetLinks: (): Promise<AmsSheetLink[]> => run((fx) => fx.amsSheetLinks, () => client().request(ams.sheetLinks)),
  listActivityLog: (filter: AmsActivityLogFilter = {}): Promise<{ items: AmsActivityEntry[]; total: number }> =>
    run((fx) => filterActivity(fx.amsActivityLog, filter), () => client().request(withQuery(ams.activityLog, { ...filter }))),
  listRoleUsers: (): Promise<AmsRoleUser[]> => run((fx) => fx.amsRoleUsers, () => client().request(ams.roleUsers)),

  // Mutations. Fixture mode acknowledges without persisting: the data is static dev data.
  createLot: (input: AmsCreateLotInput): Promise<AmsLot> =>
    run(
      (fx) => ({ ...input, id: "lot-new", code: "PN-2026-021", lineCount: input.lines.length, totalCost: fx.amsLots[0].totalCost }),
      () => post(ams.lots, input),
    ),
  bulkUpdateAssets: (input: AmsBulkUpdateInput): Promise<void> =>
    run(() => undefined, () => post(ams.assetsBulk, input)),
  createMovement: (input: AmsCreateMovementInput): Promise<AmsMovement> =>
    run(
      (fx) => ({ ...fx.amsMovements[0], id: "mv-new", code: "PX-2026-032", kind: input.kind, status: "draft", assetCount: input.assetIds.length }),
      () => post(ams.movements, input),
    ),
  reportIncident: (input: AmsReportIncidentInput): Promise<AmsIncident> =>
    run(
      (fx) => ({ ...fx.amsIncidents[0], id: "inc-new", code: "SC-2026-199", assetId: input.assetId, title: input.title, severity: input.severity, status: "open" }),
      () => post(ams.incidents, input),
    ),
  updateIncident: (id: string, patch: AmsIncidentPatch): Promise<AmsIncident> =>
    run(
      (fx) => ({ ...need(fx.amsIncidents.find((i) => i.id === id), "sự cố"), ...patch }),
      () => client().request(ams.incident(id), { method: "PATCH", body: json(patch) }),
    ),
  pairLabel: (input: AmsPairLabelInput): Promise<void> => run(() => undefined, () => post(ams.labelPair, input)),
  createBlankLabels: (count: number): Promise<AmsBlankLabelBatch> =>
    run(
      () => ({ batchCode: "NHAN-2026-001", tokens: Array.from({ length: count }, (_, i) => `blank${String(i + 1).padStart(17, "A")}`) }),
      () => post(ams.labelsBlank, { count }),
    ),
  lookupLabel: (token: string): Promise<AmsLabelLookup> =>
    run(
      (fx) => {
        const asset = fx.amsAssets.find((a) => a.qrToken === token);
        if (asset) return { state: "linked" as const, assetId: asset.id, assetCode: asset.code };
        return { state: token.startsWith("blank") ? ("blank" as const) : ("unknown" as const), assetId: null, assetCode: null };
      },
      () => client().request(ams.label(token)),
    ),
  createAssetFromLabel: (token: string, input: AmsAssetFromLabelInput): Promise<AmsAsset> =>
    run(
      (fx) => ({ ...fx.amsAssets[0], id: "asset-new", qrToken: token, model: input.model, serial: input.serial, accessories: input.accessories }),
      () => post(ams.labelAsset(token), input),
    ),
  recordAuditScan: (input: AmsAuditScanInput): Promise<AmsAuditRound> =>
    run((fx) => fx.amsAuditRounds[0], () => post(ams.auditScan, input)),
  onboardAssets: (input: AmsOnboardInput): Promise<AmsOnboardResult> =>
    run(() => ({ created: input.rows.length, skipped: 0 }), () => post(ams.onboard, input)),
  closeDepreciation: (period: string): Promise<AmsDepreciation> =>
    run((fx) => ({ summary: { ...fx.amsDepreciationSummary(period), closed: true }, rows: fx.amsDepreciationRows() }), () => post(ams.depreciationClose(period), {})),

  changeMovementStatus: (id: string, status: AmsMovementTargetStatus): Promise<AmsMovement> =>
    run((fx) => ({ ...need(fx.amsMovements.find((m) => m.id === id), "phiếu"), status }), () => post(ams.movementStatus(id), { status })),
  /** Multipart: the assets only move once this succeeds. */
  signMovement: (id: string, input: AmsSignMovementInput): Promise<AmsMovement> =>
    run(
      (fx) => ({ ...need(fx.amsMovements.find((m) => m.id === id), "phiếu"), status: "signed" as const }),
      () => {
        const form = new FormData();
        form.set("signerName", input.signerName);
        form.set("signature", input.signature, "signature.png");
        if (input.minutes) form.set("minutes", input.minutes, "minutes.pdf");
        return client().request(ams.movementSign(id), { method: "POST", body: form });
      },
    ),
  createAuditRound: (input: AmsAuditRoundInput): Promise<AmsAuditRound> =>
    run((fx) => ({ ...fx.amsAuditRounds[0], id: "audit-new", status: "planned" as const, dueDate: input.dueDate }), () => post(ams.auditRounds, input)),
  auditMissing: (roundId: string): Promise<AmsAuditMissing[]> =>
    run((fx) => fx.amsAuditMissing(roundId), () => client().request(ams.auditRoundMissing(roundId))),
  markAuditLost: (roundId: string, assetIds: string[]): Promise<AmsAuditMissing[]> =>
    run((fx) => fx.amsAuditMissing(roundId).filter((m) => !assetIds.includes(m.assetId)), () => post(ams.auditRoundLost(roundId), { assetIds })),
  staff: (q: string): Promise<AmsStaffRef[]> =>
    run(
      (fx) => fx.amsStaff.filter((s) => s.fullName.toLowerCase().includes(q.trim().toLowerCase())),
      () => client().request(withQuery(ams.staff, { q: q.trim() || undefined })),
    ),
  finishAuditRound: (id: string): Promise<AmsAuditRound> =>
    run((fx) => ({ ...need(fx.amsAuditRounds.find((r) => r.id === id), "đợt kiểm kê"), status: "done" as const }), () => post(ams.auditRoundFinish(id), {})),

  createRoom: (schoolId: string, input: AmsRoomInput): Promise<AmsRoom> =>
    run((fx) => ({ ...fx.amsRooms[0], id: "room-new", schoolId, ...input }), () => post(ams.rooms(schoolId), input)),
  updateRoom: (id: string, input: AmsRoomInput): Promise<AmsRoom> =>
    run((fx) => ({ ...need(fx.amsRooms.find((r) => r.id === id), "phòng máy"), ...input }), () => client().request(ams.room(id), { method: "PATCH", body: json(input) })),
  deleteRoom: (id: string): Promise<void> => run(() => undefined, () => client().request(ams.room(id), { method: "DELETE" })),
  createContract: (input: AmsContractInput): Promise<AmsContract> =>
    run((fx) => ({ ...fx.amsContracts[0], id: "ct-new", ...input }) as AmsContract, () => post(ams.contracts, input)),
  updateContract: (id: string, input: AmsContractInput): Promise<AmsContract> =>
    run((fx) => ({ ...need(fx.amsContracts.find((c) => c.id === id), "hợp đồng"), ...input }) as AmsContract, () => client().request(ams.contract(id), { method: "PATCH", body: json(input) })),
  deleteContract: (id: string): Promise<void> => run(() => undefined, () => client().request(ams.contract(id), { method: "DELETE" })),
  /** Scan goes to Google Drive; the server answers 503 AMS_DRIVE_NOT_CONFIGURED when Drive is not set up. */
  attachContractDocument: (id: string, file: File): Promise<AmsContract> =>
    run(
      (fx) => need(fx.amsContracts.find((c) => c.id === id), "hợp đồng"),
      () => {
        const form = new FormData();
        form.set("file", file);
        return client().request(ams.contractDocument(id), { method: "POST", body: form });
      },
    ),
  updateAsset: (id: string, patch: AmsAssetPatch): Promise<AmsAsset> =>
    run(
      (fx) => ({ ...need(fx.amsAssets.find((a) => a.id === id), "tài sản"), ...patch }),
      () => client().request(ams.asset(id), { method: "PATCH", body: json(patch) }),
    ),
  deleteAsset: (id: string): Promise<void> => run(() => undefined, () => client().request(ams.asset(id), { method: "DELETE" })),
  investment: (): Promise<AmsInvestment> => run((fx) => fx.amsInvestment, () => client().request(ams.investment)),
  createCategory: (input: AmsCategoryInput): Promise<AmsCategory> =>
    run(
      () => ({ id: "cat-new", code: (input.code ?? "").toUpperCase(), name: input.name ?? "", depreciationMonths: input.depreciationMonths ?? 36 }),
      () => post(ams.categories, input),
    ),
  updateCategory: (id: string, input: AmsCategoryInput): Promise<AmsCategory> =>
    run(
      (fx) => ({ ...need(fx.amsCategories.find((c) => c.id === id), "loại thiết bị"), ...input }),
      () => client().request(ams.category(id), { method: "PATCH", body: json(input) }),
    ),
  addSheetLink: (input: AmsSheetLinkInput): Promise<AmsSheetLink> =>
    run((fx) => ({ ...fx.amsSheetLinks[0], id: "sl-new", ...input }), () => post(ams.sheetLinks, input)),
  deleteSheetLink: (id: string): Promise<void> => run(() => undefined, () => client().request(ams.sheetLink(id), { method: "DELETE" })),
};
