/** Questions imported from Word kept the importer's table markers ("[BẢNG]", "[/BẢNG]") in their text; nobody should read them. */
const TABLE_MARKER = /[ \t]*\[\/?BẢNG\][ \t]*/giu;

export function questionText(text: string): string {
  const composed = text.normalize("NFC");
  if (!composed.match(TABLE_MARKER)) return text;
  return composed.replace(TABLE_MARKER, " ").replace(/ +(?=\n|$)/g, "").trim();
}
