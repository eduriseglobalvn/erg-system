import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import Dialog from "@mui/material/Dialog";
import { LocationHelp } from "./location-help";
import { LocationFields } from "./location-fields";
import { BLANK_LOCATION, locationSignature, mapsUrl, SWAPPED, validateLocation, type LocationForm } from "./location-model";

const GOOD: LocationForm = { address: "12 Đường A", lat: "10.73687", lng: "106.627142", radiusM: "100" };

describe("location rules", () => {
  // The server keeps six decimals, so more of them are not a change.
  it("compares coordinates as the server stores them", () => {
    expect(locationSignature({ ...GOOD, lat: "10.73687000004" })).toEqual(locationSignature(GOOD));
    expect(locationSignature({ ...GOOD, lat: "10.736871" })).not.toEqual(locationSignature(GOOD));
  });

  it("asks for the address and both coordinates, with 100 m filled in", () => {
    expect(validateLocation(BLANK_LOCATION)).toEqual({ address: "Nhập địa chỉ", lat: "Nhập vĩ độ", lng: "Nhập kinh độ" });
    expect(BLANK_LOCATION.radiusM).toBe("100");
  });

  it("names the range a coordinate is outside of", () => {
    expect(validateLocation({ ...GOOD, lat: "95", lng: "181" })).toEqual({ lat: "Vĩ độ từ -90 đến 90", lng: "Kinh độ từ -180 đến 180" });
  });

  it("says the two numbers may be swapped", () => {
    expect(validateLocation({ ...GOOD, lat: "106", lng: "10" })).toEqual({ lat: SWAPPED });
  });

  it.each([["49", false], ["50", true], ["500", true], ["501", false], ["", false], ["99.5", false]])("radius %s", (radiusM, ok) => {
    expect(validateLocation({ ...GOOD, radiusM }).radiusM).toBe(ok ? undefined : "Bán kính từ 50 đến 500 m");
  });

  it("accepts a decimal comma", () => {
    expect(validateLocation({ ...GOOD, lat: "10,73687", lng: "106,627142" })).toEqual({});
  });

  it("points Maps at the spot, else at what was typed, else at plain Maps", () => {
    expect(mapsUrl(GOOD, "THCS A")).toBe("https://www.google.com/maps?q=10.73687,106.627142");
    expect(mapsUrl({ ...GOOD, lat: "" }, "THCS A")).toBe(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("THCS A 12 Đường A")}`);
    expect(mapsUrl(BLANK_LOCATION, "  ")).toBe("https://www.google.com/maps");
  });
});

function Harness({ showErrors = false, serverErrors = {} }: { showErrors?: boolean; serverErrors?: Record<string, string> }) {
  const [value, setValue] = useState(BLANK_LOCATION);
  return <LocationFields name="" onChange={(patch) => setValue({ ...value, ...patch })} serverErrors={serverErrors} showErrors={showErrors} value={value} />;
}
const help = () => screen.getByRole("button", { name: "Cách lấy vĩ độ, kinh độ" });

describe("LocationFields", () => {
  it("lets Escape close the help only, wherever the focus is", async () => {
    const close = vi.fn();
    render(<Dialog onClose={close} open><Harness /></Dialog>);
    fireEvent.click(help());
    await screen.findByRole("tooltip");
    const address = screen.getByLabelText(/^Địa chỉ/);
    address.focus();
    fireEvent.keyDown(address, { key: "Escape" });
    expect(close).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole("tooltip")).toBeNull());
    fireEvent.keyDown(address, { key: "Escape" });
    expect(close).toHaveBeenCalled();
  });

  it("closes the help on a click elsewhere", async () => {
    render(<LocationHelp />);
    fireEvent.click(help());
    await screen.findByRole("tooltip");
    fireEvent.click(document.body);
    await waitFor(() => expect(screen.queryByRole("tooltip")).toBeNull());
  });

  it("numbers the help steps", async () => {
    render(<Harness />);
    fireEvent.click(help());
    const list = within(await screen.findByRole("tooltip")).getByRole("list");
    expect(within(list).getAllByRole("listitem")).toHaveLength(4);
  });

  it("is quiet until a field is left, and always offers Google Maps", () => {
    render(<Harness />);
    expect(screen.queryByText("Nhập địa chỉ")).not.toBeInTheDocument();
    fireEvent.blur(screen.getByLabelText(/^Địa chỉ/));
    expect(screen.getByText("Nhập địa chỉ")).toBeInTheDocument();
    expect(screen.queryByText("Nhập vĩ độ")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Mở trên Google Maps" })).toHaveAttribute("href", "https://www.google.com/maps");
  });

  it("shows every error when asked, and the server's own at its field", () => {
    render(<Harness serverErrors={{ radiusM: "Bán kính từ 50 đến 500 m" }} showErrors />);
    expect(screen.getByText("Nhập vĩ độ")).toBeInTheDocument();
    expect(screen.getByText("Bán kính từ 50 đến 500 m")).toBeInTheDocument();
  });

  it.each([
    ["tap", (button: HTMLElement) => fireEvent.click(button)],
    ["hover", (button: HTMLElement) => fireEvent.mouseOver(button)],
    ["keyboard focus", (button: HTMLElement) => { fireEvent.keyDown(document.body, { key: "Tab" }); button.focus(); }],
  ])("opens the help on %s", async (_way, act) => {
    render(<Harness />);
    act(help());
    expect(await screen.findByText(/Số .*đầu.* là vĩ độ|Mở Google Maps, tìm trường/)).toBeInTheDocument();
  });

  it("closes the help on Esc without letting Esc reach the dialog around it", async () => {
    const around = vi.fn();
    render(<div onKeyDown={around}><Harness /></div>);
    fireEvent.click(help());
    await screen.findByRole("tooltip");
    fireEvent.keyDown(help(), { key: "Escape" });
    expect(around).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(screen.queryByRole("tooltip")).not.toBeInTheDocument());
  });
});
