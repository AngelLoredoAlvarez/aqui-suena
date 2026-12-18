// @vitest-environment jsdom

import SearchScreen from "@aqui-suena/mobile/app/search";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ back: vi.fn(), push: vi.fn() }));

vi.mock("expo-router", () => ({ useRouter: () => router }));

vi.mock("@aqui-suena/ui", () => ({
  MobileSearchScreen: ({
    onSelectBusiness,
  }: {
    onSelectBusiness?: (item: { id: string }) => void;
  }) =>
    React.createElement(
      "div",
      null,
      React.createElement(
        "button",
        {
          type: "button",
          "data-testid": "select-business",
          onClick: () => onSelectBusiness?.({ id: "abc" }),
        },
        "business",
      ),
    ),
}));

afterEach(cleanup);

beforeEach(() => {
  router.back.mockClear();
  router.push.mockClear();
});

describe("SearchScreen", () => {
  it("opens a selected business", () => {
    render(<SearchScreen />);

    fireEvent.click(screen.getByTestId("select-business"));

    expect(router.push).toHaveBeenCalledWith("/business/abc");
  });
});
