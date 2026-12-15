const LABEL_HOSTS = new Set(["ams.erg.edu.vn", "ams-stg.erg.edu.vn", "localhost"]);
const PRINTED_ORIGIN = "https://ams.erg.edu.vn";
/** Backend QrTokens: 16 random bytes, URL-safe base64 without padding = exactly 22 characters. */
const TOKEN = /^[A-Za-z0-9_-]{22}$/;

function asToken(value: string): string | null {
  return TOKEN.test(value) ? value : null;
}

/** Token from a scanned QR (printed URL) or a typed one; null for anything that is not a valid token. */
export function parseLabelToken(raw: string): string | null {
  const text = raw.trim();
  if (!/^https?:\/\//i.test(text)) return asToken(text);
  try {
    const url = new URL(text);
    if (!LABEL_HOSTS.has(url.hostname)) return null;
    const match = /^\/t\/([^/]+)\/?$/.exec(url.pathname);
    return match ? asToken(decodeURIComponent(match[1])) : null;
  } catch {
    return null;
  }
}

export const labelUrl = (token: string): string => `${PRINTED_ORIGIN}/t/${encodeURIComponent(token)}`;
