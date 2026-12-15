const LABEL_HOSTS = new Set(["ams.erg.edu.vn", "ams-stg.erg.edu.vn", "localhost"]);
const PRINTED_ORIGIN = "https://ams.erg.edu.vn";

/** Token from a scanned QR (printed URL) or a typed one; null when it is empty or points to a foreign host. */
export function parseLabelToken(raw: string): string | null {
  const text = raw.trim();
  if (!text) return null;
  if (!/^https?:\/\//i.test(text)) return text;
  try {
    const url = new URL(text);
    if (!LABEL_HOSTS.has(url.hostname)) return null;
    const match = /^\/t\/([^/]+)\/?$/.exec(url.pathname);
    return match ? decodeURIComponent(match[1]) : null;
  } catch {
    return null;
  }
}

export const labelUrl = (token: string): string => `${PRINTED_ORIGIN}/t/${encodeURIComponent(token)}`;
