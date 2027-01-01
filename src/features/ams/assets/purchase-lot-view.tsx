import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlineRounded";
import Box from "@mui/material/Box";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import { useForm, useStore } from "@tanstack/react-form";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { ErgButton, ErgIconButton, ErgSelect, ErgTable, ErgTextField } from "@/components/erg-mui";
import { todayInput } from "@/domain/formatters/format-date";
import { useAmsCategories, useAmsCreateLotMutation, useAmsLots } from "@/features/ams/api/ams-query";
import type { AmsLotLine } from "@/features/ams/api/ams-types";
import { lotTotals, validLines } from "@/features/ams/assets/lot-totals";
import { AmsCard, AmsKeyValue, AmsPageFrame } from "@/features/ams/components/ams-ui";
import { useAmsAccess } from "@/features/ams/hooks/use-ams-access";
import { formatVnd } from "@/features/ams/utils/ams-format";

const blankLine = (categoryId = ""): AmsLotLine => ({ categoryId, model: "", quantity: 1, unitCost: null, warrantyMonths: 36 });
const num = (v: string) => (v === "" ? 0 : Number(v));

export function PurchaseLotView() {
  const navigate = useNavigate();
  const { canEditCost, canSeeCost } = useAmsAccess();
  const categories = useAmsCategories().data ?? [];
  const recent = useAmsLots().data?.slice(0, 3) ?? [];
  const create = useAmsCreateLotMutation();
  const [attempted, setAttempted] = useState(false);
  const form = useForm({ defaultValues: { supplier: "", invoiceNo: "", purchaseDate: todayInput(), lines: [blankLine()] } });
  const values = useStore(form.store, (s) => s.values);
  const lines = validLines(values.lines);
  const { assets, total } = lotTotals(lines);
  const invalid = !values.supplier.trim() || !values.invoiceNo.trim() || !values.purchaseDate || lines.length === 0;

  const setLine = (i: number, patch: Partial<AmsLotLine>) => form.setFieldValue("lines", values.lines.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const submit = async () => {
    setAttempted(true);
    if (invalid) return;
    await create.mutateAsync({ supplier: values.supplier.trim(), invoiceNo: values.invoiceNo.trim(), purchaseDate: values.purchaseDate, lines });
    toast.success(`Đã nhập kho ${assets} tài sản`);
    void navigate({ to: "/ams/assets" });
  };
  const err = (bad: boolean) => (attempted && bad ? { error: true, helperText: "Bắt buộc" } : {});

  return (
    <AmsPageFrame
      actions={<ErgButton loading={create.isPending} onClick={() => void submit()} variant="contained">Nhập kho {assets} tài sản</ErgButton>}
      crumb="Tài sản / Nhập lô mua"
      description="Một hoá đơn mua sinh ra nhiều tài sản; tiền mua ghi một lần ở đây và chia về từng máy"
      title="Nhập lô mua"
    >
      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 2fr) minmax(0, 1fr)" } }}>
        <Box sx={{ display: "grid", gap: 2, minWidth: 0 }}>
          <AmsCard title="Hoá đơn">
            <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(3, minmax(0, 1fr))" } }}>
              <ErgTextField label="Nhà cung cấp" onChange={(e) => form.setFieldValue("supplier", e.target.value)} value={values.supplier} {...err(!values.supplier.trim())} />
              <ErgTextField label="Số hoá đơn" onChange={(e) => form.setFieldValue("invoiceNo", e.target.value)} value={values.invoiceNo} {...err(!values.invoiceNo.trim())} />
              <ErgTextField label="Ngày mua" onChange={(e) => form.setFieldValue("purchaseDate", e.target.value)} slotProps={{ inputLabel: { shrink: true } }} type="date" value={values.purchaseDate} {...err(!values.purchaseDate)} />
            </Box>
          </AmsCard>

          <AmsCard action={<ErgButton onClick={() => form.setFieldValue("lines", [...values.lines, blankLine(categories[0]?.id)])} size="small" variant="outlined">Thêm dòng</ErgButton>} padded={false} subtitle="Mỗi dòng là một model; số lượng bao nhiêu thì tạo bấy nhiêu tài sản" title="Dòng hàng">
            <Box sx={{ overflowX: "auto" }}>
              <ErgTable size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Loại</TableCell><TableCell>Model</TableCell><TableCell>SL</TableCell>
                    {canEditCost ? <TableCell>Đơn giá (gồm VAT)</TableCell> : null}
                    <TableCell>Bảo hành (tháng)</TableCell><TableCell><span hidden>Xoá</span></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {values.lines.map((l, i) => (
                    <TableRow key={i}>
                      <TableCell sx={{ minWidth: 180 }}><ErgSelect aria-label={`Loại dòng ${i + 1}`} onChange={(e) => setLine(i, { categoryId: e.target.value })} options={categories.map((c) => ({ value: c.id, label: c.name }))} size="small" value={l.categoryId} /></TableCell>
                      <TableCell sx={{ minWidth: 200 }}><ErgTextField aria-label={`Model dòng ${i + 1}`} onChange={(e) => setLine(i, { model: e.target.value })} size="small" value={l.model} /></TableCell>
                      <TableCell sx={{ minWidth: 90 }}><ErgTextField aria-label={`Số lượng dòng ${i + 1}`} onChange={(e) => setLine(i, { quantity: num(e.target.value) })} size="small" type="number" value={l.quantity} /></TableCell>
                      {canEditCost ? <TableCell sx={{ minWidth: 150 }}><ErgTextField aria-label={`Đơn giá dòng ${i + 1}`} onChange={(e) => setLine(i, { unitCost: e.target.value === "" ? null : num(e.target.value) })} size="small" type="number" value={l.unitCost ?? ""} /></TableCell> : null}
                      <TableCell sx={{ minWidth: 100 }}><ErgTextField aria-label={`Bảo hành dòng ${i + 1}`} onChange={(e) => setLine(i, { warrantyMonths: num(e.target.value) })} size="small" type="number" value={l.warrantyMonths} /></TableCell>
                      <TableCell><ErgIconButton disabled={values.lines.length === 1} label={`Xoá dòng ${i + 1}`} onClick={() => form.setFieldValue("lines", values.lines.filter((_, j) => j !== i))}><DeleteOutlineIcon fontSize="small" /></ErgIconButton></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </ErgTable>
            </Box>
          </AmsCard>
        </Box>

        <Box sx={{ display: "grid", gap: 2, minWidth: 0 }}>
          <AmsCard title="Tóm tắt lô">
            <AmsKeyValue label="Tài sản sẽ tạo" value={assets} />
            {canSeeCost ? <AmsKeyValue label="Tổng hoá đơn" value={formatVnd(total)} /> : null}
            <AmsKeyValue label="Nơi nhập" value="Kho trung tâm" />
          </AmsCard>
          <AmsCard title="Các lô gần đây">
            {recent.length === 0 ? <AmsKeyValue label="Chưa có lô nào" value="—" /> : recent.map((lot) => (
              <AmsKeyValue key={lot.id} label={`${lot.code} · ${lot.supplier}`} value={canSeeCost ? formatVnd(lot.totalCost) : `${lot.lineCount} dòng`} />
            ))}
          </AmsCard>
        </Box>
      </Box>
    </AmsPageFrame>
  );
}
