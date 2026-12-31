import { useState } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Checkbox from "@mui/material/Checkbox";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import PrintIcon from "@mui/icons-material/Print";
import { useNavigate } from "@tanstack/react-router";

import { ErgButton, ErgSearchField, ErgStatusChip, ergChipTabsSx } from "@/components/erg-mui";
import { useAmsAssets, useAmsPrintJobs } from "@/features/ams/api/ams-query";
import type { AmsAsset, AmsBlankLabelBatch } from "@/features/ams/api/ams-types";
import { AmsCard, AmsPageFrame, AmsQueryState } from "@/features/ams/components/ams-ui";
import { useAmsAccess } from "@/features/ams/hooks/use-ams-access";
import { BlankLabelsDialog } from "@/features/ams/labels/blank-labels-dialog";
import { PrintSheet } from "@/features/ams/labels/print-sheet";
import { formatDateTimeVi } from "@/domain/formatters/format-date";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

const { radius, font } = ergEnterpriseTokens;
type TabKey = "all" | "none";

function AssetPick({ asset, checked, onToggle }: { asset: AmsAsset; checked: boolean; onToggle: () => void }) {
  return (
    <Box
      component="label"
      sx={{ alignItems: "center", bgcolor: checked ? "action.selected" : "background.paper", border: "1px solid", borderColor: checked ? "primary.main" : "divider", borderRadius: `${radius.control}px`, cursor: "pointer", display: "flex", gap: 1, minWidth: 0, p: 1.25 }}
    >
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography noWrap sx={{ fontFamily: font.mono }} title={asset.code} variant="subtitle2">{asset.code}</Typography>
        <Typography color="text.secondary" noWrap title={asset.model} variant="body2">{asset.model}</Typography>
      </Box>
      <Checkbox checked={checked} onChange={onToggle} slotProps={{ input: { "aria-label": `Chọn ${asset.code}` } }} />
    </Box>
  );
}

function RecentJobs() {
  const jobs = useAmsPrintJobs();
  const navigate = useNavigate();
  return (
    <AmsCard title="Lượt in gần đây">
      <AmsQueryState empty={{ title: "Chưa có lượt in nào" }} query={jobs}>
        {(list) => list.map((job) => (
          <ButtonBase
            key={job.id}
            onClick={() => void navigate({ to: "/ams/labels/$jobId", params: { jobId: job.id } })}
            sx={{ alignItems: "center", display: "flex", gap: 1, justifyContent: "space-between", py: 1, textAlign: "left", width: "100%" }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Typography noWrap sx={{ fontFamily: font.mono }} variant="subtitle2">{job.code}</Typography>
              <Typography color="text.secondary" noWrap title={job.title} variant="body2">{job.title}</Typography>
              <Typography color="text.secondary" variant="caption">{job.printedAt ? formatDateTimeVi(job.printedAt) : "Chưa in"}</Typography>
            </Box>
            <ErgStatusChip label={`${job.pairedCount}/${job.labelCount}`} tone={job.pairedCount >= job.labelCount ? "success" : "warning"} />
          </ButtonBase>
        ))}
      </AmsQueryState>
    </AmsCard>
  );
}

export function QrLabelsView() {
  const { canManageLabels } = useAmsAccess();
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<TabKey>("all");
  const [picked, setPicked] = useState<string[]>([]);
  const [blankOpen, setBlankOpen] = useState(false);
  const [blank, setBlank] = useState<AmsBlankLabelBatch | null>(null);
  const query = useAmsAssets({ q, size: 200 });
  const all = query.data?.items ?? [];
  const items = tab === "none" ? all.filter((a) => a.labelState === "none") : all;
  const selected = all.filter((a) => picked.includes(a.id));
  const toggle = (id: string) => { setBlank(null); setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id])); };
  return (
    <AmsPageFrame
      actions={canManageLabels ? (
        <>
          <ErgButton leadingIcon={<PrintIcon />} onClick={() => setBlankOpen(true)} variant="outlined">In tem trắng</ErgButton>
          <ErgButton disabled={selected.length === 0 || blank !== null} leadingIcon={<PrintIcon />} onClick={() => window.print()}>{`In ${selected.length} tem đã chọn`}</ErgButton>
        </>
      ) : undefined}
      crumb="Tài sản"
      description="Dán tem lên máy. Quét bằng app hoặc camera thường đều mở đúng tài sản"
      title="Tem QR"
    >
      <Box sx={{ alignItems: "start", display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", lg: "2fr 1fr" } }}>
        <AmsCard title="Tem tài sản">
          <Tabs onChange={(_, v: TabKey) => setTab(v)} scrollButtons={false} sx={[ergChipTabsSx, { mb: 2 }]} value={tab} variant="scrollable">
            <Tab label={`Tất cả ${all.length}`} value="all" />
            <Tab label={`Chưa in lần nào ${all.filter((a) => a.labelState === "none").length}`} value="none" />
          </Tabs>
          <Box sx={{ alignItems: "center", display: "flex", gap: 1, mb: 2 }}>
            <ErgSearchField onChange={(e) => setQ(e.target.value)} placeholder="Tìm mã, tên" value={q} />
            <ErgButton onClick={() => setPicked(items.map((a) => a.id))} sx={{ flexShrink: 0 }} variant="outlined">Chọn tất cả đang lọc</ErgButton>
          </Box>
          <AmsQueryState empty={{ title: "Chưa có tài sản nào để in tem" }} query={query}>
            <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))", xl: "repeat(3, minmax(0, 1fr))" } }}>
              {items.map((a) => <AssetPick asset={a} checked={picked.includes(a.id)} key={a.id} onToggle={() => toggle(a.id)} />)}
            </Box>
          </AmsQueryState>
        </AmsCard>
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
          {blank ? (
            <AmsCard action={<ErgButton onClick={() => window.print()} variant="outlined">In tờ này</ErgButton>} subtitle={`${blank.tokens.length} tem trắng`} title="Tem trắng">
              <PrintSheet cells={blank.tokens.map((t) => ({ kind: "label", code: blank.batchCode, hint: "Chưa gắn máy", qrToken: t }))} />
            </AmsCard>
          ) : selected.length > 0 ? (
            <AmsCard subtitle="A4 đề can 65 tem · 38×21 mm" title="Xem trước">
              <PrintSheet cells={selected.slice(0, 15).map((a) => ({ kind: "label", code: a.code, hint: a.model, qrToken: a.qrToken }))} />
            </AmsCard>
          ) : null}
          <RecentJobs />
        </Box>
      </Box>
      <BlankLabelsDialog onClose={() => setBlankOpen(false)} onCreated={setBlank} open={blankOpen} />
    </AmsPageFrame>
  );
}
