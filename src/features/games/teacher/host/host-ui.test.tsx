import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { HostRoom } from "@/features/games/teacher/host/host-room";
import { HostLobby } from "@/features/games/teacher/host/host-lobby";
import { HostStage } from "@/features/games/teacher/host/host-ui";

const game = { name: "Vượt vách", logo: "/logo.webp", backdrop: "/x.webp", fieldName: "Vách đá", Avatar: () => null };
const room: HostRoom = { phase: "LOBBY", code: "123456", quizTitle: "Phân số", className: "6A", classSize: 30, questionCount: 10, missing: [], mode: "SOLO", teamSize: 4, minutes: 10, climbers: [], worst: [] };

describe("host frame", () => {
  it("paints the backdrop the game gives", () => {
    const { container } = render(<HostStage backdrop="/x.webp" label="Phòng">nội dung</HostStage>);
    expect(container.querySelector("img")?.getAttribute("src")).toContain("/x.webp");
  });

  it("shows the name of the game in the lobby", () => {
    render(<HostLobby game={game} room={room} joinUrl="https://lms.erg.edu.vn/student/games/r1" settings={null} onShuffle={() => {}} onMove={() => {}} onStart={() => {}} onCancel={() => {}} />);
    expect(screen.getByRole("img", { name: "Vượt vách" })).toBeTruthy();
    expect(screen.getByRole("main", { name: "Phòng chờ Vượt vách" })).toBeTruthy();
  });
});
