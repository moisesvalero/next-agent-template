import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Button, buttonVariants } from "./button";

describe("Button", () => {
  it("renders its content, supports React 19 ref prop, and handles clicks", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const ref = createRef<HTMLButtonElement>();

    render(
      <Button ref={ref} onClick={onClick}>
        Guardar
      </Button>,
    );
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    expect(ref.current).toBeInstanceOf(HTMLButtonElement);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("exposes reusable shadcn-style variants including destructive and link", () => {
    expect(buttonVariants({ variant: "outline", size: "sm" })).toContain(
      "border-input",
    );
    expect(buttonVariants({ variant: "destructive" })).toContain(
      "bg-destructive",
    );
    expect(buttonVariants({ variant: "link" })).toContain("hover:underline");
  });
});
