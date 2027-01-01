import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithQuery } from "@/features/ams/assets/test-utils";
import { amsAuditMissing, amsAuditRounds } from "@/test/fixtures/ams-fixtures";

const api = vi.hoisted(() => ({ auditMissing: vi.fn(), markAuditLost: vi.fn() }));
vi.mock("@/features/ams/api/ams-api", () => ({ amsApi: api }));
const access = vi.hoisted(() => ({ manage: true }));
vi.mock("@/features/ams/hooks/use-ams-access", async () => {
  const { amsAccessStub } = await import("@/features/ams/assets/test-utils");
  return { useAmsAccess: () => amsAccessStub(access) };
});

import { AuditMissingDialog } from "./audit-missing-dialog";

const done = amsAuditRounds.find((r) => r.status === "done")!;
const running = amsAuditRounds.find((r) => r.status === "in_progress")!;

beforeEach(() => {
  vi.clearAllMocks();
  access.manage = true;
  api.auditMissing.mockImplementation((id: string) => Promise.resolve(amsAuditMissing(id)));
  api.markAuditLost.mockResolvedValue([]);
});

describe("AuditMissingDialog", () => {
  it("writes the picked machines of a finished round off as lost", async () => {
    const rows = amsAuditMissing(done.id);
    renderWithQuery(<AuditMissingDialog onClose={() => undefined} round={done} />);
    fireEvent.click(await screen.findByRole("checkbox", { name: `Chọn ${rows[0].code}` }));
    fireEvent.click(screen.getByRole("button", { name: /Ghi mất 1 máy/ }));
    await waitFor(() => expect(api.markAuditLost).toHaveBeenCalledWith(done.id, [rows[0].assetId]));
  });

  it("only lists machines while the round is still running", async () => {
    const rows = amsAuditMissing(running.id);
    renderWithQuery(<AuditMissingDialog onClose={() => undefined} round={running} />);
    expect(await screen.findByText(rows[0].code)).toBeTruthy();
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.queryByRole("button", { name: /Ghi mất/ })).toBeNull();
  });

  it("gives no write-off to someone who cannot change assets", async () => {
    access.manage = false;
    renderWithQuery(<AuditMissingDialog onClose={() => undefined} round={done} />);
    await screen.findByText(amsAuditMissing(done.id)[0].code);
    expect(screen.queryByRole("button", { name: /Ghi mất/ })).toBeNull();
  });
});
