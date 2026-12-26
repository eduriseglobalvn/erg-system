/* The student home on a Tet evening (all three themes): plum-brown page, cream words, the cards stay light. */
export const nyGround = { page: "#4A2A26", text: "#FFF3DC", muted: "#EBD5BA", ring: "#FFDD7A", paper: "#FFFFFF" } as const;

/* `.erg-student-ground` is what paints the page, `.ny-onground` what is written directly on it. */
export const nyGroundStyles = {
  "html, html body, body .erg-student-ground": { backgroundColor: nyGround.page },
  "body .ny-onground, body .ny-onground :is(h1, h2), body .ny-onground.MuiButton-text": { color: nyGround.text },
  "body .ny-onground p, body .ny-onground span.MuiTypography-root": { color: nyGround.muted },
  "body .ny-onground .MuiButton-text, body .ny-onground .MuiButton-outlined": { color: nyGround.text, borderColor: nyGround.muted },
  // Alert tints are see-through: their dark words need white under them here.
  "body .erg-student-ground .MuiAlert-root": { backgroundColor: nyGround.paper },
  // The phone dock fades into the page colour.
  'body .erg-student-ground [data-testid="erg-mobile-dock-backdrop"]': { background: `linear-gradient(to top, ${nyGround.page} 70%, rgba(74,42,38,0))` },
  "body footer.ny-onground": { borderTopColor: "rgba(235,213,186,.3)" },
  "body .ny-onground.Mui-focusVisible, body .ny-onground .Mui-focusVisible": { outline: `2px solid ${nyGround.ring}`, outlineOffset: "2px" },
};
