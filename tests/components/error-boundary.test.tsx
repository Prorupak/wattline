// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import DashboardError from "@/app/(dashboard)/error";

afterEach(cleanup);

describe("dashboard error boundary", () => {
  it("explains the failure without its details and retries on request", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const retry = vi.fn();
    render(<DashboardError error={new Error("secret detail")} retry={retry} />);

    expect(screen.getByRole("alert").textContent).not.toContain("secret");
    screen.getByRole("button", { name: "Try again" }).click();
    expect(retry).toHaveBeenCalledOnce();
    log.mockRestore();
  });
});
