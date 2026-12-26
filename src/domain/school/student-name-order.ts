import { foldSearchText } from "@/domain/formatters/search-text";

/** Vietnamese names: the given name is the last word, everything before it is the family + middle name. */
export function splitStudentName(name: string): { family: string; given: string } {
  const trimmed = name.trim().replace(/\s+/g, " ");
  const cut = trimmed.lastIndexOf(" ");
  return cut < 0 ? { family: "", given: trimmed } : { family: trimmed.slice(0, cut), given: trimmed.slice(cut + 1) };
}

const collator = new Intl.Collator("vi", { numeric: true, sensitivity: "base" });
const exact = new Intl.Collator("vi", { numeric: true });

/** Class-register order: by given name, then by family + middle name (Vietnamese collation). */
export function compareStudentNames(a: string | null | undefined, b: string | null | undefined): number {
  const left = splitStudentName(a ?? "");
  const right = splitStudentName(b ?? "");
  // Accent-only differences ("Anh"/"Ánh") still need a stable order, hence the exact tie-break.
  return collator.compare(left.given, right.given) || collator.compare(left.family, right.family) || exact.compare(a ?? "", b ?? "");
}

/** Copy of `items` in class-register order. */
export function sortByStudentName<T>(items: readonly T[], nameOf: (item: T) => string | null | undefined): T[] {
  return [...items].sort((a, b) => compareStudentNames(nameOf(a), nameOf(b)));
}

/** Accent-insensitive name search; an empty query matches everyone. */
export function matchesStudentName(name: string | null | undefined, query: string): boolean {
  const folded = foldSearchText(query);
  return !folded || foldSearchText(name ?? "").includes(folded);
}
