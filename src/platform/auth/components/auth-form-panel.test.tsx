import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { I18nProvider } from "@/platform/i18n";
import { AuthFormPanel } from "./auth-form-panel";
import { NoticeBanner } from "./portal-login-presentation";

const loginForm = { email: "", password: "" } as never;

function renderPanel(rememberMeDisabled?: boolean) {
  return render(
    <I18nProvider><AuthFormPanel
      rememberMeDisabled={rememberMeDisabled}
      loginForm={loginForm}
      onForgotPassword={vi.fn()}
      onLoginFormChange={vi.fn()}
      onLoginSubmit={vi.fn()}
      onRememberMeChange={vi.fn()}
      onShowPasswordToggle={vi.fn()}
      rememberMe={false}
      showPassword={false}
    /></I18nProvider>,
  );
}

describe("AuthFormPanel", () => {
  it("hides remember me on a shared computer and says why", () => {
    renderPanel(true);
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.getByText("Máy dùng chung: không ghi nhớ đăng nhập")).toBeTruthy();
  });

  it("uses the generic credential label for every role", () => {
    renderPanel();
    expect(screen.getByText("Email hoặc mã học sinh")).toBeTruthy();
  });

  it("keeps the required-field error hidden while typing until the field is blurred", () => {
    renderPanel();
    const email = document.querySelector<HTMLInputElement>('input[autocomplete="username"]')!;

    fireEvent.focus(email);
    fireEvent.change(email, { target: { value: "a" } });
    fireEvent.change(email, { target: { value: "" } });
    expect(screen.queryByText("Email hoặc mã học sinh là bắt buộc.")).toBeNull();

    fireEvent.blur(email);
    expect(screen.getByText("Email hoặc mã học sinh là bắt buộc.")).toBeTruthy();
  });

  it("warns when Caps Lock is on in the password field and clears on blur", () => {
    renderPanel();
    const password = document.querySelector<HTMLInputElement>('input[autocomplete="current-password"]')!;

    fireEvent.keyUp(password, { key: "a", modifierCapsLock: true });
    expect(screen.getByText("Caps Lock đang bật.")).toBeTruthy();

    fireEvent.keyUp(password, { key: "a", modifierCapsLock: false });
    expect(screen.queryByText("Caps Lock đang bật.")).toBeNull();

    fireEvent.keyUp(password, { key: "a", modifierCapsLock: true });
    fireEvent.blur(password);
    expect(screen.queryByText("Caps Lock đang bật.")).toBeNull();
  });
});

describe("sending the login", () => {
  it("sends one login however often the form is submitted before the answer, then opens again", async () => {
    let answer = () => {};
    const onLoginSubmit = vi.fn(() => new Promise<void>((resolve) => { answer = resolve; }));
    render(
      <I18nProvider><AuthFormPanel
        loginForm={{ email: "hs1", password: "matkhau1" }}
        onForgotPassword={vi.fn()}
        onLoginFormChange={vi.fn()}
        onLoginSubmit={onLoginSubmit}
        onRememberMeChange={vi.fn()}
        onShowPasswordToggle={vi.fn()}
        rememberMe={false}
        showPassword={false}
      /></I18nProvider>,
    );
    const form = document.querySelector("form")!;
    const button = document.querySelector<HTMLButtonElement>('button[type="submit"]')!;

    for (let press = 0; press < 10; press += 1) fireEvent.submit(form);
    await waitFor(() => expect(button.disabled).toBe(true));
    for (let press = 0; press < 10; press += 1) fireEvent.submit(form);
    expect(onLoginSubmit).toHaveBeenCalledTimes(1);

    answer();
    await waitFor(() => expect(button.disabled).toBe(false));
    fireEvent.submit(form);
    await waitFor(() => expect(onLoginSubmit).toHaveBeenCalledTimes(2));
  });
});

describe("too many attempts", () => {
  it("counts the wait down for that account only, then opens again", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const onLoginSubmit = vi.fn().mockResolvedValueOnce(3).mockResolvedValue(undefined);
      render(
        <I18nProvider><AuthFormPanel
          loginForm={{ email: "hs1", password: "matkhau1" }}
          onForgotPassword={vi.fn()}
          onLoginFormChange={vi.fn()}
          onLoginSubmit={onLoginSubmit}
          onRememberMeChange={vi.fn()}
          onShowPasswordToggle={vi.fn()}
          rememberMe={false}
          showPassword={false}
        /></I18nProvider>,
      );
      const form = document.querySelector("form")!;
      const button = document.querySelector<HTMLButtonElement>('button[type="submit"]')!;
      const email = document.querySelector<HTMLInputElement>('input[autocomplete="username"]')!;

      fireEvent.submit(form);
      await waitFor(() => expect(button.textContent).toMatch(/Thử lại sau [23] giây/));
      expect(button.disabled).toBe(true);
      fireEvent.submit(form);
      expect(onLoginSubmit).toHaveBeenCalledTimes(1);

      fireEvent.change(email, { target: { value: "hs2" } });
      expect(button.disabled).toBe(false);
      fireEvent.change(email, { target: { value: "hs1" } });
      expect(button.disabled).toBe(true);

      await vi.advanceTimersByTimeAsync(4_000);
      await waitFor(() => expect(button.disabled).toBe(false));
      fireEvent.submit(form);
      await waitFor(() => expect(onLoginSubmit).toHaveBeenCalledTimes(2));
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("Vietnamese input method", () => {
  it("warns on marked letters and keeps the keyboard from changing what is typed", () => {
    renderPanel();
    for (const name of ["username", "current-password"]) {
      const input = document.querySelector<HTMLInputElement>(`input[autocomplete="${name}"]`)!;
      expect(input.getAttribute("autocapitalize")).toBe("off");
      expect(input.getAttribute("spellcheck")).toBe("false");
      fireEvent.change(input, { target: { value: "đăng" } });
      expect(screen.getByText("Bộ gõ tiếng Việt đang bật, hãy tắt Unikey.")).toBeTruthy();
      fireEvent.change(input, { target: { value: "dang123" } });
      expect(screen.queryByText("Bộ gõ tiếng Việt đang bật, hãy tắt Unikey.")).toBeNull();
    }
  });
});

describe("NoticeBanner", () => {
  it("exposes error notices as role=alert", () => {
    render(<NoticeBanner notice={{ tone: "error", message: "Sai mật khẩu." }} />);
    expect(screen.getByRole("alert").textContent).toContain("Sai mật khẩu.");
  });
});
