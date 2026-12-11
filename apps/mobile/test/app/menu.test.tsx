// @vitest-environment jsdom

import MenuRoute from "@aqui-suena/mobile/app/menu";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("expo-router", () => ({ useRouter: () => router }));

vi.mock("tamagui", () => ({
  YStack: ({ children }: { children?: React.ReactNode }) =>
    React.createElement("div", null, children),
}));

vi.mock("@aqui-suena/ui/menu", () => ({
  MenuScreen: ({ onReport }: { onReport: () => void }) =>
    React.createElement(
      "button",
      { type: "button", "data-testid": "menu-report", onClick: onReport },
      "report",
    ),
}));

afterEach(cleanup);

beforeEach(() => {
  router.push.mockClear();
});

describe("MenuRoute", () => {
  it("opens the report content screen from the menu", () => {
    render(<MenuRoute />);

    fireEvent.click(screen.getByTestId("menu-report"));

    expect(router.push).toHaveBeenCalledWith("/report");
  });
});
