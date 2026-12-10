import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";
import { ReviewSummaryHeader } from "@/components/quiz/review/review-summary-header";

describe("ReviewSummaryHeader", () => {
  it("sits on the paper surface so it stays readable on the dark contrast-tone page", () => {
    render(<ReviewSummaryHeader scoreOutOf10="8" correct={8} total={10} elapsedSeconds={null} onBack={vi.fn()} />);
    const style = getComputedStyle(screen.getByRole("banner"));
    // jsdom cannot resolve var(): the token itself is the paper surface of the active scheme.
    expect(style.backgroundColor).toBe(ergEnterpriseTokens.color.surface);
    expect(style.borderStyle).toBe("solid");
  });
});
