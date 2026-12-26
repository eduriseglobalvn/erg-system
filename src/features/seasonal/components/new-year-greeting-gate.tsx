/* Is a greeting owed for the sign-in that just happened? The popup itself is a lazy chunk. */
import { createElement, useState } from "react";

import { usePart } from "@/components/seasonal/new-year/pack";
import type { GreetingRole } from "@/components/seasonal/new-year/types";
import { useNewYearDate } from "@/components/seasonal/use-new-year-date";
import { useNoelTime } from "@/components/seasonal/use-noel-time";
import { givenName } from "@/domain/formatters/format-initials";
import { newYearTarget } from "@/domain/seasonal/new-year-date";
import { greetingOwed, greetingShown } from "@/domain/seasonal/new-year-season";

type Props = { accountId: string | undefined; role: GreetingRole; name?: string };

function Popup({ role, name }: Omit<Props, "accountId">) {
  const Greeting = usePart("greeting");
  const time = useNoelTime();
  const year = newYearTarget(useNewYearDate());
  return Greeting ? createElement(Greeting, { name: role === "student" ? givenName(name) : "", onShown: greetingShown, role, time, year }) : null;
}

function Gate({ accountId, ...props }: Props) {
  // Read once: the popup spends it as it opens and must stay mounted.
  const [owed] = useState(() => Boolean(accountId) && greetingOwed());
  return owed ? <Popup {...props} /> : null;
}

export function NewYearGreetingGate(props: Props) {
  return <Gate key={props.accountId} {...props} />;
}
