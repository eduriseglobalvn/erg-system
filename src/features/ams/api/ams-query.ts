import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { amsApi } from "@/features/ams/api/ams-api";
import type { AmsActivityLogFilter, AmsIncident, AmsMovement, AssetListFilter } from "@/features/ams/api/ams-types";
import { QUERY_POLICIES } from "@/lib/query-policy";

export const amsKeys = {
  all: ["ams"] as const,
  dashboard: () => [...amsKeys.all, "dashboard"] as const,
  assets: (filter: AssetListFilter) => [...amsKeys.all, "assets", filter] as const,
  asset: (id: string) => [...amsKeys.all, "asset", id] as const,
  assetEvents: (id: string) => [...amsKeys.all, "asset", id, "events"] as const,
  label: (token: string) => [...amsKeys.all, "label", token] as const,
  public: (token: string) => [...amsKeys.all, "public", token] as const,
  qr: (token: string) => [...amsKeys.all, "qr", token] as const,
  categories: () => [...amsKeys.all, "categories"] as const,
  schools: () => [...amsKeys.all, "schools"] as const,
  school: (id: string) => [...amsKeys.all, "school", id] as const,
  rooms: (schoolId: string) => [...amsKeys.all, "school", schoolId, "rooms"] as const,
  room: (roomId: string) => [...amsKeys.all, "room", roomId] as const,
  lots: () => [...amsKeys.all, "lots"] as const,
  lot: (id: string) => [...amsKeys.all, "lot", id] as const,
  contracts: () => [...amsKeys.all, "contracts"] as const,
  movements: (kind?: AmsMovement["kind"]) => [...amsKeys.all, "movements", kind ?? "all"] as const,
  movement: (id: string) => [...amsKeys.all, "movement", id] as const,
  minutes: () => [...amsKeys.all, "minutes"] as const,
  incidents: (status?: AmsIncident["status"]) => [...amsKeys.all, "incidents", status ?? "all"] as const,
  incident: (id: string) => [...amsKeys.all, "incident", id] as const,
  auditRounds: () => [...amsKeys.all, "audit-rounds"] as const,
  auditMissing: (roundId: string) => [...amsKeys.all, "audit-missing", roundId] as const,
  staff: (q: string) => [...amsKeys.all, "staff", q] as const,
  depreciation: (period: string) => [...amsKeys.all, "depreciation", period] as const,
  printJobs: () => [...amsKeys.all, "print-jobs"] as const,
  printJob: (id: string) => [...amsKeys.all, "print-job", id] as const,
  captureSession: (id: string) => [...amsKeys.all, "capture", id] as const,
  tasks: () => [...amsKeys.all, "tasks"] as const,
  sheetLinks: () => [...amsKeys.all, "sheet-links"] as const,
  activityLog: (filter: AmsActivityLogFilter) => [...amsKeys.all, "activity-log", filter] as const,
  roleUsers: () => [...amsKeys.all, "role-users"] as const,
  investment: () => [...amsKeys.all, "investment"] as const,
};

const live = { staleTime: QUERY_POLICIES.transactional.staleTime, gcTime: QUERY_POLICIES.transactional.gcTime };
const reference = { staleTime: QUERY_POLICIES.reference.staleTime, gcTime: QUERY_POLICIES.reference.gcTime };

export const useAmsDashboard = () => useQuery({ queryKey: amsKeys.dashboard(), queryFn: () => amsApi.dashboard(), ...live });
export const useAmsAssets = (filter: AssetListFilter = {}) => useQuery({ queryKey: amsKeys.assets(filter), queryFn: () => amsApi.listAssets(filter), ...live });
export const useAmsAsset = (id: string) => useQuery({ queryKey: amsKeys.asset(id), queryFn: () => amsApi.getAsset(id), enabled: Boolean(id), ...live });
export const useAmsAssetEvents = (id: string) => useQuery({ queryKey: amsKeys.assetEvents(id), queryFn: () => amsApi.assetEvents(id), enabled: Boolean(id), ...live });
export const useAmsAssetByQr = (token: string) => useQuery({ queryKey: amsKeys.qr(token), queryFn: () => amsApi.findByQr(token), enabled: Boolean(token), retry: false, ...live });
export const useAmsLabelLookup = (token: string) => useQuery({ queryKey: amsKeys.label(token), queryFn: () => amsApi.lookupLabel(token), enabled: Boolean(token), retry: false, ...live });
export const useAmsPublicAsset = (token: string) => useQuery({ queryKey: amsKeys.public(token), queryFn: () => amsApi.publicByToken(token), enabled: Boolean(token), retry: false, ...live });
export const useAmsCategories = () => useQuery({ queryKey: amsKeys.categories(), queryFn: () => amsApi.listCategories(), ...reference });
export const useAmsSchools = () => useQuery({ queryKey: amsKeys.schools(), queryFn: () => amsApi.listSchools(), ...live });
export const useAmsSchool = (id: string) => useQuery({ queryKey: amsKeys.school(id), queryFn: () => amsApi.getSchool(id), enabled: Boolean(id), ...live });
export const useAmsRooms = (schoolId: string) => useQuery({ queryKey: amsKeys.rooms(schoolId), queryFn: () => amsApi.listRooms(schoolId), enabled: Boolean(schoolId), ...live });
export const useAmsRoom = (roomId: string) => useQuery({ queryKey: amsKeys.room(roomId), queryFn: () => amsApi.getRoom(roomId), enabled: Boolean(roomId), ...live });
export const useAmsLots = () => useQuery({ queryKey: amsKeys.lots(), queryFn: () => amsApi.listLots(), ...live });
export const useAmsLot = (id: string) => useQuery({ queryKey: amsKeys.lot(id), queryFn: () => amsApi.getLot(id), enabled: Boolean(id), ...live });
export const useAmsContracts = () => useQuery({ queryKey: amsKeys.contracts(), queryFn: () => amsApi.listContracts(), ...live });
export const useAmsMovements = (kind?: AmsMovement["kind"]) => useQuery({ queryKey: amsKeys.movements(kind), queryFn: () => amsApi.listMovements(kind), ...live });
export const useAmsMovement = (id: string) => useQuery({ queryKey: amsKeys.movement(id), queryFn: () => amsApi.getMovement(id), enabled: Boolean(id), ...live });
export const useAmsMinutes = () => useQuery({ queryKey: amsKeys.minutes(), queryFn: () => amsApi.listMinutes(), ...live });
export const useAmsIncidents = (status?: AmsIncident["status"]) => useQuery({ queryKey: amsKeys.incidents(status), queryFn: () => amsApi.listIncidents(status), ...live });
export const useAmsIncident = (id: string) => useQuery({ queryKey: amsKeys.incident(id), queryFn: () => amsApi.getIncident(id), enabled: Boolean(id), ...live });
export const useAmsAuditMissing = (roundId: string) =>
  useQuery({ queryKey: amsKeys.auditMissing(roundId), queryFn: () => amsApi.auditMissing(roundId), enabled: Boolean(roundId) });
export const useAmsStaff = (q: string, enabled = true) =>
  useQuery({ queryKey: amsKeys.staff(q), queryFn: () => amsApi.staff(q), enabled, staleTime: 60_000 });
export const useAmsAuditRounds = () => useQuery({ queryKey: amsKeys.auditRounds(), queryFn: () => amsApi.listAuditRounds(), ...live });
export const useAmsDepreciation = (period: string) => useQuery({ queryKey: amsKeys.depreciation(period), queryFn: () => amsApi.depreciation(period), enabled: Boolean(period), ...live });
export const useAmsPrintJobs = () => useQuery({ queryKey: amsKeys.printJobs(), queryFn: () => amsApi.listPrintJobs(), ...live });
export const useAmsPrintJob = (id: string) => useQuery({ queryKey: amsKeys.printJob(id), queryFn: () => amsApi.getPrintJob(id), enabled: Boolean(id), ...live });
export const useAmsCaptureSession = (id: string) => useQuery({ queryKey: amsKeys.captureSession(id), queryFn: () => amsApi.getCaptureSession(id), enabled: Boolean(id), refetchInterval: 10_000 });
export const useAmsTasks = () => useQuery({ queryKey: amsKeys.tasks(), queryFn: () => amsApi.listTasks(), ...live });
export const useAmsSheetLinks = () => useQuery({ queryKey: amsKeys.sheetLinks(), queryFn: () => amsApi.listSheetLinks(), ...live });
export const useAmsActivityLog = (filter: AmsActivityLogFilter) => useQuery({ queryKey: amsKeys.activityLog(filter), queryFn: () => amsApi.listActivityLog(filter), ...live });
export const useAmsInvestment = () => useQuery({ queryKey: amsKeys.investment(), queryFn: () => amsApi.investment(), ...live });
export const useAmsRoleUsers = () => useQuery({ queryKey: amsKeys.roleUsers(), queryFn: () => amsApi.listRoleUsers(), ...live });

/** Every AMS mutation refreshes all AMS reads: the lists are small and the screens cross-reference each other. */
function useAmsMutation<TVars, TData>(mutationFn: (vars: TVars) => Promise<TData>, meta?: { silent: true }) {
  const queryClient = useQueryClient();
  // onSettled: a multi-step mutation can fail after its first write, so the lists refresh either way.
  return useMutation({ mutationFn, meta, onSettled: () => queryClient.invalidateQueries({ queryKey: amsKeys.all }) });
}

type Api = typeof amsApi;
export const useAmsCreateLotMutation = () => useAmsMutation((input: Parameters<Api["createLot"]>[0]) => amsApi.createLot(input));
export const useAmsBulkUpdateAssetsMutation = () => useAmsMutation((input: Parameters<Api["bulkUpdateAssets"]>[0]) => amsApi.bulkUpdateAssets(input));
/** Both callers are "send for approval": the backend creates a draft, so the submit step follows. */
export const useAmsCreateMovementMutation = () =>
  useAmsMutation(async (input: Parameters<Api["createMovement"]>[0]) => {
    const draft = await amsApi.createMovement(input);
    try {
      return await amsApi.changeMovementStatus(draft.id, "pending_approval");
    } catch (error) {
      // Don't leave an orphan draft behind; the original error still reaches the caller/toast.
      await amsApi.changeMovementStatus(draft.id, "cancelled").catch(() => undefined);
      throw error;
    }
  });
export const useAmsSignMovementMutation = () =>
  useAmsMutation((vars: { id: string; input: Parameters<Api["signMovement"]>[1] }) => amsApi.signMovement(vars.id, vars.input));
export const useAmsReportIncidentMutation = () => useAmsMutation((input: Parameters<Api["reportIncident"]>[0]) => amsApi.reportIncident(input));
export const useAmsUpdateIncidentMutation = () =>
  useAmsMutation((vars: { id: string; patch: Parameters<Api["updateIncident"]>[1] }) => amsApi.updateIncident(vars.id, vars.patch));
export const useAmsPairLabelMutation = () => useAmsMutation((input: Parameters<Api["pairLabel"]>[0]) => amsApi.pairLabel(input));
export const useAmsMarkAuditLostMutation = () =>
  useAmsMutation((vars: { roundId: string; assetIds: string[] }) => amsApi.markAuditLost(vars.roundId, vars.assetIds));
export const useAmsRecordAuditScanMutation = () => useAmsMutation((input: Parameters<Api["recordAuditScan"]>[0]) => amsApi.recordAuditScan(input));
export const useAmsOnboardAssetsMutation = () => useAmsMutation((input: Parameters<Api["onboardAssets"]>[0]) => amsApi.onboardAssets(input));
export const useAmsCloseDepreciationMutation = () => useAmsMutation((period: string) => amsApi.closeDepreciation(period));
export const useAmsUpdateAssetMutation = () =>
  useAmsMutation((vars: { id: string; patch: Parameters<Api["updateAsset"]>[1] }) => amsApi.updateAsset(vars.id, vars.patch));
export const useAmsDeleteAssetMutation = () => useAmsMutation((id: string) => amsApi.deleteAsset(id));
export const useAmsCreateCategoryMutation = () => useAmsMutation((input: Parameters<Api["createCategory"]>[0]) => amsApi.createCategory(input));
export const useAmsUpdateCategoryMutation = () =>
  useAmsMutation((vars: { id: string; input: Parameters<Api["updateCategory"]>[1] }) => amsApi.updateCategory(vars.id, vars.input));
export const useAmsCreateAuditRoundMutation = () => useAmsMutation((input: Parameters<Api["createAuditRound"]>[0]) => amsApi.createAuditRound(input));
export const useAmsFinishAuditRoundMutation = () => useAmsMutation((id: string) => amsApi.finishAuditRound(id));
export const useAmsCreateRoomMutation = () =>
  useAmsMutation((vars: { schoolId: string; input: Parameters<Api["createRoom"]>[1] }) => amsApi.createRoom(vars.schoolId, vars.input));
export const useAmsUpdateRoomMutation = () =>
  useAmsMutation((vars: { id: string; input: Parameters<Api["updateRoom"]>[1] }) => amsApi.updateRoom(vars.id, vars.input));
export const useAmsDeleteRoomMutation = () => useAmsMutation((id: string) => amsApi.deleteRoom(id));
export const useAmsCreateContractMutation = () => useAmsMutation((input: Parameters<Api["createContract"]>[0]) => amsApi.createContract(input));
export const useAmsUpdateContractMutation = () =>
  useAmsMutation((vars: { id: string; input: Parameters<Api["updateContract"]>[1] }) => amsApi.updateContract(vars.id, vars.input));
export const useAmsDeleteContractMutation = () => useAmsMutation((id: string) => amsApi.deleteContract(id));
export const useAmsAttachContractDocumentMutation = () =>
  useAmsMutation((vars: { id: string; file: File }) => amsApi.attachContractDocument(vars.id, vars.file));
export const useCreateBlankLabels = () => useAmsMutation((count: number) => amsApi.createBlankLabels(count));
export const useCreateAssetFromLabel = () =>
  useAmsMutation((vars: { token: string; input: Parameters<Api["createAssetFromLabel"]>[1] }) => amsApi.createAssetFromLabel(vars.token, vars.input), { silent: true }); // the form shows its own message
