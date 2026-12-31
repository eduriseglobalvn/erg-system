import AppsRoundedIcon from "@mui/icons-material/AppsRounded";
import { ThemeProvider } from "@mui/material/styles";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { AllFunctionsSheet } from "@/components/portal/all-functions-sheet";
import { setSeasonPreview } from "@/domain/seasonal/season-preview";
import { LmsMobileShell } from "@/features/lms/mobile/components/lms-mobile-shell";
import { createErgTheme } from "@/themes/erg-enterprise-theme";

// The shell patches the app theme, so it needs one around it.
const themed = (ui: React.ReactElement) => render(<ThemeProvider theme={createErgTheme("light")}>{ui}</ThemeProvider>);

// The real look on the real components: the head is red and a card is white, or the wiring is broken.
const at = (width: number) => vi.stubGlobal("matchMedia", (query: string) => {
  const max = /max-width:\s*([\d.]+)px/.exec(query), min = /min-width:\s*([\d.]+)px/.exec(query);
  const matches = (!max || width <= Number(max[1])) && (!min || width >= Number(min[1])) && Boolean(max || min);
  return { matches, media: query, addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {} };
});

beforeEach(() => {
  window.history.pushState({}, "", "/admin");
  setSeasonPreview({ event: "tet", phase: "day", date: 1, time: "day", setTime: () => {} }, (url) => url);
});
afterEach(() => {
  setSeasonPreview(null, (url) => url);
  vi.unstubAllGlobals();
  window.history.pushState({}, "", "/");
});

const look = (selector: string) => {
  const style = getComputedStyle(document.querySelector(selector)!);
  return { colour: style.backgroundColor, image: style.backgroundImage };
};
const RED = "linear-gradient(135deg, rgb(155, 47, 39), rgb(126, 33, 29))";

it("reaches the teacher's phone menu", async () => {
  at(390);
  themed(
    <LmsMobileShell activeLabel="Hôm nay" activeSection="home" classes={[]} dockItems={[{ id: "all", icon: AppsRoundedIcon, label: "Tất cả", opensSheet: true, path: "/teacher/account" }]} schoolName="ERG" schools={[]} selectedClassId="" selectedClassName="9A1" selectedSchoolId="" teacherEmail="gv@erg.test" teacherName="Giáo viên Thử" onClassChange={vi.fn()} onNavigate={vi.fn()} onSchoolChange={vi.fn()} onSignOut={vi.fn()}>
      <div>Nội dung</div>
    </LmsMobileShell>,
  );
  fireEvent.click(within(screen.getByRole("navigation", { name: "Điều hướng giáo viên" })).getByRole("button", { name: "Tất cả" }));
  await vi.waitFor(() => expect(look("[role=dialog] [data-erg-sheet='head']").image).toBe(RED), { timeout: 5000 });
  expect(look("[role=dialog] [data-erg-sheet='card']").colour).toBe("rgb(255, 255, 255)");
  expect(look("[role=dialog]").colour).toBe("rgb(251, 241, 228)");
});

it("reaches the admin menu on phones and tablets, not beside the sidebar", async () => {
  const groups = [{ items: [{ label: "Điểm danh", path: "/diem-danh" }], label: "Lớp học" }];
  const menu = () => <AllFunctionsSheet account={{ badge: "Admin LMS", email: "admin@erg.test", name: "Quản trị Thử" }} menuGroups={groups as never} onClose={vi.fn()} onNavigate={vi.fn()} open />;
  for (const width of [390, 1024]) {
    at(width);
    const view = themed(menu());
    await vi.waitFor(() => expect(look(".MuiDialog-paper").colour).toBe("rgb(251, 241, 228)"), { timeout: 5000 });
    expect(look(".MuiDialog-paper > :first-child").image).toBe(RED);
    expect(look("[data-erg-sheet='card']").colour).toBe("rgb(255, 255, 255)");
    view.unmount();
  }
  at(1280);
  themed(menu());
  await screen.findByText("Điểm danh");
  expect(look(".MuiDialog-paper").colour).not.toBe("rgb(251, 241, 228)");
});
