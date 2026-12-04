import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ThemeToggle } from "./theme-toggle";

describe("ThemeToggle", () => {
  beforeEach(() => {
    document.documentElement.className = "";
    document.cookie = "NEXT_THEME=; path=/; max-age=0";
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockReturnValue({
        matches: false,
      }),
    );
  });

  it("overrides system light mode to dark and reverts to system on second click", async () => {
    const user = userEvent.setup();
    render(
      <ThemeToggle
        switchToDarkLabel="Switch to dark mode"
        switchToLightLabel="Switch to light mode"
      />,
    );

    const button = screen.getByRole("button");
    expect(button).toHaveAttribute("type", "button");

    await user.click(button);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.cookie).toContain("NEXT_THEME=dark");

    await user.click(button);
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(document.documentElement.classList.contains("light")).toBe(false);
    expect(document.cookie).not.toContain("NEXT_THEME=light");
  });
});
