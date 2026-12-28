export type StudentLogin = { username: string; password: string };

export type CredentialRow = {
  code: string;
  fullName: string;
  className: string;
  username: string;
  password: string;
};

function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function randomBelow(max: number) {
  const buffer = new Uint32Array(1);
  globalThis.crypto.getRandomValues(buffer);
  return buffer[0]! % max;
}

/** "THCS Trương Công Định" gives "thcstcd": an all-caps word is kept whole, any other word gives its first letter. */
export function schoolLoginPrefix(schoolName: string) {
  return schoolName
    .trim()
    .split(/\s+/)
    .filter((word) => slugify(word) && word.toLowerCase().normalize("NFC") !== "trường") // not the surname "Trương"
    .map((word) => {
      const slug = slugify(word).replace(/ /g, "");
      return word === word.toUpperCase() && word !== word.toLowerCase() ? slug : slug.charAt(0);
    })
    .join("");
}

/**
 * One login per row, in row order: `<school>.<full name><4 digits>` (e.g. "thcstcd.nguyenvana0123"); the digits are
 * random and never repeat for the same name in the batch. A row whose name is empty gets no login.
 * The password sent equals the username only as a placeholder: since 21/11/2026 the backend stores the shared default
 * password for it, so never show this value as the password (use getStudentDefaultPassword).
 * shortcut: uniqueness is only checked inside the batch; the backend numbers a login already taken elsewhere.
 */
export function buildStudentLogins(
  rows: Array<{ fullName: string }>,
  schoolName: string,
  random: (max: number) => number = randomBelow,
): Array<StudentLogin | null> {
  const prefix = schoolLoginPrefix(schoolName);
  const used = new Set<string>();
  return rows.map((row) => {
    const name = slugify(row.fullName).replace(/ /g, "");
    if (!name) return null;
    let digits = random(10_000);
    while (used.has(`${name}${digits}`)) digits = (digits + 1) % 10_000;
    used.add(`${name}${digits}`);
    const username = `${prefix ? `${prefix}.` : ""}${name}${String(digits).padStart(4, "0")}`;
    return { username, password: username };
  });
}

const CREDENTIAL_HEADERS = ["Mã", "Họ và tên", "Lớp", "Tên đăng nhập", "Mật khẩu mặc định"];
const CREDENTIAL_COLUMN_WIDTHS = [14, 28, 10, 30, 20];

/**
 * The credentials as sheet rows, header first. Every value is a string, so the sheet stores it as a text cell: a class
 * named "5/1" stays "5/1" (a CSV let Excel read it as 5 January) and a code such as "0012" keeps its zeros.
 */
export function credentialsSheetRows(rows: CredentialRow[]): string[][] {
  return [CREDENTIAL_HEADERS, ...rows.map((row) => [row.code, row.fullName, row.className, row.username, row.password].map((value) => String(value ?? "")))];
}

/** Downloads the credentials as an .xlsx file whose cells are all text, one row per student. */
export async function downloadCredentialsWorkbook(rows: CredentialRow[]) {
  const XLSX = await import("xlsx");
  const sheet = XLSX.utils.aoa_to_sheet(credentialsSheetRows(rows));
  // "@" is Excel's Text format: the cell also stays text when someone edits it later.
  for (const [address, cell] of Object.entries(sheet)) if (!address.startsWith("!")) (cell as { z?: string }).z = "@";
  sheet["!cols"] = CREDENTIAL_COLUMN_WIDTHS.map((wch) => ({ wch }));
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "Tài khoản học sinh");
  XLSX.writeFile(workbook, "tai-khoan-hoc-sinh.xlsx");
}

/** `username<TAB>password` per line, in import order, so it can be pasted straight into two sheet columns. */
export function credentialsSheetColumns(orderedRows: Array<{ username: string; password: string } | null>) {
  return orderedRows.map((row) => (row ? `${row.username}\t${row.password}` : "\t")).join("\n");
}
