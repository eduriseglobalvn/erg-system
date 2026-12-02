import Box from "@mui/material/Box";
import { useEffect, useState } from "react";

import { ErgSearchField, ErgSelect } from "@/components/erg-mui";
import { useAmsCategories, useAmsSchools } from "@/features/ams/api/ams-query";
import type { AssetListFilter, AssetOwnership } from "@/features/ams/api/ams-types";
import { ownershipLabel } from "@/features/ams/utils/ams-format";

const OWNERSHIPS: AssetOwnership[] = ["unassigned", "partnership", "rental", "sold"];
const field = { flex: "1 1 160px", minWidth: 0, maxWidth: 240 } as const;

/** Search (debounced) + Loại / Trường / Hình thức. Tình trạng is the tab row above. */
export function AssetFilters({ filter, onChange }: { filter: AssetListFilter; onChange: (patch: Partial<AssetListFilter>) => void }) {
  const categories = useAmsCategories().data ?? [];
  const schools = useAmsSchools().data ?? [];
  const [q, setQ] = useState(filter.q ?? "");
  useEffect(() => {
    const id = window.setTimeout(() => q !== (filter.q ?? "") && onChange({ q: q || undefined }), 250);
    return () => window.clearTimeout(id);
  }, [q, filter.q, onChange]);

  const all = { value: "", label: "Tất cả" };
  return (
    <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1.5, p: 2 }}>
      <ErgSearchField slotProps={{ htmlInput: { "aria-label": "Tìm mã, tên, serial" } }} onChange={(e) => setQ(e.target.value)} placeholder="Tìm mã, tên, serial" sx={{ ...field, maxWidth: 300 }} value={q} />
      <ErgSelect label="Loại" onChange={(e) => onChange({ categoryId: e.target.value || undefined })} options={[all, ...categories.map((c) => ({ value: c.id, label: c.name }))]} size="small" sx={field} value={filter.categoryId ?? ""} />
      <ErgSelect label="Trường" onChange={(e) => onChange({ schoolId: e.target.value || undefined })} options={[all, ...schools.map((s) => ({ value: s.id, label: s.name }))]} size="small" sx={field} value={filter.schoolId ?? ""} />
      <ErgSelect label="Hình thức" onChange={(e) => onChange({ ownership: (e.target.value || undefined) as AssetOwnership | undefined })} options={[all, ...OWNERSHIPS.map((o) => ({ value: o, label: ownershipLabel(o) }))]} size="small" sx={field} value={filter.ownership ?? ""} />
    </Box>
  );
}
