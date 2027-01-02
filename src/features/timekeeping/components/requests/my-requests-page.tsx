import AddIcon from "@mui/icons-material/Add";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgEmptyState, ErgErrorState, ErgSkeleton } from "@/components/erg-mui/erg-feedback";
import { todayInput } from "@/domain/formatters/format-date";
import { useExplanationContext, useMyRequests } from "../../api/timekeeping-request-query";
import { useTimekeepingMonth } from "../../api/timekeeping-query";
import { unitsVi } from "../my-timesheet/timesheet-summary";
import { PunchCard } from "../punch/punch-card";
import { periodOf } from "../punch/punch-format";
import { TimekeepingColumns, TimekeepingPage } from "../timekeeping-page";
import { ChipChoice } from "./chip-choice";
import { RequestListItem } from "./request-list-item";
import { requestErrorText } from "./request-model";
import { useRequestsNav } from "./use-requests-nav";

const FILTERS = [
  { value: "ALL", label: "Tất cả" },
  { value: "PENDING", label: "Chờ duyệt" },
  { value: "APPROVED", label: "Đã duyệt" },
  { value: "REJECTED", label: "Từ chối" },
] as const;
type Filter = (typeof FILTERS)[number]["value"];

function Summary({ title, value, caption }: { title: string; value: string | null; caption: string }) {
  return (
    <Box sx={{ minWidth: 0, px: { xs: 2, md: 2.5 }, py: 1.75 }}>
      <Typography color="text.secondary" component="div" variant="caption">{title}</Typography>
      {value === null ? <ErgSkeleton height={28} /> : <Typography component="div" sx={{ fontVariantNumeric: "tabular-nums" }} variant="h4">{value}</Typography>}
      <Typography color="text.secondary" component="div" variant="caption">{caption}</Typography>
    </Box>
  );
}

/** G06: leave and explanation balances, status filter and the teacher's requests. */
export function MyRequestsPage() {
  const nav = useRequestsNav();
  const [filter, setFilter] = useState<Filter>("ALL");
  const today = todayInput();
  const month = useTimekeepingMonth(periodOf(new Date()));
  const explanation = useExplanationContext(today);
  const list = useMyRequests(filter === "ALL" ? undefined : filter);
  const items = list.data?.items ?? [];
  const remaining = explanation.data?.remaining;

  const balances = (
    <PunchCard sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", lg: "1fr" }, p: 0, "& > * + *": { borderColor: "divider", borderStyle: "solid", borderWidth: { xs: "0 0 0 1px", lg: "1px 0 0" } } }}>
      <Summary
        caption={`Còn trong năm ${today.slice(0, 4)}`}
        title="Phép năm"
        value={month.data ? `${unitsVi(month.data.annualLeaveRemaining)} ngày` : month.isError ? "—" : null}
      />
      <Summary
        // BUG-A-020: a 4xx (e.g. no school with timekeeping) says why instead of a bare dash.
        caption={explanation.isError ? requestErrorText(explanation.error) : `Còn trong T${today.slice(5, 7)}`}
        title="Giải trình"
        value={remaining !== undefined ? `${remaining} lượt` : explanation.isError ? "—" : null}
      />
    </PunchCard>
  );

  return (
    <TimekeepingPage
      actions={<ErgButton onClick={() => nav.toPicker()} startIcon={<AddIcon />} sx={{ minHeight: { xs: 46, md: 40 } }} variant="contained">Tạo đơn</ErgButton>}
      section="requests"
      title="Đơn từ"
    >
      <TimekeepingColumns side={balances} sideFirst>
        <Box sx={{ maxWidth: { md: 440 } }}>
          <ChipChoice hideLabel label="Lọc đơn theo trạng thái" onChange={setFilter} options={FILTERS} segmented value={filter} />
        </Box>
        {list.isError ? (
          <ErgErrorState action={<ErgButton onClick={() => void list.refetch()} variant="outlined">Tải lại</ErgButton>} description="Không tải được danh sách đơn." title="Có lỗi xảy ra" />
        ) : list.isLoading ? (
          <ErgSkeleton height={240} />
        ) : items.length === 0 ? (
          <ErgEmptyState description={filter === "ALL" ? "Bấm Tạo đơn để gửi đơn đầu tiên." : "Không có đơn nào ở trạng thái này."} title="Chưa có đơn nào" />
        ) : (
          <PunchCard component="ul" sx={{ listStyle: "none", m: 0, overflow: "hidden", p: 0 }}>
            {items.map((request) => (
              <Box component="li" key={request.id} sx={{ "& + &": { borderTop: 1, borderColor: "divider" } }}>
                <RequestListItem onOpen={(id) => nav.toDetail(id)} request={request} />
              </Box>
            ))}
          </PunchCard>
        )}
      </TimekeepingColumns>
    </TimekeepingPage>
  );
}
