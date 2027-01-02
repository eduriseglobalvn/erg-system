import { useState } from "react";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import PetsRoundedIcon from "@mui/icons-material/PetsRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Tab from "@mui/material/Tab";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TablePagination from "@mui/material/TablePagination";
import TableRow from "@mui/material/TableRow";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

import { ErgEmptyState, ErgErrorState, ErgSkeleton } from "@/components/erg-mui/erg-feedback";
import { ErgBar, ErgStatCards, ergCardSx } from "@/components/erg-mui/erg-card-parts";
import { ErgSearchField, ErgSelect } from "@/components/erg-mui/erg-form";
import { ErgDataTableShell, ErgTable, ErgTableToolbar } from "@/components/erg-mui/erg-table";
import { ergChipTabsSx } from "@/components/erg-mui/erg-tabs";
import { formatDateViHcm, todayInput } from "@/domain/formatters/format-date";
import { classLeaderboardKeys, loadPetRoster, type LeaderboardClass } from "@/features/elearning/class-leaderboard/api/class-leaderboard-api";
import { eggText, filterPetRoster, NO_FILTER, petRosterRows, petRosterSheet, petState, speciesCounts, type PetRosterFilter, type PetRosterRow } from "@/features/elearning/class-leaderboard/pet-roster-model";
import { EggFigure, PetFigure } from "@/features/elearning/student-pet/components/pet-art";
import { PET_SPECIES, speciesName, tierOf, TIER_LABELS, type PetTier } from "@/features/elearning/student-pet/pet-model";
import type { GraphQlPortal } from "@/lib/graphql-client";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";
import { ergPetShopTokens as shop } from "@/themes/erg-pet-shop-tokens";

const PAGE_SIZE = 50;
const TIERS = Object.keys(TIER_LABELS) as PetTier[];

function TierChip({ tier }: { tier: PetTier }) {
  return <Box component="span" sx={{ ...t.type.label, bgcolor: shop.hatch[tier].mid, borderRadius: `${t.radius.chip}px`, color: "common.white", px: 1, py: 0.25, whiteSpace: "nowrap" }}>{TIER_LABELS[tier]}</Box>;
}

async function exportExcel(rows: readonly PetRosterRow[]) {
  try {
    const XLSX = await import("xlsx");
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(petRosterSheet(rows)), "PET");
    XLSX.writeFile(workbook, `pet-hoc-sinh-${todayInput()}.xlsx`);
  } catch {
    toast.error("Không xuất được file Excel. Thử lại.");
  }
}

function PetList({ row }: { row: PetRosterRow }) {
  if (!row.species.length) return <Typography variant="body2" sx={{ color: "text.secondary" }}>Chưa mở trứng nào</Typography>;
  return (
    <Box component="ul" sx={{ display: "flex", flexWrap: "wrap", gap: 1.5, listStyle: "none", m: 0, p: 0 }}>
      {row.species.map((pet) => {
        const tier = tierOf(pet.species);
        return (
          <Box component="li" key={pet.species} sx={{ alignItems: "center", display: "flex", gap: 1, minWidth: 220 }}>
            <PetFigure hatched species={pet.species} stage={4} size={44} view="loop" />
            <Box sx={{ display: "grid", gap: 0.25, justifyItems: "start" }}>
              <Box sx={{ alignItems: "center", display: "flex", gap: 0.75 }}>
                <Typography noWrap variant="body2">{speciesName(pet.species)}</Typography>
                {tier ? <TierChip tier={tier} /> : null}
              </Box>
              <Typography variant="caption" sx={{ color: "text.secondary" }}>{`${petState(row, pet.species)} · mở ${formatDateViHcm(pet.firstAt)}`}</Typography>
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}

/** How warm each egg is and when one last got warmer: what a teacher checks when a student says the egg does not move. */
function EggList({ row }: { row: PetRosterRow }) {
  if (!row.eggs.length) return <Typography variant="body2" sx={{ color: "text.secondary" }}>Không có trứng</Typography>;
  return (
    <>
      {row.eggs.map((egg, i) => <Typography key={i} variant="body2">{eggText(egg)}</Typography>)}
      <Typography variant="caption" sx={{ color: "text.secondary" }}>{row.lastWarmAt ? `Ấm thêm lần cuối ${formatDateViHcm(row.lastWarmAt)}` : "Chưa ấm thêm lần nào"}</Typography>
    </>
  );
}

const OWN_TABS = [{ key: "all", label: "Tất cả" }, { key: "has", label: "Đã có PET" }, { key: "none", label: "Chưa có PET" }] as const;
type Own = (typeof OWN_TABS)[number]["key"];

/** One student of the class: the PET they raise, or how warm their first egg is. */
function StudentPetCard({ row }: { row: PetRosterRow }) {
  const main = row.species.find((pet) => pet.species === row.companion) ?? row.species[0];
  const tier = main ? tierOf(main.species) : null;
  const egg = row.eggs[0];
  const others = row.species.filter((pet) => pet !== main);
  return (
    <Box component="li" sx={{ ...ergCardSx, display: "flex", flexDirection: "column", gap: 1, p: { md: 2, xs: 1.25 }, textAlign: "center" }}>
      <Box sx={{ bgcolor: t.color.primarySofter, borderRadius: `${t.radius.control}px`, display: "grid", minHeight: 124, placeItems: "center", position: "relative" }}>
        {main ? <PetFigure hatched species={main.species} stage={4} size={112} view="loop" /> : <EggFigure egg={null} size={96} />}
        {tier ? <Box sx={{ left: 8, position: "absolute", top: 8 }}><TierChip tier={tier} /></Box> : null}
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography noWrap variant="subtitle2">{row.name}</Typography>
        <Typography color="text.secondary" component="p" noWrap variant="caption">{main ? `${speciesName(main.species)} · ${petState(row, main.species).toLowerCase()}` : "Chưa mở trứng nào"}</Typography>
        {main ? <Typography color="text.secondary" component="p" noWrap variant="caption">{`mở ${formatDateViHcm(main.firstAt)}`}</Typography> : null}
      </Box>
      {others.length ? (
        <Box aria-label="PET khác của em" component="ul" sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, justifyContent: "center", listStyle: "none", m: 0, p: 0 }}>
          {others.map((pet) => (
            <Box component="li" key={pet.species} title={`${speciesName(pet.species)} · ${petState(row, pet.species)} · mở ${formatDateViHcm(pet.firstAt)}`} sx={{ bgcolor: t.color.surfaceSubtle, borderRadius: `${t.radius.control}px` }}>
              <PetFigure hatched species={pet.species} stage={4} size={36} view="loop" />
            </Box>
          ))}
        </Box>
      ) : null}
      {egg ? (
        <Box sx={{ mt: "auto" }}>
          <ErgBar color={t.statusTint.warning.dot} percent={(egg.warmth / Math.max(1, egg.need)) * 100} />
          {row.eggs.map((item, i) => <Typography component="p" key={i} sx={{ mt: 0.5 }} variant="caption">{eggText(item)}</Typography>)}
          <Typography color="text.secondary" component="p" variant="caption">{row.lastWarmAt ? `Ấm thêm lần cuối ${formatDateViHcm(row.lastWarmAt)}` : "Chưa ấm thêm lần nào"}</Typography>
        </Box>
      ) : null}
    </Box>
  );
}

/** "PET" tab of Thi đua: who hatched what. classId null (admin) = every class, with school and class filters; a teacher sees the class picked above. */
export function ClassPetRoster({ portal, classId, classes, schoolId }: { portal: GraphQlPortal; classId: string | null; classes: readonly LeaderboardClass[]; schoolId: string }) {
  const [filter, setFilter] = useState<PetRosterFilter>(NO_FILTER);
  const [page, setPage] = useState(0);
  const [own, setOwn] = useState<Own>("all");
  const roster = useQuery({ queryKey: classLeaderboardKeys.pets(portal, classId, schoolId), queryFn: ({ signal }) => loadPetRoster(portal, classId, signal) });
  if (roster.isPending) return <ErgSkeleton height={320} />;
  if (roster.isError) return <ErgErrorState title="Không tải được danh sách PET" description="Kiểm tra mạng rồi thử lại." action={<Button variant="outlined" onClick={() => void roster.refetch()}>Thử lại</Button>} />;

  const all = petRosterRows(roster.data, classes);
  if (!all.length) return <ErgEmptyState icon={<PetsRoundedIcon />} title={classId ? "Lớp chưa có học sinh" : "Chưa có học sinh nào có PET"} description="PET của học sinh hiện ở đây sau khi các em mở trứng." />;

  const change = (next: Partial<PetRosterFilter>) => { setFilter({ ...filter, ...next }); setPage(0); };
  const rows = filterPetRoster(all, filter);
  const shown = rows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const schools = [...new Set(all.map((row) => row.schoolName).filter(Boolean))];
  const classOptions = [...new Map(all.filter((row) => !filter.school || row.schoolName === filter.school).map((row) => [row.classId, row])).values()];
  // The strip answers "who has which": it follows school, class and name, not the species pick itself.
  const counts = speciesCounts(filterPetRoster(all, { ...filter, tier: "", species: "" }));
  const students = new Set(rows.map((row) => row.studentId)).size;
  const withPet = new Set(rows.filter((row) => row.species.length).map((row) => row.studentId)).size;
  const ownRows = own === "all" ? rows : rows.filter((row) => (own === "has") === row.species.length > 0);
  const nearHatch = rows.filter((row) => row.eggs.some((egg) => egg.warmth >= egg.need * 0.8)).length;
  const excel = <Button variant="outlined" startIcon={<DownloadRoundedIcon />} disabled={!rows.length} onClick={() => void exportExcel(rows)}>Xuất Excel</Button>;
  const filterSx = { flex: { xs: "1 1 40%", sm: "none" }, maxWidth: { sm: 220 }, width: { sm: "100%" } };

  const strip = counts.length ? (
    <Box component="section" aria-label="Số học sinh có mỗi loài" sx={{ display: "grid", gap: 1, gridTemplateColumns: "repeat(auto-fill, minmax(148px, 1fr))" }}>
      {counts.map((kind) => {
        const picked = filter.species === kind.key;
        return (
          <ButtonBase key={kind.key} aria-pressed={picked} onClick={() => change({ species: picked ? "" : kind.key, tier: "" })}
            sx={{ bgcolor: picked ? t.color.primarySofter : "background.paper", border: 1, borderColor: picked ? "primary.main" : t.color.border, borderRadius: `${t.radius.card}px`, gap: 1, justifyContent: "flex-start", p: 1, textAlign: "left", "&:focus-visible": { outline: 2, outlineColor: "primary.main", outlineOffset: 2 } }}>
            <PetFigure hatched species={kind.key} stage={4} size={48} view="loop" />
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="caption" sx={{ display: "block", color: "text.secondary" }}>{TIER_LABELS[kind.tier]}</Typography>
              <Typography variant="body2" sx={{ lineHeight: 1.25 }}>{kind.name}</Typography>
              <Typography variant="subtitle2" component="p">{`${kind.count} em`}</Typography>
            </Box>
          </ButtonBase>
        );
      })}
    </Box>
  ) : null;

  return (
    <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: "minmax(0, 1fr)", minWidth: 0 }}>
      {classId ? (
        <ErgStatCards
          items={[
            { label: "Em đã có PET", value: `${withPet} / ${students}` },
            { label: "Chưa mở trứng nào", value: students - withPet, hint: "em trong lớp" },
            { label: "Loài lớp đã có", value: counts.length, hint: `trong ${PET_SPECIES.length} loài` },
            { label: "Trứng sắp nở", value: nearHatch, hint: "em có trứng ấm từ 80%" },
          ]}
        />
      ) : null}
      {classId ? null : strip}
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5 }}>
        <ErgSearchField value={filter.search} onChange={(event) => change({ search: event.target.value })} placeholder="Tìm tên học sinh" slotProps={{ htmlInput: { "aria-label": "Tìm tên học sinh" } }} sx={{ ...filterSx, flexBasis: { xs: "100%", sm: "auto" } }} />
        {classId ? null : (
          <>
            <ErgSelect label="Trường" size="small" sx={filterSx} value={filter.school} onChange={(event) => change({ school: String(event.target.value), classId: "" })}
              options={[{ label: "Tất cả trường", value: "" }, ...schools.map((value) => ({ label: value, value }))]} />
            <ErgSelect label="Lớp" size="small" sx={filterSx} value={filter.classId} onChange={(event) => change({ classId: String(event.target.value) })}
              options={[{ label: "Tất cả lớp", value: "" }, ...classOptions.map((row) => ({ label: filter.school ? row.className : [row.className, row.schoolName].filter(Boolean).join(" · "), value: row.classId }))]} />
          </>
        )}
        <ErgSelect label="Độ hiếm" size="small" sx={filterSx} value={filter.tier} onChange={(event) => change({ tier: event.target.value as PetTier | "", species: "" })}
          options={[{ label: "Tất cả độ hiếm", value: "" }, ...TIERS.map((value) => ({ label: TIER_LABELS[value], value }))]} />
        <ErgSelect label="Loài" size="small" sx={filterSx} value={filter.species} onChange={(event) => change({ species: String(event.target.value) })}
          options={[{ label: "Tất cả loài", value: "" }, ...PET_SPECIES.filter((kind) => !filter.tier || kind.tier === filter.tier).map((kind) => ({ label: kind.name, value: kind.key }))]} />
      </Box>
      {classId ? (
        <>
          <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1, justifyContent: "space-between" }}>
            <Tabs aria-label="Lọc theo PET" value={own} onChange={(_, value: Own) => setOwn(value)} sx={ergChipTabsSx}>
              {OWN_TABS.map((tab) => <Tab key={tab.key} value={tab.key} label={`${tab.label} · ${tab.key === "all" ? students : tab.key === "has" ? withPet : students - withPet}`} />)}
            </Tabs>
            {excel}
          </Box>
          {ownRows.length ? (
            <Box aria-label="PET của học sinh" component="ul" sx={{ display: "grid", gap: { md: 2, xs: 1.25 }, gridTemplateColumns: { md: "repeat(auto-fill, minmax(210px, 1fr))", xs: "repeat(2, minmax(0, 1fr))" }, listStyle: "none", m: 0, p: 0 }}>
              {ownRows.map((row) => <StudentPetCard key={row.studentId} row={row} />)}
            </Box>
          ) : <ErgEmptyState icon={<PetsRoundedIcon />} title="Không có học sinh nào khớp bộ lọc" description="Bỏ bớt bộ lọc để xem lại cả lớp." />}
        </>
      ) : (
        <ErgDataTableShell
          scrollLabel="PET của học sinh"
          toolbar={<ErgTableToolbar title="PET của học sinh" meta={`${students} em có PET`}
            actions={excel} />}
          footer={rows.length > PAGE_SIZE ? (
            <TablePagination component="div" count={rows.length} page={page} rowsPerPage={PAGE_SIZE} rowsPerPageOptions={[]} onPageChange={(_, next) => setPage(next)}
              labelDisplayedRows={({ from, to, count }) => `${from}–${to} trong ${count}`} getItemAriaLabel={(type) => (type === "next" ? "Trang sau" : "Trang trước")} />
          ) : null}
        >
          <ErgTable size="small">
            <TableHead>
              <TableRow>
                <TableCell>Học sinh</TableCell>
                <TableCell>Lớp</TableCell>
                <TableCell>Trường</TableCell>
                <TableCell>PET đã mở</TableCell>
                <TableCell>Trứng chưa nở</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {shown.length ? shown.map((row) => (
                <TableRow key={`${row.classId}|${row.studentId}`}>
                  <TableCell sx={{ minWidth: 160 }}>{row.name}</TableCell>
                  <TableCell sx={{ whiteSpace: "nowrap" }}>{row.className}</TableCell><TableCell sx={{ minWidth: 140 }}>{row.schoolName || "—"}</TableCell>
                  <TableCell><PetList row={row} /></TableCell>
                  <TableCell sx={{ minWidth: 200 }}><EggList row={row} /></TableCell>
                </TableRow>
              )) : <TableRow><TableCell colSpan={5} sx={{ color: "text.secondary" }}>Không có học sinh nào khớp bộ lọc.</TableCell></TableRow>}
            </TableBody>
          </ErgTable>
        </ErgDataTableShell>
      )}
      {/* On a class the students come first; who has which species follows. */}
      {classId && strip ? <Typography component="h2" variant="h5">Loài lớp đã có</Typography> : null}
      {classId ? strip : null}
    </Box>
  );
}
