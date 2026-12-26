/** Lower-case without tone marks and with đ → d, so "nguyen van a" finds "Nguyễn Văn A". Fold both the query and the text. */
export function foldSearchText(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().replace(/\s+/g, " ").trim();
}
