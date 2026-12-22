export function isTauriRuntime() {
  if (typeof window === "undefined") {
    return false;
  }

  return Boolean("__TAURI_INTERNALS__" in window || "__TAURI__" in window);
}

export const prefersReducedMotion = () => typeof window !== "undefined" && (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false);

export function shouldUseHashRouter() {
  if (typeof window === "undefined") {
    return false;
  }

  const protocol = window.location.protocol;
  return isTauriRuntime() || protocol === "tauri:" || protocol === "file:";
}

export function getApiBase() {
  const configured = import.meta.env.VITE_API_BASE?.trim();
  if (configured) {
    return configured;
  }

  // In production builds (e.g. Vercel deployment), default to production backend
  if (import.meta.env.PROD) {
    return "https://api.erg.edu.vn";
  }

  return typeof window !== "undefined" ? window.location.origin : "";
}

/** Server-relative asset URLs (avatars) live on the API host, which is not the app origin in production. */
export function apiAssetUrl(url: string | null | undefined) {
  const value = url?.trim();
  if (!value) return undefined;
  return value.startsWith("/") && !value.startsWith("//") ? `${getApiBase().replace(/\/+$/, "")}${value}` : value;
}

export function getGradingStrategy() {
  return import.meta.env.VITE_GRADING_STRATEGY?.trim() === "server-authoritative"
    ? "server-authoritative"
    : "client-first";
}

declare global {
  interface Window {
    __TAURI__?: unknown;
    __TAURI_INTERNALS__?: unknown;
  }
}
