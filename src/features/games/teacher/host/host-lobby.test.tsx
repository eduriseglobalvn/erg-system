import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { ClimbRoom } from "@/features/games/climb/teacher/climb-room";
import { HostSettings } from "@/features/games/climb/teacher/host-settings";
import { HostLobby } from "@/features/games/teacher/host/host-lobby";

const room: ClimbRoom = {
  phase: "LOBBY", code: "7417", quizTitle: "Công dân số", className: "9A3", classSize: 44, questionCount: 49, missing: [],
  mode: "SOLO", teamSize: 5, map: "snow", level: "easy", minutes: 30, climbers: [], worst: [],
};

const game = { name: "Leo núi", logo: "/logo.webp", backdrop: "/x.webp", fieldName: "Ngọn núi", Avatar: () => null };
const noop = () => undefined;
const settings = <HostSettings settings={{ mode: room.mode, teamSize: room.teamSize, map: room.map, level: room.level, minutes: room.minutes }} onChange={noop} />;

describe("HostLobby", () => {
  it("shows the room's link as text and as a QR next to the code", () => {
    const joinUrl = "https://lms.erg.edu.vn/student/games/room-1";
    render(<HostLobby game={game} room={room} settings={settings} joinUrl={joinUrl} onShuffle={noop} onMove={noop} onStart={noop} onCancel={noop} />);
    expect(screen.getByLabelText("Mã phòng 7417")).toBeTruthy();
    expect(screen.getByText(joinUrl)).toBeTruthy();
    expect(screen.getByRole("img", { name: `QR ${joinUrl}` })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Chép link" })).toBeTruthy();
  });

  it("picks the first map from a list that holds any number of maps", () => {
    render(<HostLobby game={game} room={room} settings={settings} joinUrl="https://lms.erg.edu.vn/student/games/room-1" onShuffle={noop} onMove={noop} onStart={noop} onCancel={noop} />);
    expect(screen.getByRole("combobox", { name: "Màn đầu tiên" }).textContent).toBe("Núi tuyết");
  });
});
