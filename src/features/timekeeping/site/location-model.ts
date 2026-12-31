/** Where a punch site is: the fields the school form and the punch settings share. */
export type LocationForm = { address: string; lat: string; lng: string; radiusM: string };
export type LocationErrors = Partial<Record<keyof LocationForm, string>>;

export const RADIUS_MIN = 50;
export const RADIUS_MAX = 500;
export const BLANK_LOCATION: LocationForm = { address: "", lat: "", lng: "", radiusM: "100" };
export const SWAPPED = "Có thể bạn nhập ngược vĩ độ và kinh độ.";
export const RADIUS_ERROR = `Bán kính từ ${RADIUS_MIN} đến ${RADIUS_MAX} m`;

export const coordinate = (text: string) => (text.trim() === "" ? Number.NaN : Number(text.trim().replace(",", ".")));
/** Compared instead of the raw text, so "10,50" for 10.5 or a trailing space is not a change. */
export const locationSignature = (f: LocationForm) => [f.address.trim(), ...[f.lat, f.lng, f.radiusM].map((text) => {
  const value = coordinate(text);
  // Six decimals: what the server keeps.
  return Number.isFinite(value) ? Number(value.toFixed(6)) : text.trim();
})];
const within = (value: number, limit: number) => value >= -limit && value <= limit;
const coordinateError = (text: string, limit: number, name: string) => {
  if (!text.trim()) return `Nhập ${name.toLowerCase()}`;
  return within(coordinate(text), limit) ? undefined : `${name} từ -${limit} đến ${limit}`;
};

export function validateLocation(f: LocationForm): LocationErrors {
  const lat = coordinate(f.lat);
  const radius = Number(f.radiusM);
  const swapped = Number.isFinite(lat) && !within(lat, 90) && within(coordinate(f.lng), 90);
  const errors: LocationErrors = {
    address: f.address.trim() ? undefined : "Nhập địa chỉ",
    lat: swapped ? SWAPPED : coordinateError(f.lat, 90, "Vĩ độ"),
    lng: coordinateError(f.lng, 180, "Kinh độ"),
    radiusM: f.radiusM.trim() && Number.isInteger(radius) && radius >= RADIUS_MIN && radius <= RADIUS_MAX ? undefined : RADIUS_ERROR,
  };
  return Object.fromEntries(Object.entries(errors).filter(([, message]) => message));
}

/** The spot when both numbers are good; otherwise a search for what was typed, so the link is never dead. */
export function mapsUrl(f: LocationForm, name = "") {
  const { lat, lng } = validateLocation(f);
  if (!lat && !lng) return `https://www.google.com/maps?q=${coordinate(f.lat)},${coordinate(f.lng)}`;
  const typed = [name.trim(), f.address.trim()].filter(Boolean).join(" ");
  return typed ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(typed)}` : "https://www.google.com/maps";
}
