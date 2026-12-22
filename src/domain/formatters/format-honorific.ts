/** "Thầy" / "Cô" from the stored users.gender (male, female, other or free text); null when it does not say. */
function honorific(gender: string | null | undefined) {
  const value = gender?.trim().normalize("NFC").toLowerCase();
  return value === "male" || value === "nam" ? "Thầy" : value === "female" || value === "nữ" ? "Cô" : null;
}

export const teacherDisplayName = (name: string | null | undefined, gender: string | null | undefined) =>
  (name ? `${honorific(gender) ?? "Thầy/Cô"} ${name}` : "Giáo viên");

/** The word inside a sentence: "thầy", "cô" or "thầy cô". */
export const teacherPronoun = (gender: string | null | undefined) => honorific(gender)?.toLowerCase() ?? "thầy cô";
