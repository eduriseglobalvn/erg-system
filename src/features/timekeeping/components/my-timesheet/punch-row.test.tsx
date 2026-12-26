import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { DayPunchView } from "../../api/timekeeping-types";
import { PunchRow } from "./punch-row";

describe("PunchRow", () => {
  it("leaves out the distance when the server sends null", () => {
    // The API sends null, which the generated type does not admit.
    const dayPunch = { punch: { method: "WEB", serverTime: "2026-11-06T07:58:00+07:00", siteName: null, distanceM: null } } as unknown as DayPunchView;
    render(<PunchRow dayPunch={dayPunch} label="Vào" />);
    expect(screen.getByText("Trên web")).toBeInTheDocument();
    expect(screen.queryByText(/cách|null/)).not.toBeInTheDocument();
  });
});
