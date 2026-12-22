import { noel } from "@/themes/erg-seasonal-noel";

/** Loads the hand-lettered font. No `precedence` here: with it React holds the whole page until Google Fonts answers. */
export function NoelScriptFont() {
  return <link href={noel.scriptHref} rel="stylesheet" />;
}
