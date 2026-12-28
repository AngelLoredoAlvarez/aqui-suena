// @vitest-environment jsdom

import { CardDock } from "@aqui-suena/ui/player-card/components/card-dock";
import { PlaybackAction } from "@aqui-suena/ui/player-card/components/playback-action";
import { PlaybackIcon } from "@aqui-suena/ui/player-card/components/playback-icon";
import { PositionToggle } from "@aqui-suena/ui/player-card/components/position-toggle";
import { StationButton } from "@aqui-suena/ui/player-card/components/station-button";
import {
  type StatusDictionary,
  StatusRow,
  statusDotColor,
  statusLabel,
} from "@aqui-suena/ui/player-card/components/status-indicator";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  cleanup();
});

describe("PlaybackAction", () => {
  it("renders a play button for a non-error status", () => {
    renderWithProviders(<PlaybackAction status="paused" onResume={() => {}} onPause={() => {}} />, {
      locale: "en",
    });

    expect(screen.getByRole("button", { name: "Resume" })).toBeTruthy();
  });

  it("renders nothing on error", () => {
    renderWithProviders(<PlaybackAction status="error" onResume={() => {}} onPause={() => {}} />, {
      locale: "en",
    });

    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("PlaybackIcon", () => {
  it("renders the play shape", () => {
    renderWithProviders(<PlaybackIcon icon="play" />);

    expect(screen.getByTestId("playback-icon")).toBeTruthy();
  });

  it("renders the pause shape with two bars", () => {
    renderWithProviders(<PlaybackIcon icon="pause" />);

    expect(screen.getByTestId("playback-icon").children).toHaveLength(2);
  });

  it("renders the loading spinner", () => {
    renderWithProviders(<PlaybackIcon icon="loading" />);

    expect(screen.getByTestId("playback-icon")).toBeTruthy();
  });
});

const LABEL = "Mover reproductor arriba o abajo";

describe("PositionToggle", () => {
  it("renders a button with the move-player label", () => {
    renderWithProviders(<PositionToggle label={LABEL} onToggle={() => {}} />);

    expect(screen.getByRole("button", { name: LABEL })).toBeTruthy();
  });

  it("calls onToggle once when clicked", () => {
    const onToggle = vi.fn();
    renderWithProviders(<PositionToggle label={LABEL} onToggle={onToggle} />);

    fireEvent.click(screen.getByRole("button", { name: LABEL }));

    expect(onToggle).toHaveBeenCalledTimes(1);
  });
});

describe("StationButton", () => {
  it("renders the station name and chevron with the change-station label", () => {
    renderWithProviders(
      <StationButton
        stationName="Aquí Suena"
        ariaLabel="Change station, current: Aquí Suena"
        chevron="▾"
        onOpenSheet={() => {}}
      />,
    );

    expect(
      screen.getByRole("button", { name: "Change station, current: Aquí Suena" }),
    ).toBeTruthy();
    expect(screen.getByText("Aquí Suena")).toBeTruthy();
    expect(screen.getByTestId("station-chevron").textContent).toBe("▾");
  });

  it("calls onOpenSheet when pressed", () => {
    const onOpenSheet = vi.fn();
    renderWithProviders(
      <StationButton
        stationName="Aquí Suena"
        ariaLabel="Change station"
        chevron="▾"
        onOpenSheet={onOpenSheet}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Change station" }));

    expect(onOpenSheet).toHaveBeenCalledTimes(1);
  });
});

function renderDock(overrides: Partial<Parameters<typeof CardDock>[0]> = {}) {
  return renderWithProviders(
    <CardDock
      stationName="Aquí Suena"
      listeners={42}
      status="playing"
      onResume={() => {}}
      onPause={() => {}}
      {...overrides}
    />,
    { locale: "en" },
  );
}

describe("CardDock", () => {
  it("renders the dock with the station name and listener count", () => {
    renderDock();

    expect(screen.getByTestId("player-dock")).toBeTruthy();
    expect(screen.getByText("Aquí Suena")).toBeTruthy();
    expect(screen.getByText(/42 listening/)).toBeTruthy();
  });

  it("shows the down chevron when closed and the up chevron when open", () => {
    renderDock({ sheetOpen: false });
    expect(screen.getByTestId("station-chevron").textContent).toBe("▾");

    cleanup();
    renderDock({ sheetOpen: true });
    expect(screen.getByTestId("station-chevron").textContent).toBe("▴");
  });

  it("opens the sheet from the station button", () => {
    const onOpenSheet = vi.fn();
    renderDock({ onOpenSheet });

    fireEvent.click(screen.getByTestId("station-name"));

    expect(onOpenSheet).toHaveBeenCalledTimes(1);
  });

  it("renders the position toggle only when onTogglePosition is provided", () => {
    renderDock();
    expect(screen.queryByRole("button", { name: "Move player up or down" })).toBeNull();

    cleanup();
    renderDock({ onTogglePosition: () => {} });
    expect(screen.getByRole("button", { name: "Move player up or down" })).toBeTruthy();
  });
});

const dictionary: StatusDictionary = {
  playing: "Playing",
  paused: "Paused",
  loading: "Loading",
  signalUnavailable: "Signal unavailable",
  tapToPlay: "Tap to listen",
  tapToEnableSound: "Tap to enable sound",
  listening: (count: number) => `${count} listening`,
};

describe("statusDotColor", () => {
  it("maps each status to its dot color", () => {
    expect(statusDotColor("idle")).toBeNull();
    expect(statusDotColor("playing")).toBe("ok");
    expect(statusDotColor("paused")).toBe("accent");
    expect(statusDotColor("loading")).toBe("borderColor");
    expect(statusDotColor("error")).toBe("error");
    expect(statusDotColor("blocked")).toBeNull();
  });
});

describe("statusLabel", () => {
  it("maps each status to its localized label", () => {
    expect(statusLabel("playing", dictionary)).toBe("Playing");
    expect(statusLabel("paused", dictionary)).toBe("Paused");
    expect(statusLabel("loading", dictionary)).toBe("Loading");
    expect(statusLabel("error", dictionary)).toBe("Signal unavailable");
    expect(statusLabel("idle", dictionary)).toBe("Tap to listen");
    expect(statusLabel("blocked", dictionary)).toBe("Tap to enable sound");
  });
});

describe("StatusRow", () => {
  it("composes the listener count when playing", () => {
    renderWithProviders(<StatusRow status="playing" listeners={42} dictionary={dictionary} />);

    expect(screen.getByText("Playing · 42 listening")).toBeTruthy();
    expect(screen.getByTestId("status-dot")).toBeTruthy();
  });

  it("shows the label without the count when listeners are unavailable", () => {
    renderWithProviders(<StatusRow status="playing" listeners={null} dictionary={dictionary} />);

    expect(screen.getByText("Playing")).toBeTruthy();
    expect(screen.queryByText(/listening/)).toBeNull();
  });

  it("omits the dot for idle and blocked", () => {
    renderWithProviders(<StatusRow status="idle" listeners={null} dictionary={dictionary} />);
    expect(screen.queryByTestId("status-dot")).toBeNull();

    cleanup();
    renderWithProviders(<StatusRow status="blocked" listeners={null} dictionary={dictionary} />);
    expect(screen.queryByTestId("status-dot")).toBeNull();
  });
});
