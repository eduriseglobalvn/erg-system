// Dev fixtures for the AMS portal. Loaded only via `await import()` behind runtimeFixturesEnabled().
import type {
  AmsActivityEntry,
  AmsAsset,
  AmsAssetEvent,
  AmsAuditMissing,
  AmsAuditRound,
  AmsStaffRef,
  AmsCaptureSession,
  AmsCategory,
  AmsContract,
  AmsDashboard,
  AmsDepreciationRow,
  AmsDepreciationSummary,
  AmsIncident,
  AmsInvestment,
  AmsInvestmentLine,
  AmsLot,
  AmsMinutes,
  AmsMovement,
  AmsPrintJob,
  AmsRoleUser,
  AmsRoom,
  AmsSchool,
  AmsSeat,
  AmsSheetLink,
  AmsTask,
  AssetOwnership,
  AssetStatus,
} from "@/features/ams/api/ams-types";

export const amsCategories: AmsCategory[] = [
  { id: "cat-pc", code: "PC", name: "Máy tính để bàn", depreciationMonths: 36 },
  { id: "cat-mh", code: "MH", name: "Màn hình", depreciationMonths: 36 },
  { id: "cat-lt", code: "LT", name: "Laptop", depreciationMonths: 36 },
  { id: "cat-mc", code: "MC", name: "Máy chiếu", depreciationMonths: 48 },
  { id: "cat-sw", code: "SW", name: "Switch mạng", depreciationMonths: 60 },
  { id: "cat-rt", code: "RT", name: "Router / Wi-Fi", depreciationMonths: 60 },
];

const SCHOOL_SEEDS: Array<Pick<AmsSchool, "id" | "name" | "address" | "onboardState" | "openIncidents">> = [
  { id: "sch-nguyen-du", name: "THCS Nguyễn Du", address: "Quận 1", onboardState: "reconciled", openIncidents: 2 },
  { id: "sch-tran-phu", name: "THCS Trần Phú", address: "Quận 10", onboardState: "labelling", openIncidents: 3 },
  { id: "sch-le-van-tam", name: "TH Lê Văn Tám", address: "Quận 3", onboardState: "reconciled", openIncidents: 6 },
  { id: "sch-kim-dong", name: "TH Kim Đồng", address: "Quận 5", onboardState: "reconciled", openIncidents: 4 },
  { id: "sch-chu-van-an", name: "THCS Chu Văn An", address: "Quận 11", onboardState: "in_book", openIncidents: 2 },
  { id: "sch-vo-thi-sau", name: "TH Võ Thị Sáu", address: "Quận 7", onboardState: "not_started", openIncidents: 1 },
];

const MODELS: Record<string, { model: string; cost: number; prefix: string }> = {
  "cat-pc": { model: "HP ProDesk 400 G9", cost: 12150000, prefix: "4CE3251K" },
  "cat-mh": { model: "Dell P2422H 24 inch", cost: 3200000, prefix: "CN0P24" },
  "cat-lt": { model: "Dell Latitude 3440", cost: 16800000, prefix: "LT3440" },
  "cat-mc": { model: "Epson EB-X49", cost: 11500000, prefix: "EPX49" },
  "cat-sw": { model: "TP-Link TL-SG1024D", cost: 1450000, prefix: "SG1024" },
  "cat-rt": { model: "Ubiquiti UniFi U6 Lite", cost: 2900000, prefix: "U6LITE" },
};

const pad = (n: number, width = 4) => String(n).padStart(width, "0");

/** Months elapsed from the month after `purchase` up to 2026-11 (fixture clock). */
function monthsSince(purchase: string) {
  const [y, m] = purchase.split("-").map(Number);
  return Math.max(0, (2026 - y) * 12 + (11 - m));
}

function makeAssets(): AmsAsset[] {
  const plan: Array<[string, number]> = [["cat-pc", 48], ["cat-mh", 40], ["cat-lt", 12], ["cat-mc", 8], ["cat-sw", 6], ["cat-rt", 6]];
  const statuses: AssetStatus[] = ["deployed", "deployed", "deployed", "deployed", "in_stock", "deployed", "in_repair", "deployed"];
  const ownerships: AssetOwnership[] = ["partnership", "rental", "partnership", "unassigned", "partnership", "sold"];
  const assets: AmsAsset[] = [];
  let seq = 301;
  for (const [categoryId, count] of plan) {
    const category = amsCategories.find((c) => c.id === categoryId)!;
    const spec = MODELS[categoryId];
    for (let i = 0; i < count; i += 1, seq += 1) {
      const school = SCHOOL_SEEDS[i % SCHOOL_SEEDS.length];
      const status = statuses[(i + seq) % statuses.length];
      const placed = status === "deployed" || status === "in_repair";
      const purchaseDate = i % 3 === 0 ? "2025-08-12" : i % 3 === 1 ? "2025-11-03" : "2026-03-20";
      const cost = spec.cost;
      const accumulated = Math.min(cost, Math.round((cost / category.depreciationMonths) * monthsSince(purchaseDate)));
      const code = `ERG-${category.code}-${pad(seq)}`;
      assets.push({
        id: `ast-${pad(seq)}`,
        code,
        qrToken: `qr${pad(seq)}x${(seq * 7919) % 9973}`,
        categoryId,
        categoryName: category.name,
        model: spec.model,
        serial: i % 11 === 5 ? null : `${spec.prefix}${(seq * 37 + 100).toString(36).toUpperCase()}`,
        boardUuid: categoryId === "cat-pc" ? `4C4C4544-0000-1000-8000-${pad(seq, 12)}` : null,
        status,
        ownership: placed ? ownerships[i % ownerships.length] : "unassigned",
        schoolId: placed ? school.id : null,
        schoolName: placed ? school.name : null,
        roomId: placed && categoryId !== "cat-lt" ? `room-${school.id}-1` : null,
        roomName: placed && categoryId !== "cat-lt" ? "Phòng máy 1" : null,
        seatNo: placed && categoryId === "cat-pc" ? (i % 40) + 1 : null,
        contractId: placed ? "ct-hdlk-2025-05" : null,
        contractCode: placed ? "HĐLK-2025-05" : null,
        lotId: "lot-2026-020",
        lotCode: "PN-2026-020",
        ownerUserName: categoryId === "cat-lt" ? "Nguyễn Thị Lan" : null,
        ownerUserId: categoryId === "cat-lt" ? "staff-lan" : null,
        purchaseDate,
        acceptanceDate: placed ? "2025-08-25" : null,
        cost,
        bookValue: cost - accumulated,
        warrantyUntil: i % 4 === 0 ? "2026-12-15" : "2028-08-12",
        labelState: i % 5 === 0 ? "none" : i % 5 === 1 ? "printed" : "paired",
        note: null,
        accessories: categoryId === "cat-pc" ? [{ kind: "monitor", serial: `MON-${i}` }] : [],
        disposedOn: status === "lost" || status === "retired" ? "2026-10-02" : null,
        depreciationMonths: category.depreciationMonths,
      });
    }
  }
  return assets;
}

export const amsAssets: AmsAsset[] = makeAssets();

export const amsSchools: AmsSchool[] = SCHOOL_SEEDS.map((seed) => {
  const own = amsAssets.filter((a) => a.schoolId === seed.id);
  return {
    ...seed,
    roomCount: 2,
    assetCount: own.length,
    bookValue: own.reduce((sum, a) => sum + (a.bookValue ?? 0), 0),
    contractCount: seed.id === "sch-chu-van-an" ? 2 : 1,
    cost: own.reduce((sum, a) => sum + (a.cost ?? 0), 0),
    monthlyFee: seed.id === "sch-chu-van-an" ? 6500000 : 0,
  };
});

function makeRoom(schoolId: string, index: number): AmsRoom {
  const seats: AmsSeat[] = Array.from({ length: 40 }, (_, i) => {
    const seatNo = i + 1;
    const assetIds = amsAssets.filter((a) => a.roomId === `room-${schoolId}-${index}` && a.seatNo === seatNo).map((a) => a.id);
    const state: AmsSeat["state"] = !assetIds.length ? "empty" : seatNo % 17 === 0 ? "error" : seatNo % 9 === 0 ? "warn" : "ok";
    return { seatNo, assetIds, state };
  });
  return { id: `room-${schoolId}-${index}`, schoolId, name: `Phòng máy ${index}`, seatCount: 40, rows: 5, cols: 8, seats };
}

export const amsRooms: AmsRoom[] = SCHOOL_SEEDS.flatMap((s) => [makeRoom(s.id, 1), makeRoom(s.id, 2)]);

export const amsLots: AmsLot[] = [
  {
    id: "lot-2026-020",
    code: "PN-2026-020",
    supplier: "Công ty TNHH Thiết bị Minh Phát",
    invoiceNo: "0001284",
    purchaseDate: "2026-03-20",
    lineCount: 2,
    totalCost: 12 * 16800000 + 40 * 12150000,
    lines: [
      { categoryId: "cat-lt", model: "Dell Latitude 3440", quantity: 12, unitCost: 16800000, warrantyMonths: 24 },
      { categoryId: "cat-pc", model: "HP ProDesk 400 G9", quantity: 40, unitCost: 12150000, warrantyMonths: 36 },
    ],
  },
  {
    id: "lot-2025-014",
    code: "PN-2025-014",
    supplier: "Công ty CP Công nghệ Á Châu",
    invoiceNo: "0000731",
    purchaseDate: "2025-08-12",
    lineCount: 1,
    totalCost: 40 * 3200000,
    lines: [{ categoryId: "cat-mh", model: "Dell P2422H 24 inch", quantity: 40, unitCost: 3200000, warrantyMonths: 36 }],
  },
];

export const amsContracts: AmsContract[] = [
  { id: "ct-hdlk-2025-05", code: "HĐLK-2025-05", kind: "partnership", schoolId: "sch-tran-phu", schoolName: "THCS Trần Phú", startDate: "2025-08-25", endDate: "2028-08-24", assetCount: 84, monthlyFee: null, status: "active", documentUrl: null, documentName: null, assetCost: 1260000000, assetBookValue: 840000000 },
  { id: "ct-hdt-2026-03", code: "HĐT-2026-03", kind: "rental", schoolId: "sch-chu-van-an", schoolName: "THCS Chu Văn An", startDate: "2026-02-01", endDate: "2027-01-31", assetCount: 42, monthlyFee: 6500000, status: "active", documentUrl: null, documentName: null, assetCost: 1260000000, assetBookValue: 840000000 },
  { id: "ct-hdlk-2025-02", code: "HĐLK-2025-02", kind: "partnership", schoolId: "sch-nguyen-du", schoolName: "THCS Nguyễn Du", startDate: "2025-03-01", endDate: "2028-02-28", assetCount: 96, monthlyFee: null, status: "active", documentUrl: null, documentName: null, assetCost: 1260000000, assetBookValue: 840000000 },
  { id: "ct-hdm-2026-01", code: "HĐM-2026-01", kind: "sale", schoolId: "sch-vo-thi-sau", schoolName: "TH Võ Thị Sáu", startDate: "2026-09-10", endDate: null, assetCount: 82, monthlyFee: null, status: "draft", documentUrl: null, documentName: null, assetCost: 1260000000, assetBookValue: 840000000 },
];

export const amsMovements: AmsMovement[] = [
  { id: "mv-031", code: "PX-2026-031", kind: "handover", status: "installing", fromLabel: "Kho ERG", toLabel: "TH Võ Thị Sáu · Phòng máy 1", schoolId: "sch-vo-thi-sau", assetCount: 82, createdAt: "2026-11-24T08:30:00+07:00", createdByName: "Phạm Thu Hằng", minutesId: null, signatureUrl: null },
  { id: "mv-030", code: "PX-2026-030", kind: "recall", status: "signed", fromLabel: "TH Kim Đồng", toLabel: "Kho ERG", schoolId: "sch-kim-dong", assetCount: 5, createdAt: "2026-11-18T14:00:00+07:00", createdByName: "Đinh Quốc Huy", minutesId: "min-018", signatureUrl: null },
  { id: "mv-029", code: "PX-2026-029", kind: "transfer", status: "pending_approval", fromLabel: "THCS Nguyễn Du", toLabel: "THCS Chu Văn An", schoolId: "sch-chu-van-an", assetCount: 10, createdAt: "2026-11-20T09:15:00+07:00", createdByName: "Hoàng Đức Mạnh", minutesId: null, signatureUrl: null },
  { id: "mv-028", code: "PX-2026-028", kind: "lend", status: "approved", fromLabel: "Kho ERG", toLabel: "Nguyễn Thị Lan (laptop)", schoolId: null, assetCount: 1, createdAt: "2026-11-12T10:00:00+07:00", createdByName: "Phạm Thu Hằng", minutesId: null, signatureUrl: null },
  { id: "mv-027", code: "PX-2026-027", kind: "handover", status: "draft", fromLabel: "Kho ERG", toLabel: "TH Lê Văn Tám", schoolId: "sch-le-van-tam", assetCount: 8, createdAt: "2026-11-10T16:45:00+07:00", createdByName: "Vũ Trọng Nghĩa", minutesId: null, signatureUrl: null },
];

export const amsMinutes: AmsMinutes[] = [
  { id: "min-018", code: "BB-2026-018", movementId: "mv-030", title: "Biên bản thu hồi 5 thiết bị · TH Kim Đồng", signedAt: "2026-11-18T16:30:00+07:00", signerName: "Cô Trần Thị Hạnh", fileUrl: null },
  { id: "min-017", code: "BB-2026-017", movementId: "mv-026", title: "Biên bản bàn giao 42 máy · THCS Chu Văn An", signedAt: "2026-02-01T15:00:00+07:00", signerName: "Thầy Lê Quang Vinh", fileUrl: null },
];

export const amsIncidents: AmsIncident[] = [
  { id: "inc-198", code: "SC-2026-198", assetId: "ast-0312", assetCode: "ERG-PC-0312", schoolName: "TH Lê Văn Tám", title: "Máy không lên nguồn", severity: "high", status: "open", reportedAt: "2026-11-29T09:10:00+07:00", reporterName: "Cô Nguyễn Thu", assigneeName: null, source: "qr", schoolId: "sch-le-van-tam", resolvedAt: null, resolution: null, repairCost: null },
  { id: "inc-197", code: "SC-2026-197", assetId: "ast-0325", assetCode: "ERG-PC-0325", schoolName: "TH Lê Văn Tám", title: "Chuột và bàn phím không nhận", severity: "low", status: "assigned", reportedAt: "2026-11-28T14:20:00+07:00", reporterName: "Cô Nguyễn Thu", assigneeName: "Vũ Trọng Nghĩa", source: "qr", schoolId: "sch-le-van-tam", resolvedAt: null, resolution: null, repairCost: null },
  { id: "inc-196", code: "SC-2026-196", assetId: "ast-0341", assetCode: "ERG-MH-0341", schoolName: "THCS Trần Phú", title: "Màn hình sọc ngang", severity: "medium", status: "in_progress", reportedAt: "2026-11-27T10:00:00+07:00", reporterName: "Thầy Hà Văn Sơn", assigneeName: "Đinh Quốc Huy", source: "staff", schoolId: "sch-tran-phu", resolvedAt: null, resolution: null, repairCost: null },
  { id: "inc-195", code: "SC-2026-195", assetId: "ast-0398", assetCode: "ERG-MC-0398", schoolName: "TH Kim Đồng", title: "Máy chiếu mờ, cần thay bóng", severity: "medium", status: "waiting_parts", reportedAt: "2026-11-24T08:00:00+07:00", reporterName: "Kiểm kê Q5", assigneeName: "Vũ Trọng Nghĩa", source: "audit", schoolId: "sch-kim-dong", resolvedAt: null, resolution: null, repairCost: null },
  { id: "inc-190", code: "SC-2026-190", assetId: "ast-0305", assetCode: "ERG-PC-0305", schoolName: "THCS Nguyễn Du", title: "Cài lại Windows", severity: "low", status: "resolved", reportedAt: "2026-11-15T11:00:00+07:00", reporterName: "Cô Phạm Hoa", assigneeName: "Hoàng Đức Mạnh", source: "qr", schoolId: "sch-nguyen-du", resolvedAt: "2026-11-17T15:00:00+07:00", resolution: "Thay ổ cứng SSD, cài lại Windows", repairCost: 4200000 },
];

export const amsAuditRounds: AmsAuditRound[] = [
  { id: "aud-2026-q4-nd", code: "KK-2026-Q4-01", schoolId: "sch-nguyen-du", schoolName: "THCS Nguyễn Du", status: "done", expected: 96, found: 94, missing: 2, extra: 1, dueDate: "2026-11-15" },
  { id: "aud-2026-q4-tp", code: "KK-2026-Q4-02", schoolId: "sch-tran-phu", schoolName: "THCS Trần Phú", status: "in_progress", expected: 84, found: 61, missing: 0, extra: 0, dueDate: "2026-12-05" },
  { id: "aud-2026-q4-kd", code: "KK-2026-Q4-03", schoolId: "sch-kim-dong", schoolName: "TH Kim Đồng", status: "planned", expected: 70, found: 0, missing: 0, extra: 0, dueDate: "2026-12-20" },
];

export const amsPrintJobs: AmsPrintJob[] = [
  { id: "pj-014", code: "IT-2026-014", title: "In 82 tem cho đợt BG-2026-011", labelCount: 82, printedAt: "2026-11-29T16:20:00+07:00", pairedCount: 61, damagedCount: 2, order: "seat" },
  { id: "pj-013", code: "IT-2026-013", title: "12 laptop lô PN-2026-020", labelCount: 12, printedAt: "2026-11-20T10:00:00+07:00", pairedCount: 12, damagedCount: 0, order: "code" },
  { id: "pj-012", code: "IT-2026-012", title: "In lại 5 tem rách · Nguyễn Du", labelCount: 5, printedAt: "2026-11-18T09:30:00+07:00", pairedCount: 5, damagedCount: 0, order: "code" },
  { id: "pj-011", code: "IT-2026-011", title: "84 máy đang dùng · Trần Phú", labelCount: 84, printedAt: "2026-11-10T14:00:00+07:00", pairedCount: 71, damagedCount: 3, order: "serial" },
];

export const amsCaptureSession: AmsCaptureSession = {
  id: "cap-pm1",
  code: "TP-PM1-7K4Q",
  schoolName: "THCS Trần Phú",
  roomName: "Phòng máy 1",
  expiresAt: "2026-12-01T08:00:00+07:00",
  rows: [
    { hostName: "PM1-01", serial: "4CE3251K7B", boardUuid: "4C4C4544-…-7B32", model: "HP ProDesk 400 G9", assetCode: "ERG-PC-0301", seatNo: 1, result: "match" },
    { hostName: "PM1-02", serial: "4CE3251K7C", boardUuid: "4C4C4544-…-7C32", model: "HP ProDesk 400 G9", assetCode: "ERG-PC-0302", seatNo: 2, result: "match" },
    { hostName: "PM1-03", serial: "4CE3251K81", boardUuid: "4C4C4544-…-8132", model: "HP ProDesk 400 G9", assetCode: "ERG-PC-0303", seatNo: 3, result: "filled" },
    { hostName: "PM1-17", serial: null, boardUuid: "03000200-…-0009", model: "Máy lắp ráp · H610M", assetCode: "ERG-PC-0317", seatNo: 17, result: "no_serial" },
    { hostName: "PM1-22", serial: "4CE3251K9D", boardUuid: "4C4C4544-…-9D32", model: "HP ProDesk 400 G9", assetCode: null, seatNo: 22, result: "mismatch" },
    { hostName: "PM1-31", serial: "4CE3251KA4", boardUuid: "4C4C4544-…-A432", model: "HP ProDesk 400 G9", assetCode: null, seatNo: null, result: "unknown" },
    { hostName: "PM1-40", serial: null, boardUuid: null, model: null, assetCode: "ERG-PC-0340", seatNo: 40, result: "pending" },
  ],
};

export const amsTasks: AmsTask[] = [
  { id: "tsk-1", kind: "incident", title: "Máy không lên nguồn · ERG-PC-0312", schoolName: "TH Lê Văn Tám", dueAt: "2026-11-30T17:00:00+07:00", status: "todo", refId: "inc-198" },
  { id: "tsk-2", kind: "install", title: "Lắp 82 máy theo phiếu PX-2026-031", schoolName: "TH Võ Thị Sáu", dueAt: "2026-12-02T12:00:00+07:00", status: "doing", refId: "mv-031" },
  { id: "tsk-3", kind: "audit", title: "Kiểm kê Phòng máy 1", schoolName: "THCS Trần Phú", dueAt: "2026-12-05T17:00:00+07:00", status: "doing", refId: "aud-2026-q4-tp" },
  { id: "tsk-4", kind: "label", title: "Dán và đối chiếu 21 tem còn lại", schoolName: "TH Võ Thị Sáu", dueAt: null, status: "todo", refId: "pj-014" },
];

export const amsSheetLinks: AmsSheetLink[] = [
  { id: "sh-1", title: "Sổ tài sản ERG AMS", url: "https://docs.google.com/spreadsheets/d/ams-so-tai-san", tabs: ["Tài sản", "Trường", "Phiếu xuất"], lastRunAt: "2026-11-30T06:00:00+07:00", lastStatus: "ok", schedule: "Hằng ngày 06:00" },
  { id: "sh-2", title: "Báo cáo khấu hao tháng", url: "https://docs.google.com/spreadsheets/d/ams-khau-hao", tabs: ["Khấu hao"], lastRunAt: "2026-11-01T06:00:00+07:00", lastStatus: "error", schedule: "Đầu tháng" },
];

export const amsRoleUsers: AmsRoleUser[] = [
  { id: "u-1", name: "Phạm Thu Hằng", email: "hang.pham@erg.edu.vn", role: "admin", schoolNames: [] },
  { id: "u-2", name: "Hoàng Đức Mạnh", email: "manh.hoang@erg.edu.vn", role: "manager", schoolNames: ["THCS Nguyễn Du"] },
  { id: "u-3", name: "Đinh Quốc Huy", email: "huy.dinh@erg.edu.vn", role: "it_staff", schoolNames: ["THCS Trần Phú", "THCS Chu Văn An"] },
  { id: "u-4", name: "Vũ Trọng Nghĩa", email: "nghia.vu@erg.edu.vn", role: "it_staff", schoolNames: ["TH Lê Văn Tám", "TH Kim Đồng"] },
];

export const amsAssetEvents: AmsAssetEvent[] = [
  { id: "ev-1", assetId: "ast-0301", at: "2026-11-29T16:25:00+07:00", kind: "label_paired", title: "Ghép tem với serial 4CE3251K7B", actorName: "Đinh Quốc Huy", refCode: "IT-2026-014" },
  { id: "ev-2", assetId: "ast-0312", at: "2026-11-29T09:10:00+07:00", kind: "incident", title: "Báo sự cố: máy không lên nguồn", actorName: "Cô Nguyễn Thu", refCode: "SC-2026-198" },
  { id: "ev-3", assetId: "ast-0301", at: "2025-08-25T15:00:00+07:00", kind: "moved", title: "Bàn giao cho THCS Trần Phú · Phòng máy 1", actorName: "Phạm Thu Hằng", refCode: "PX-2025-004" },
  { id: "ev-4", assetId: "ast-0301", at: "2025-08-12T10:00:00+07:00", kind: "created", title: "Nhập kho từ lô PN-2025-014", actorName: "Phạm Thu Hằng", refCode: "PN-2025-014" },
];

export const amsDashboard: AmsDashboard = {
  assetTotal: amsAssets.length,
  deployed: amsAssets.filter((a) => a.status === "deployed").length,
  inStock: amsAssets.filter((a) => a.status === "in_stock").length,
  inRepair: amsAssets.filter((a) => a.status === "in_repair").length,
  bookValue: amsAssets.reduce((sum, a) => sum + (a.bookValue ?? 0), 0),
  openIncidents: amsIncidents.filter((i) => i.status !== "resolved").length,
  schoolsOnboarded: amsSchools.filter((s) => s.onboardState === "reconciled").length,
  schoolsTotal: amsSchools.length,
  recentEvents: amsAssetEvents.slice(0, 3),
  cost: amsAssets.reduce((sum, a) => sum + (a.cost ?? 0), 0),
};

const investmentLine = (list: AmsAsset[], repairCost = 0): AmsInvestmentLine => {
  const cost = list.reduce((sum, a) => sum + (a.cost ?? 0), 0);
  const bookValue = list.reduce((sum, a) => sum + (a.bookValue ?? 0), 0);
  return { assetCount: list.length, uncostedCount: list.filter((a) => a.cost == null).length, cost, accumulated: cost - bookValue, bookValue, repairCost };
};
const onBooks = amsAssets.filter((a) => a.status !== "lost" && a.status !== "retired" && a.ownership !== "sold");

export const amsInvestment: AmsInvestment = {
  total: investmentLine(onBooks, 4200000),
  stock: investmentLine(onBooks.filter((a) => !a.schoolId)),
  disposed: investmentLine(amsAssets.filter((a) => !onBooks.includes(a))),
  monthlyFee: 6500000,
  schools: amsSchools.map((s, i) => {
    const figures = investmentLine(onBooks.filter((a) => a.schoolId === s.id), i === 0 ? 4200000 : 0);
    const monthlyFee = s.monthlyFee ?? 0;
    return { schoolId: s.id, schoolName: s.name, figures, monthlyFee, paybackMonths: monthlyFee > 0 ? Math.ceil(figures.cost / monthlyFee) : null, contractCount: s.contractCount };
  }),
  categories: amsCategories.map((c) => ({ categoryId: c.id, categoryName: c.name, figures: investmentLine(onBooks.filter((a) => a.categoryId === c.id)) })),
  years: [{ year: 2025, assetCount: 180, cost: 2160000000 }, { year: 2026, assetCount: 120, cost: 1440000000 }],
};

export function amsDepreciationRows(): AmsDepreciationRow[] {
  return amsAssets.map((a) => {
    const months = amsCategories.find((c) => c.id === a.categoryId)?.depreciationMonths ?? 36;
    const cost = a.cost ?? 0;
    return { assetId: a.id, assetCode: a.code, categoryName: a.categoryName, cost, monthly: Math.round(cost / months), accumulated: cost - (a.bookValue ?? 0), bookValue: a.bookValue ?? 0, schoolName: a.schoolName };
  });
}

export function amsDepreciationSummary(period: string): AmsDepreciationSummary {
  const rows = amsDepreciationRows();
  const sum = (pick: (r: AmsDepreciationRow) => number) => rows.reduce((total, r) => total + pick(r), 0);
  return { period, closed: period < "2026-11", totalCost: sum((r) => r.cost), accumulated: sum((r) => r.accumulated), bookValue: sum((r) => r.bookValue), thisMonth: sum((r) => r.monthly) };
}

export const amsActivityLog: AmsActivityEntry[] = [
  { id: "log-1", at: "2026-11-29T16:25:00+07:00", actorId: "u-3", actorName: "Đinh Quốc Huy", action: "label.pair", targetType: "asset", targetId: "ast-0301", summary: "Ghép tem với serial 4CE3251K7B" },
  { id: "log-2", at: "2026-11-29T11:02:00+07:00", actorId: "u-1", actorName: "Phạm Thu Hằng", action: "movement.approve", targetType: "movement", targetId: "mv-0032", summary: "Duyệt phiếu bàn giao PX-2026-032" },
  { id: "log-3", at: "2026-11-28T09:40:00+07:00", actorId: "u-2", actorName: "Hoàng Đức Mạnh", action: "asset.delete", targetType: "asset", targetId: "ast-0299", summary: "Xoá tài sản nhập nhầm" },
  { id: "log-4", at: "2026-11-27T15:15:00+07:00", actorId: "u-1", actorName: "Phạm Thu Hằng", action: "role.assign", targetType: "user", targetId: "u-4", summary: "Gán vai trò Nhân viên IT cho Vũ Trọng Nghĩa" },
  { id: "log-5", at: "2026-11-26T08:30:00+07:00", actorId: "u-1", actorName: "Phạm Thu Hằng", action: "depreciation.close", targetType: "depreciation", targetId: "2026-10", summary: "Chốt kỳ khấu hao 10/2026" },
];

export const amsStaff: AmsStaffRef[] = [
  { id: "staff-lan", fullName: "Nguyễn Thị Lan", jobTitle: "Giáo viên Tin học" },
  { id: "staff-huy", fullName: "Đinh Quốc Huy", jobTitle: "IT phần cứng" },
  { id: "staff-nghia", fullName: "Vũ Trọng Nghĩa", jobTitle: "IT phần cứng" },
  { id: "staff-hang", fullName: "Phạm Thu Hằng", jobTitle: "Kế toán" },
];

/** Machines the round has not scanned: the first few booked at its school. */
export const amsAuditMissing = (roundId: string): AmsAuditMissing[] => {
  const round = amsAuditRounds.find((r) => r.id === roundId);
  return amsAssets
    .filter((a) => a.schoolId === round?.schoolId && (a.status === "deployed" || a.status === "in_repair"))
    .slice(0, 3)
    .map((a) => ({ assetId: a.id, code: a.code, categoryName: a.categoryName, model: a.model, serial: a.serial, roomId: a.roomId, roomName: a.roomName, seatNo: a.seatNo, status: a.status }));
};
