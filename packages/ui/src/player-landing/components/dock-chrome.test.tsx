// @vitest-environment jsdom

import { PlayerDock } from "@aqui-suena/ui/player-landing/components/player-dock";
import { PlayerDockLayout } from "@aqui-suena/ui/player-landing/components/player-dock-layout";
import { SearchPill } from "@aqui-suena/ui/player-landing/components/search-pill";
import { playerCardPositionAtom } from "@aqui-suena/ui/state";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { createStore, Provider } from "jotai";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(cleanup);

describe("PlayerDock sheet placement", () => {
  it("anchors the sheet above the dock by default", () => {
    renderWithProviders(
      <PlayerDock isWide={false} sheet={<div>sheet</div>}>
        <div>card</div>
      </PlayerDock>,
    );

    expect(screen.getByTestId("player-dock-sheet").getAttribute("data-sheet-placement")).toBe(
      "above",
    );
  });

  it("anchors the sheet below the dock when the player is on top", () => {
    renderWithProviders(
      <PlayerDock isWide={false} position="top" sheet={<div>sheet</div>}>
        <div>card</div>
      </PlayerDock>,
    );

    expect(screen.getByTestId("player-dock-sheet").getAttribute("data-sheet-placement")).toBe(
      "below",
    );
  });
});

describe("SearchPill", () => {
  it("renders the search pill with the search aria label", () => {
    renderWithProviders(<SearchPill />, { locale: "en" });

    expect(screen.getByTestId("landing-search")).toBeTruthy();
    expect(
      screen.getByRole("button", {
        name: "Search businesses by name, category, or product",
      }),
    ).toBeTruthy();
    expect(screen.getByText("Search")).toBeTruthy();
  });

  it("renders the compact variant", () => {
    renderWithProviders(<SearchPill size="sm" />, { locale: "en" });

    expect(screen.getByTestId("landing-search")).toBeTruthy();
    expect(screen.getByText("Search")).toBeTruthy();
  });

  it("calls onPress when clicked", () => {
    const onPress = vi.fn();
    renderWithProviders(<SearchPill onPress={onPress} />, { locale: "en" });

    fireEvent.click(screen.getByTestId("landing-search"));

    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

function renderLayout({
  position,
  contentTopPadding,
  headerGap,
  spacing,
}: {
  position: "top" | "bottom";
  contentTopPadding?: number;
  headerGap?: number;
  spacing?: number;
}) {
  const store = createStore();
  store.set(playerCardPositionAtom, position);

  return renderWithProviders(
    <Provider store={store}>
      <PlayerDockLayout
        player={<div data-testid="test-player" />}
        contentTopPadding={contentTopPadding}
        headerGap={headerGap}
        spacing={spacing}
      >
        <div data-testid="test-content" />
      </PlayerDockLayout>
    </Provider>,
  );
}

function spacing() {
  const content = screen.getByTestId("test-content");
  const player = screen.getByTestId("test-player");
  const playerWrapper = player.parentElement;
  const root = content.parentElement;

  if (playerWrapper === null || root === null) {
    throw new Error("PlayerDockLayout structure not found");
  }

  return {
    root: getComputedStyle(root),
    playerWrapper: getComputedStyle(playerWrapper),
  };
}

describe("PlayerDockLayout", () => {
  it("keeps the content top padding and adds the dock gap above the player when bottom", () => {
    renderLayout({ position: "bottom", contentTopPadding: 8 });

    const styles = spacing();

    expect(styles.root.flexDirection).toBe("column");
    expect(styles.root.paddingTop).toBe("8px");
    expect(styles.playerWrapper.marginTop).toBe("12px");
    expect(styles.playerWrapper.marginBottom).toBe("0px");
  });

  it("adds the header gap above the player and a single gap below it when top", () => {
    renderLayout({ position: "top", contentTopPadding: 20 });

    const styles = spacing();

    expect(styles.root.flexDirection).toBe("column-reverse");
    expect(styles.root.paddingTop).toBe("12px");
    expect(styles.playerWrapper.marginTop).toBe("0px");
    expect(styles.playerWrapper.marginBottom).toBe("12px");
  });

  it("allows the header gap to be disabled when the shell already supplies it", () => {
    renderLayout({ position: "top", headerGap: 0 });

    const styles = spacing();

    expect(styles.root.paddingTop).toBe("0px");
    expect(styles.playerWrapper.marginBottom).toBe("12px");
  });
});
