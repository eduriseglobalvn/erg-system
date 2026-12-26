/* The fireworks scene in its own theme, wherever it is mounted: at midnight by eve-host, later by the greeting gate. */
import { useEffect, useRef, useState, type ComponentProps } from "react";
import { ThemeProvider } from "@mui/material/styles";

import { EveScene } from "@/components/seasonal/new-year/eve/eve-scene";
import { QUIZ_ACTIVE_ATTRIBUTE } from "@/features/notifications/push/push-floating-model";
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
      if (document.documentElement.hasAttribute(QUIZ_ACTIVE_ATTRIBUTE)) done.current();
    };
    const watch = new MutationObserver(look);
    watch.observe(document.documentElement, { attributeFilter: [QUIZ_ACTIVE_ATTRIBUTE] });
    look();
    return () => watch.disconnect();
  }, []);

  return (
    <ThemeProvider theme={theme}>
      <EveScene {...props} />
    </ThemeProvider>
  );
}
