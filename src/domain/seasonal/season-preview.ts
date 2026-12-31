/*
 * Preview of a season from the URL (season-preview-url). Only its result lives here: the shell has no room for
 * more, and nobody without the params downloads the rest. Cookie (BFF) sign-in never previews.
 */
export type SeasonPreview = {
  /** "tet-am": Tết Nguyên Đán, on admin, teacher and sign-in pages only. */
  event: "tet" | "tet-am" | "noel" | "off";
  phase: "countdown" | "day";
  /** preview=fireworks: the New Year's Eve show plays by itself. */
  live?: true;
  /** "tet": the day of the month shown. "tet-am": days from the first lunar day. */
  date: number;
  /** The URL's `time`, then the student picker's last choice. */
  time: "day" | "evening" | null;
  /** The student picker's choices while previewing: the scheme until reload, the look written to the URL. */
  scheme?: string;
  setTime: (look: "auto" | "day" | "evening") => void;
};

/** Null without the params, for a signed-in user who is not an admin, or with cookie (BFF) sign-in. */
export let activePreview: SeasonPreview | null = null;

/** `url` with the current preview params, for full-page moves that build a new address. */
export let keepPreview = (url: string) => url;

export function setSeasonPreview(preview: SeasonPreview | null, keep: (url: string) => string) {
  activePreview = preview;
  keepPreview = keep;
}
