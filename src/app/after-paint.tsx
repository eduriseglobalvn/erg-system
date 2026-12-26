/* What no page needs for its first paint, in one lazy chunk so the shell carries a single import for it. */
import { lazy, Suspense, type ComponentType } from "react";

import { GlobalPwaBanner } from "@/components/pwa/global-pwa-banner";
import { softImport } from "@/domain/seasonal/new-year-season";

const EveHost = lazy<ComponentType>(() => softImport(() => import("@/features/seasonal/components/eve-host")).catch(() => ({ default: () => null })));

export default function AfterPaint() {
  // December to February by the device clock: the two New Year's Eves. Nobody else downloads the fireworks.
  const eveSeason = [11, 0, 1].includes(new Date().getMonth());
  return (
    <>
      <GlobalPwaBanner />
      {eveSeason ? (
        <Suspense fallback={null}>
          <EveHost />
        </Suspense>
      ) : null}
    </>
  );
}
