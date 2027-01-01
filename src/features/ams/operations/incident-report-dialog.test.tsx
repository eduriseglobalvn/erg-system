import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { AmsAsset } from "@/features/ams/api/ams-types";
import { renderWithQuery } from "@/features/ams/assets/test-utils";

const api = vi.hoisted(() => ({ findByQr: vi.fn(), reportIncident: vi.fn() }));
vi.mock("@/features/ams/api/ams-api", () => ({ amsApi: api }));

import { IncidentReportDialog } from "./incident-report-dialog";

const machine = (code: string) => ({ id: `id-${code}`, code, model: `Máy ${code}`, schoolName: null, roomName: null }) as AmsAsset;

beforeEach(() => vi.clearAllMocks());

describe("IncidentReportDialog", () => {
  it("drops the answer for a code that was edited while the lookup was running", async () => {
    let answerFirst: (asset: AmsAsset) => void = () => undefined;
    api.findByQr.mockImplementationOnce(() => new Promise<AmsAsset>((resolve) => { answerFirst = resolve; }));
    api.findByQr.mockImplementationOnce((code: string) => Promise.resolve(machine(code)));
    renderWithQuery(<IncidentReportDialog onClose={() => undefined} />);
    const field = screen.getByLabelText("Mã tài sản");

    fireEvent.change(field, { target: { value: "ERG-PC-0001" } });
    fireEvent.blur(field);
    fireEvent.change(field, { target: { value: "ERG-PC-0002" } });
    await act(async () => { answerFirst(machine("ERG-PC-0001")); });
    expect(screen.queryByText(/Máy ERG-PC-0001/)).toBeNull();

    fireEvent.blur(field);
    await waitFor(() => expect(screen.getByText(/Máy ERG-PC-0002/)).toBeTruthy());
  });
});
