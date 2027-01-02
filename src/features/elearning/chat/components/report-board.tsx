import { useState } from "react";

import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ErgSelect } from "@/components/erg-mui/erg-form";
import type { GraphQlPortal } from "@/lib/graphql-client";

import type { ChatReport } from "../api/chat-api";
import { AdminReportDetail } from "./admin-report-detail";
import { offenceLabel, offenceTone } from "./admin-report-person";
import { MasterDetail } from "./chat-master-detail";

type ReportsQuery = { data?: ChatReport[] | null; isError: boolean; isLoading: boolean; refetch: () => unknown };

const ALL = "ALL";

/** The reported messages and the one picked; support staff and homeroom teachers share it. */
export function ReportBoard({ portal, query, empty, emptyDescription }: {
  portal: GraphQlPortal;
  query: ReportsQuery;
  empty: string;
  emptyDescription?: string;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [school, setSchool] = useState(ALL);
  const reports = query.data ?? [];
  const schools = [...new Set(reports.flatMap((r) => r.sender?.schoolName ?? []))].sort((a, b) => a.localeCompare(b, "vi"));
  // The last report of the picked school may have been handled meanwhile.
  const wanted = schools.includes(school) ? school : ALL;
  return (
    <MasterDetail
      detail={selectedId ? <AdminReportDetail key={selectedId} onHandled={() => setSelectedId((current) => (current === selectedId ? null : current))} portal={portal} reportId={selectedId} /> : null}
      empty={empty}
      emptyDescription={emptyDescription}
      error={query.isError}
      header={schools.length > 1 ? (
        <ErgSelect
          label="Trường" onChange={(event) => setSchool(String(event.target.value))} size="small" sx={{ mb: 0.75, mt: 1 }} value={wanted}
          options={[{ label: "Tất cả trường", value: ALL }, ...schools.map((name) => ({ label: name, value: name }))]}
        />
      ) : null}
      hint="Chọn một tin bị báo cáo."
      items={reports.filter((r) => wanted === ALL || r.sender?.schoolName === wanted).map((r) => ({
        id: r.id,
        title: r.sender ? r.sender.displayName || "Chưa có tên" : "Tài khoản đã xoá",
        meta: [r.sender?.classLabel, r.sender?.schoolName].filter(Boolean).join(" · "),
        text: r.reason,
        time: r.createdAt,
        chip: r.resolvedAt ? <ErgStatusChip label="Đã xử lý" tone="success" />
          : r.offenceNo ? <ErgStatusChip dot={false} label={offenceLabel(r.offenceNo)} tone={offenceTone(r.offenceNo)} /> : null,
        open: () => setSelectedId(r.id),
      }))}
      loading={query.isLoading}
      onBack={() => setSelectedId(null)}
      onRetry={() => void query.refetch()}
      selectedId={selectedId}
    />
  );
}
