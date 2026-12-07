// @vitest-environment jsdom

import { PersistentPlayer } from "@aqui-suena/ui/player-landing/components/persistent-player";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  useOptionalPlayback: vi.fn(),
  useListenerStatus: vi.fn(),
}));

vi.mock("@aqui-suena/ui/playback", () => ({
  useOptionalPlayback: mocks.useOptionalPlayback,
}));

vi.mock("@aqui-suena/ui/player-landing/hooks/use-listener-status", () => ({
  useListenerStatus: mocks.useListenerStatus,
}));

vi.mock("@aqui-suena/ui/player-landing/components/station-player", () => ({
  StationPlayer: (props: { stationName: string; listeners: number | null }) => (
    <div
      data-testid="station-player"
      data-station={props.stationName}
      data-listeners={props.listeners}
    />
  ),
}));

beforeEach(() => {
  mocks.useOptionalPlayback.mockReset();
  mocks.useListenerStatus.mockReset();
});

afterEach(() => {
  cleanup();
});

describe("PersistentPlayer", () => {
  it("renders nothing when playback is not mounted", () => {
    mocks.useOptionalPlayback.mockReturnValue(null);

    renderWithProviders(<PersistentPlayer />);

    expect(screen.queryByTestId("station-player")).toBeNull();
  });

  it("renders the station player with the selected channel and listener count", () => {
    mocks.useOptionalPlayback.mockReturnValue({});
    mocks.useListenerStatus.mockReturnValue({ status: "success", data: { listeners: 42 } });

    renderWithProviders(<PersistentPlayer />);

    expect(screen.getByTestId("station-player").dataset.station).toBe("Aquí Suena Pop");
    expect(screen.getByTestId("station-player").dataset.listeners).toBe("42");
  });

  it("renders null listeners while the listener count is pending", () => {
    mocks.useOptionalPlayback.mockReturnValue({});
    mocks.useListenerStatus.mockReturnValue({ status: "pending", data: undefined });

    renderWithProviders(<PersistentPlayer />);

    expect(screen.getByTestId("station-player").dataset.listeners).toBeUndefined();
  });
});
