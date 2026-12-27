import GlobalStyles from "@mui/material/GlobalStyles";

const AREA = "[data-teaching-print]";

/**
 * The app shell scrolls inside a screen-high box, so paper would get one screenful. While this page is open and printing:
 * the boxes around the sheet stop clipping and everything beside it (header, chat button, stats, page title) is hidden.
 */
export function TeachingPrintStyles() {
  return (
    <GlobalStyles
      styles={{
        "@media print": {
          "@page": { size: "A4 landscape" },
          [`html:has(${AREA}), body:has(${AREA}), body :has(${AREA})`]: {
            display: "block !important", position: "static !important", width: "auto !important", maxWidth: "none !important",
            height: "auto !important", minHeight: "0 !important", maxHeight: "none !important", overflow: "visible !important",
            margin: "0 !important", padding: "0 !important", border: "0 !important", background: "none !important",
          },
          [`body:has(${AREA}) *:not(:has(${AREA})):not(${AREA}):not(${AREA} *)`]: { display: "none !important" },
          // A sticky header prints on top of the rows.
          [`${AREA} th`]: { position: "static !important" },
        },
      }}
    />
  );
}
