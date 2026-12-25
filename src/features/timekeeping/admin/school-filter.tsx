import { ErgSelect } from "@/components/erg-mui/erg-form";

/** Label of the every-school option (owner decision 18/11: PĐT sees «Toàn hệ thống»). */
export const ALL_SCHOOLS_LABEL = "Toàn hệ thống";

export type SchoolOption = { id: string; name: string };

type SchoolFilterProps = {
  schools: readonly SchoolOption[];
  value: string;
  onChange: (schoolId: string) => void;
  /** A01 may look at every school at once; A02 offers it as a read-only merged sheet. */
  allowAll?: boolean;
  /** Label and value of the every-school option (A02: «Tất cả cơ sở», since "" there means "the first school"). */
  allLabel?: string;
  allValue?: string;
};

/** "Cơ sở" filter. `schoolId` is the school id on the timekeeping admin endpoints. */
export function SchoolFilter({ allLabel = ALL_SCHOOLS_LABEL, allValue = "", allowAll = false, onChange, schools, value }: SchoolFilterProps) {
  const options = [...(allowAll ? [{ label: allLabel, value: allValue }] : []), ...schools.map((s) => ({ label: s.name, value: s.id }))];
  return (
    <ErgSelect
      onChange={(event) => onChange(event.target.value)}
      options={options}
      size="small"
      label="Cơ sở"
      sx={{ minWidth: 200, width: { xs: "100%", sm: 240 } }}
      value={options.some((option) => option.value === value) ? value : ""}
    />
  );
}
