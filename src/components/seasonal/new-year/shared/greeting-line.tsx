/* "Còn N ngày nữa là đến năm Y" / "Chúc mừng năm mới Y": two unbreakable groups, numbers a step larger. */
import Box from "@mui/material/Box";
import type { SxProps, Theme } from "@mui/material/styles";

/** The two halves of the line. "năm Y" never splits. */
export function splitGreeting(text: string): [string, string] {
  const match = /^(Còn \d+ ngày nữa|Chúc mừng) (.+)$/.exec(text);
  return match ? [match[1]!, match[2]!.replace(/ (\d{4})/, "\u00a0$1")] : [text, ""];
}

type Props = {
  text: string;
  /** Family the theme registers for public/seasonal/new-year/<id>/title.woff2 ("ny-title-<id>", font-display: swap). san is weight 400: pass sx fontWeight "fontWeightRegular". */
  font: string;
  component?: "p" | "h2" | "h3";
  /** Colour, size and the number's own style ("& .tn"). */
  sx?: SxProps<Theme>;
};

export function GreetingLine({ text, font, component = "p", sx }: Props) {
  return (
    <Box
      component={component}
      sx={[
        { fontFamily: `"${font}", "Be Vietnam Pro", sans-serif`, fontWeight: "fontWeightBold", letterSpacing: 0, lineHeight: 1.3, m: 0, "& .tg": { display: "inline-block", whiteSpace: "nowrap" }, "& .tn": { fontSize: "1.15em" } },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {splitGreeting(text).map((group, index) => (
        <span key={index}>
          {index ? " " : null}
          <span className="tg">{group.split(/(\d+)/).map((part, i) => (i % 2 ? <b className="tn" key={i}>{part}</b> : part))}</span>
        </span>
      ))}
    </Box>
  );
}
