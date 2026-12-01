import Box from "@mui/material/Box";
import Step from "@mui/material/Step";
import StepLabel from "@mui/material/StepLabel";
import Stepper from "@mui/material/Stepper";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { ErgButton, ErgEmptyState, ErgStatusChip, ErgTable } from "@/components/erg-mui";
import { useAmsAssets, useAmsBulkUpdateAssetsMutation, useAmsContracts } from "@/features/ams/api/ams-query";
import { BulkEditFields } from "@/features/ams/assets/bulk-edit-fields";
import { buildPlan, describeChanges, draftToChanges, type BulkDraft } from "@/features/ams/assets/bulk-edit-plan";
import { AmsCard, AmsKeyValue, AmsPageFrame, AmsQueryState } from "@/features/ams/components/ams-ui";
import { useAmsAccess } from "@/features/ams/hooks/use-ams-access";

const STEPS = ["Chọn tài sản", "Chọn thay đổi", "Xem trước", "Áp dụng"];
const PREVIEW_ROWS = 10;

/** Ids come from the list page as `?ids=a,b,c` (read non-strictly: the route declares no search schema). */
function useSelectedIds(): string[] {
  const search = useSearch({ strict: false }) as { ids?: unknown };
  return useMemo(() => String(search.ids ?? "").split(",").filter(Boolean), [search.ids]);
}

export function AssetBulkEditView() {
  const ids = useSelectedIds();
  const navigate = useNavigate();
  const { canAdmin, canSeeCost } = useAmsAccess();
  // shortcut: no "by ids" endpoint yet, so load one big page and filter client-side; swap for a ids query when the backend exists.
  const query = useAmsAssets({ size: 1000 });
  const contracts = useAmsContracts().data ?? [];
  const mutation = useAmsBulkUpdateAssetsMutation();
  const [draft, setDraft] = useState<BulkDraft>({ on: {}, values: {} });

  const selected = useMemo(() => {
    const wanted = new Set(ids);
    return (query.data?.items ?? []).filter((a) => wanted.has(a.id));
  }, [ids, query.data]);
  const plan = useMemo(() => buildPlan(selected), [selected]);
  // Selected ids beyond the loaded page: shown as skipped, never silently dropped.
  const missing = ids.length - selected.length;
  const { changes, incomplete } = draftToChanges(draft);
  const contractCode = (id: string) => contracts.find((c) => c.id === id)?.code ?? id;
  const back = () => void navigate({ to: "/ams/assets" });
  const activeStep = ids.length === 0 ? 0 : incomplete ? 1 : 2;

  const apply = async () => {
    await mutation.mutateAsync({ assetIds: plan.changeable.map((a) => a.id), changes });
    toast.success(`Đã áp dụng cho ${plan.changeable.length} tài sản`);
    back();
  };

  const actions = (
    <>
      <ErgButton onClick={back} variant="outlined">Huỷ</ErgButton>
      <ErgButton disabled={incomplete || plan.changeable.length === 0} loading={mutation.isPending} onClick={() => void apply()} variant="contained">
        Áp dụng cho {plan.changeable.length} tài sản
      </ErgButton>
    </>
  );

  return (
    <AmsPageFrame actions={actions} crumb="Tài sản / Sửa hàng loạt" description="Dùng khi chuyển cả lô sang cho thuê, đổi hợp đồng, đổi người phụ trách, sửa thời gian khấu hao" title={`Sửa ${ids.length} tài sản cùng lúc`}>
      <Stepper activeStep={activeStep} alternativeLabel sx={{ mb: 2 }}>
        {STEPS.map((s) => <Step key={s}><StepLabel>{s}</StepLabel></Step>)}
      </Stepper>
      {ids.length === 0 ? (
        <ErgEmptyState action={<ErgButton onClick={back} variant="outlined">Về danh sách tài sản</ErgButton>} description="Chọn tài sản ở danh sách rồi bấm Sửa hàng loạt." title="Chưa chọn tài sản nào" />
      ) : (
        <AmsQueryState query={query}>
          <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 1fr) minmax(0, 1.4fr)" } }}>
            <Box sx={{ display: "grid", gap: 2, minWidth: 0 }}>
              <AmsCard subtitle="Lấy từ danh sách tài sản" title="1 · Tài sản được chọn">
                <AmsKeyValue label="Khớp" value={`${selected.length} tài sản`} />
                <AmsKeyValue label="Sẽ đổi" value={plan.changeable.length} />
                <AmsKeyValue label="Bỏ qua" value={plan.skipped.length + missing} />
              </AmsCard>
              <BulkEditFields contracts={contracts} draft={draft} onChange={setDraft} showCost={canAdmin && canSeeCost} />
            </Box>
            <AmsCard padded={false} subtitle="Chưa ghi gì cho tới khi bấm Áp dụng" title="3 · Xem trước">
              <ErgTable size="small">
                <TableHead><TableRow><TableCell>Mã</TableCell><TableCell>Thay đổi</TableCell><TableCell>Kết quả</TableCell></TableRow></TableHead>
                <TableBody>
                  {plan.changeable.slice(0, PREVIEW_ROWS).map((a) => (
                    <TableRow key={a.id}>
                      <TableCell>{a.code}</TableCell>
                      <TableCell sx={{ maxWidth: 360 }}>
                        {incomplete ? <Typography color="text.secondary" variant="body2">Chưa chọn thay đổi</Typography> : describeChanges(a, changes, contractCode).map((l) => <Typography key={l} noWrap title={l} variant="body2">{l}</Typography>)}
                      </TableCell>
                      <TableCell><ErgStatusChip label="Sẽ đổi" tone="success" /></TableCell>
                    </TableRow>
                  ))}
                  {plan.changeable.length > PREVIEW_ROWS ? (
                    <TableRow><TableCell align="center" colSpan={3}>… {plan.changeable.length - PREVIEW_ROWS} dòng giống vậy …</TableCell></TableRow>
                  ) : null}
                  {plan.skipped.map(({ asset, reason }) => (
                    <TableRow key={asset.id}>
                      <TableCell>{asset.code}</TableCell>
                      <TableCell>{reason}</TableCell>
                      <TableCell><ErgStatusChip label="Bỏ qua" tone="warning" /></TableCell>
                    </TableRow>
                  ))}
                  {missing > 0 ? (
                    <TableRow>
                      <TableCell>{missing} tài sản</TableCell>
                      <TableCell>Không tải được (ngoài 1000 tài sản đầu). Lọc hẹp danh sách rồi chọn lại.</TableCell>
                      <TableCell><ErgStatusChip label="Bỏ qua" tone="warning" /></TableCell>
                    </TableRow>
                  ) : null}
                </TableBody>
              </ErgTable>
              <Typography color="text.secondary" sx={{ p: 2 }} variant="caption">Cả {plan.changeable.length} dòng cùng thành công hoặc cùng không đổi gì.</Typography>
            </AmsCard>
          </Box>
        </AmsQueryState>
      )}
    </AmsPageFrame>
  );
}
