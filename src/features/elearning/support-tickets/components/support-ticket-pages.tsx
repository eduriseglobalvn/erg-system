import Box from "@mui/material/Box";
import { useState } from "react";

import { ErgSelect } from "@/components/erg-mui/erg-form";
import { ErgPageHeader } from "@/components/erg-mui/erg-page-header";
import { SupportTicketList } from "@/features/elearning/support-tickets/components/support-ticket-list";

const pageSx = { pb: 3, pt: { md: 3, xs: 2 }, px: { md: 4, xs: 2 } } as const;

const FILTERS = { OPEN: "Chưa xử lý", DONE: "Đã xử lý", ALL: "Tất cả" } as const;

/** "Hỗ trợ giáo viên" for the support staff: every ticket of the tenant. */
export function AdminSupportTicketsRoute() {
  const [filter, setFilter] = useState<keyof typeof FILTERS>("OPEN");
  return (
    <Box sx={pageSx}>
      <ErgPageHeader title="Hỗ trợ giáo viên" description="Câu hỏi và báo sai của giáo viên gửi từ Thảo luận. Danh sách có 100 yêu cầu mới nhất." />
      <ErgSelect label="Trạng thái" onChange={(event) => setFilter(event.target.value as keyof typeof FILTERS)} options={Object.entries(FILTERS).map(([value, label]) => ({ label, value }))} size="small" sx={{ maxWidth: 240, mb: 2 }} value={filter} />
      <SupportTicketList empty="Yêu cầu mới của giáo viên sẽ hiện ở đây." keep={(ticket) => filter === "ALL" || ticket.status === filter} portal="lcms" />
    </Box>
  );
}
