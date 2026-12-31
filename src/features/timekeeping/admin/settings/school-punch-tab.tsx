import { useState } from "react";
import AddIcon from "@mui/icons-material/Add";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { toast } from "sonner";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { ErgEmptyState, ErgErrorState, ErgSkeleton, ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { formatDateVi } from "@/domain/formatters/format-date";
import { useSchoolAssignments, useStopSchoolAssignment } from "../../api/school-punch-query";
import type { SchoolAssignment } from "../../api/timekeeping-types";
import { useTimekeepingSchools } from "../../api/timekeeping-admin-query";
import { useSites } from "../../api/timekeeping-config-query";
import { requestErrorText } from "../../components/requests/request-model";
import { SchoolFilter } from "../school-filter";
import { useAdminSearch } from "../use-admin-search";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";
import { SchoolPunchDialog } from "./school-punch-dialog";
import { ASSIGNMENT_STATUS, MISSING_SLOT, slotText } from "./school-punch-model";

type Editing = { assignment?: SchoolAssignment } | null;

/** «Chấm tại trường» (#584): who must also punch at a school, for which weekly lessons and until when. */
export function SchoolPunchPanel({ onAddSite }: { onAddSite: () => void }) {
  const { search, update } = useAdminSearch("/employees/timekeeping-settings");
  const schools = useTimekeepingSchools();
  const schoolId = search.schoolId ?? schools.data?.[0]?.id ?? "";
  const list = useSchoolAssignments(schoolId);
  const sites = useSites(schoolId);
  const stop = useStopSchoolAssignment();
  const [editing, setEditing] = useState<Editing>(null);
  const [stopping, setStopping] = useState<SchoolAssignment | null>(null);
  const noSite = sites.data !== undefined && !sites.data.some((site) => site.active !== false);
  const retry = <ErgButton onClick={() => { void schools.refetch(); void list.refetch(); }} variant="outlined">Tải lại</ErgButton>;

  if (schools.isError) return <ErgErrorState action={retry} description="Không tải được danh sách cơ sở." title="Có lỗi xảy ra" />;
  if (schools.isPending) return <ErgSkeleton height={240} />;
  if (!schoolId) return <ErgEmptyState description="Tạo cơ sở trước khi cấu hình chấm công." title="Chưa có cơ sở" />;

  return (
    <Box sx={{ display: "grid", gap: 2 }}>
      <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1.5, justifyContent: "space-between" }}>
        <SchoolFilter onChange={(next) => update({ schoolId: next })} schools={schools.data} value={schoolId} />
        <ErgButton disabled={noSite || !sites.data} onClick={() => setEditing({})} startIcon={<AddIcon />} sx={{ width: { xs: "100%", sm: "auto" } }} variant="contained">Gán người</ErgButton>
      </Box>
      {sites.isError ? (
        <Alert action={<ErgButton onClick={() => void sites.refetch()} variant="text">Tải lại</ErgButton>} severity="error">Không tải được địa điểm của trường.</Alert>
      ) : null}
      {noSite ? (
        <Alert action={<ErgButton onClick={onAddSite} variant="text">Thêm địa điểm</ErgButton>} severity="warning">Trường này chưa có địa điểm chấm công.</Alert>
      ) : null}
      {list.isError ? (
        <ErgErrorState action={retry} description="Không tải được danh sách lượt gán." title="Có lỗi xảy ra" />
      ) : !list.data ? (
        <ErgSkeleton height={160} />
      ) : list.data.length === 0 ? (
        <ErgEmptyState description="Người được gán sẽ chấm thêm vào/ra tại trường. Ngày công không đổi." title="Chưa gán ai" />
      ) : (
        <Box component="ul" sx={{ border: 1, borderColor: "divider", borderRadius: `${ergEnterpriseTokens.radius.card}px`, listStyle: "none", m: 0, p: 0 }}>
          {list.data.map((item) => {
            const running = item.status === "ACTIVE" || item.status === "UPCOMING";
            return (
              <Box component="li" key={item.id} sx={{ alignItems: "center", borderBottom: 1, borderColor: "divider", display: "flex", flexWrap: "wrap", gap: 1.5, justifyContent: "space-between", p: 2, "&:last-child": { borderBottom: 0 } }}>
                <Box sx={{ minWidth: 0, overflowWrap: "anywhere" }}>
                  <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1 }}>
                    <Typography variant="subtitle2">{item.userName}</Typography>
                    <ErgStatusChip {...ASSIGNMENT_STATUS[item.status]} />
                  </Box>
                  {item.slots.map((slot) => (
                    <Box key={slot.slotId} sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1 }}>
                      <Typography variant="body2">{slotText(slot)}</Typography>
                      {slot.missing ? <ErgStatusChip dot={false} label={MISSING_SLOT} tone="warning" /> : null}
                    </Box>
                  ))}
                  <Typography color="text.secondary" variant="body2">{`${formatDateVi(item.from)} – ${formatDateVi(item.to)}`}</Typography>
                </Box>
                {running ? (
                  <Box sx={{ display: "flex", gap: 1 }}>
                    <ErgButton aria-label={`Sửa ${item.userName}`} onClick={() => setEditing({ assignment: item })} variant="text">Sửa</ErgButton>
                    <ErgButton aria-label={`Dừng ${item.userName}`} color="error" onClick={() => setStopping(item)} variant="text">Dừng</ErgButton>
                  </Box>
                ) : null}
              </Box>
            );
          })}
        </Box>
      )}
      {editing ? (
        <SchoolPunchDialog
          assignment={editing.assignment}
          onAddSite={(id) => { update({ schoolId: id }); setEditing(null); onAddSite(); }}
          onClose={() => setEditing(null)}
          schoolId={schoolId}
          schools={schools.data}
        />
      ) : null}
      {stopping ? (
        <ErgConfirmDialog
          confirmLabel="Dừng"
          description={stopping.status === "UPCOMING" ? "Lượt gán này sẽ không được áp dụng." : "Từ lúc này người này không còn lượt chấm tại trường. Lịch sử đã chấm vẫn giữ nguyên."}
          destructive
          loading={stop.isPending}
          onCancel={() => { stop.reset(); setStopping(null); }}
          onConfirm={() => stop.mutate(stopping.id, { onSuccess: () => { toast.success("Đã dừng lượt gán"); setStopping(null); } })}
          open
          title={`Dừng lượt gán của ${stopping.userName}?`}
        >
          {stop.isError ? <Typography color="error" role="alert" sx={{ mt: 2 }} variant="body2">{requestErrorText(stop.error)}</Typography> : null}
        </ErgConfirmDialog>
      ) : null}
    </Box>
  );
}
