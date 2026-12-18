/** Projector sizes: they grow with the screen. */
export const bigText = { title: "clamp(22px, 2.2vw, 40px)", number: "clamp(26px, 2.6vw, 46px)", code: "clamp(76px, 9vw, 150px)", countdown: "clamp(120px, 22vh, 260px)" } as const;

/** Reads well on the navy panels, unlike the darker warning colour of the theme. */
export const alertColor = "hsl(42, 100%, 66%)";
export const glassLine = "1px solid rgba(255,255,255,.2)";
export const glassButtonSx = { color: "common.white", bgcolor: "transparent", borderColor: "rgba(255,255,255,.45)", "&:hover": { borderColor: "common.white", bgcolor: "rgba(255,255,255,.12)" }, "&.Mui-disabled": { color: "rgba(255,255,255,.4)", borderColor: "rgba(255,255,255,.2)" } } as const;
export const glassIconSx = { color: "inherit", "&.Mui-disabled": { color: "rgba(255,255,255,.35)" } } as const;
export const glassToggleSx = { color: "common.white", borderColor: "rgba(255,255,255,.35)", "&.Mui-selected, &.Mui-selected:hover": { bgcolor: "primary.main", color: "common.white" } } as const;
export const glassSelectSx = { "& .MuiOutlinedInput-root": { color: "common.white", bgcolor: "transparent", "& fieldset, &:hover fieldset": { borderColor: "rgba(255,255,255,.35)" }, "&.Mui-focused fieldset": { borderColor: "common.white" } }, "& .MuiSelect-icon": { color: "common.white" } } as const;
export const glassRowSx = { width: "100%", display: "flex", alignItems: "center", justifyContent: "flex-start", gap: 1, px: 1, py: 0.5, borderRadius: "8px", textAlign: "left", "button&:hover, &.Mui-focusVisible": { bgcolor: "rgba(255,255,255,.16)" } } as const;

/** Colour of a team or pair. */
export const groupColor = (no: number) => `hsl(${(no * 137) % 360}, 85%, 66%)`;
