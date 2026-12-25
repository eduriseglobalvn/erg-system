/* The fireworks scene in its own theme, wherever it is mounted: at midnight by eve-host, later by the greeting gate. */
import { useEffect, useRef, useState, type ComponentProps } from "react";
import { ThemeProvider } from "@mui/material/styles";

import { EveScene } from "@/components/seasonal/new-year/eve/eve-scene";
import { createErgTheme } from "@/themes/erg-enterprise-theme";

export default function EveShow(props: ComponentProps<typeof EveScene> & { onShown?: () => void }) {
  const [theme] = useState(() => createErgTheme("new-year"));
  const done = useRef(props.onDone);
  useEffect(() => {
    done.current = props.onDone;
  });

  // eslint-disable-next-line react-hooks/exhaustive-deps -- once, as the scene appears
  useEffect(() => props.onShown?.(), []);

  // A quiz takes the screen at once, without the fade.
  useEffect(() => {
    const look = () => {
      if (document.documentElement.hasAttribute("data-erg-quiz-active")) done.current();
    };
    const watch = new MutationObserver(look);
    watch.observe(document.documentElement, { attributeFilter: ["data-erg-quiz-active"] });
    look();
    return () => watch.disconnect();
  }, []);

  return (
    <ThemeProvider theme={theme}>
      <EveScene {...props} />
    </ThemeProvider>
  );
}
