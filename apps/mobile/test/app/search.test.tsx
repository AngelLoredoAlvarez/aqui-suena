// @vitest-environment jsdom

import SearchScreen from "@aqui-suena/mobile/app/search";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ back: vi.fn(), push: vi.fn() }));

vi.mock("expo-router", () => ({ useRouter: () => router }));

vi.mock("@aqui-suena/ui", () => ({
  MobileSearchScreen: ({ onBack }: { onBack?: () => void }) =>
    React.createElement(
      "button",
      { type: "button", "data-testid": "mobile-search-screen", onClick: onBack },
      "search",
    ),
}));

afterEach(cleanup);

describe("SearchScreen", () => {
  it("renders the search screen and goes back", () => {
    render(<SearchScreen />);

    fireEvent.click(screen.getByTestId("mobile-search-screen"));

    expect(router.back).toHaveBeenCalled();
  });
});
