import { useState, type ReactNode } from "react";

import type { GraphQlPortal } from "@/lib/graphql-client";

import type { ChatReport } from "../api/chat-api";
import { AdminReportDetail } from "./admin-report-detail";
import { reportPersonLine } from "./admin-report-person";
import { MasterDetail } from "./chat-master-detail";

type ReportsQuery = { data?: ChatReport[] | null; isError: boolean; isLoading: boolean; refetch: () => unknown };

/** The reported messages and the one picked; IT and homeroom teachers share it. */
export function ReportBoard({ portal, query, empty, emptyDescription, extra }: {
  portal: GraphQlPortal;
  query: ReportsQuery;
  empty: string;
  emptyDescription?: string;
  /** Lines under a row's text. */
  extra?: (report: ChatReport) => ReactNode;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  return (
    <MasterDetail
      detail={selectedId ? <AdminReportDetail key={selectedId} onResolved={() => setSelectedId((current) => (current === selectedId ? null : current))} portal={portal} reportId={selectedId} /> : null}
      empty={empty}
      emptyDescription={emptyDescription}
      error={query.isError}
      hint="Chọn một tin bị báo cáo."
      items={(query.data ?? []).map((r) => ({
        id: r.id,
        title: r.reason,
        meta: reportPersonLine(r.sender),
        text: r.message.body || "Đã gửi một ảnh",
        time: r.createdAt,
        chip: extra?.(r),
        open: () => setSelectedId(r.id),
      }))}
      loading={query.isLoading}
      onBack={() => setSelectedId(null)}
      onRetry={() => void query.refetch()}
      selectedId={selectedId}
    />
  );
}
