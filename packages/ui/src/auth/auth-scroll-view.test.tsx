// @vitest-environment jsdom

import { AuthScrollView } from "@aqui-suena/ui/auth/auth-scroll-view";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

describe("AuthScrollView", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders the scroll container with a hidden scrollbar thumb", () => {
    renderWithProviders(
      <AuthScrollView testID="auth-scroll-test">
        <div>content</div>
      </AuthScrollView>,
    );

    expect(screen.getByTestId("auth-scroll-test")).not.toBeNull();
    expect(screen.getByTestId("auth-scroll-test-thumb").getAttribute("data-visible")).toBe("false");
    expect(screen.getByText("content")).not.toBeNull();
  });
});
