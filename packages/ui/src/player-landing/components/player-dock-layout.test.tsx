// @vitest-environment jsdom
import { PlayerDockLayout } from "@aqui-suena/ui/player-landing/components/player-dock-layout";
import { playerCardPositionAtom } from "@aqui-suena/ui/state";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, screen } from "@testing-library/react";
import { createStore, Provider } from "jotai";
import { afterEach, describe, expect, it } from "vitest";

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
  afterEach(() => {
    cleanup();
  });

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
