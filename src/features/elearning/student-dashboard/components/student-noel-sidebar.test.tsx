import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { NoelSidebarHead, NoelStudentAvatar } from "./student-noel-sidebar";

const images = (container: HTMLElement) => [...container.querySelectorAll("img")].map((img) => img.getAttribute("src"));

describe("NoelStudentAvatar", () => {
  it("keeps the rank frame, emblem and division of the ordinary sidebar", () => {
    const { container } = render(<NoelStudentAvatar division={2} tier="lb" time="evening"><b>MA</b></NoelStudentAvatar>);
    expect(images(container)).toEqual(["/rank-frames/emblem-lb.webp", "/rank-frames/crest-lb.webp"]);
    expect(container.textContent).toContain("II");
    // No snow cap or other art may cover the frame.
    expect(container.querySelector("svg")).toBeNull();
  });
});

describe("NoelSidebarHead", () => {
  it.each([["day", "day"], ["evening", "night"]] as const)("shows the cottage in the %s", (time, art) => {
    const { container } = render(<NoelSidebarHead time={time} />);
    expect(images(container)).toEqual([`/seasonal/noel/side-${art}-head.svg`]);
  });
});
