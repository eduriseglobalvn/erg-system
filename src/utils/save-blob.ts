/** Saves a fetched or built file under `name`. */
export function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  // Revoking right after the click cancels the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 1_000);
}
