// @vitest-environment jsdom

import type { SheetStation } from "@aqui-suena/ui/station-sheet/station-sheet";
import { StationSheetBackdrop, StationSheetCard } from "@aqui-suena/ui/station-sheet/station-sheet";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

function manyStations(count: number): readonly SheetStation[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `station-${index + 1}`,
    name: `Station ${index + 1}`,
    live: index % 2 === 0,
  }));
}

function renderCard(props: {
  stations?: readonly SheetStation[];
  activeStationId?: string;
  onSelectStation?: (stationId: string) => void;
  onClose?: () => void;
}) {
  return renderWithProviders(
    <StationSheetCard
      stations={props.stations ?? manyStations(3)}
      activeStationId={props.activeStationId}
      onSelectStation={props.onSelectStation ?? (() => {})}
      onClose={props.onClose ?? (() => {})}
    />,
  );
}

describe("StationSheetCard", () => {
  afterEach(() => {
    cleanup();
  });

  it("lists every station when open, beyond the three test channels", () => {
    renderCard({ stations: manyStations(12) });

    expect(screen.getByText("Stations")).toBeTruthy();
    expect(screen.getAllByTestId("station-sheet-row")).toHaveLength(12);
    expect(screen.getByText("Station 12")).toBeTruthy();
  });

  it("renders Spanish title and live badge", () => {
    renderWithProviders(
      <StationSheetCard stations={manyStations(3)} onSelectStation={() => {}} onClose={() => {}} />,
      { locale: "es" },
    );

    expect(screen.getByText("Estaciones")).toBeTruthy();
    expect(screen.getAllByText("En vivo").length).toBeGreaterThanOrEqual(1);
  });

  it("notifies the chosen station and closes", () => {
    const onSelectStation = vi.fn();
    const onClose = vi.fn();

    renderCard({ stations: manyStations(3), onSelectStation, onClose });

    fireEvent.click(screen.getByText("Station 2"));

    expect(onSelectStation).toHaveBeenCalledTimes(1);
    expect(onSelectStation).toHaveBeenCalledWith("station-2");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("marks the active station with a check", () => {
    renderCard({ stations: manyStations(3), activeStationId: "station-1" });

    expect(screen.getByTestId("station-sheet-check")).toBeTruthy();
  });
});

describe("StationSheetBackdrop", () => {
  afterEach(() => {
    cleanup();
  });

  it("closes when tapped", () => {
    const onClose = vi.fn();

    renderWithProviders(<StationSheetBackdrop onClose={onClose} />);
    fireEvent.click(screen.getByTestId("station-sheet-backdrop"));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
