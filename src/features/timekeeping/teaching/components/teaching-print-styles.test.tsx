import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TeachingPrintStyles } from "./teaching-print-styles";

const css = () => [...document.querySelectorAll("style")].flatMap((node) => (node.sheet ? [...node.sheet.cssRules].map((rule) => rule.cssText) : [])).join("\n") + [...document.querySelectorAll("style")].map((node) => node.textContent).join("\n");

describe("TeachingPrintStyles", () => {
  it("prints only the sheet on landscape A4, and only while mounted", () => {
    const view = render(<TeachingPrintStyles />);
    expect(css()).toContain("A4 landscape");
    expect(css()).toContain("data-teaching-print");
    view.unmount();
    expect(css()).not.toContain("data-teaching-print");
  });
});
