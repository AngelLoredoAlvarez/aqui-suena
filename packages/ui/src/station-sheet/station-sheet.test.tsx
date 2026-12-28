// @vitest-environment jsdom

import type { SheetStation } from "@aqui-suena/ui/station-sheet/station-sheet";
import { StationSheetBackdrop, StationSheetCard } from "@aqui-suena/ui/station-sheet/station-sheet";
import { useEscapeToClose } from "@aqui-suena/ui/station-sheet/use-escape-to-close";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { act, cleanup, fireEvent, renderHook, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(cleanup);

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
  it("closes when tapped", () => {
    const onClose = vi.fn();

    renderWithProviders(<StationSheetBackdrop onClose={onClose} />);
    fireEvent.click(screen.getByTestId("station-sheet-backdrop"));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

function pressKey(key: string): void {
  document.dispatchEvent(new KeyboardEvent("keydown", { key }));
}

describe("useEscapeToClose", () => {
  it("calls onClose when Escape is pressed while open", () => {
    const onClose = vi.fn();
    renderHook(() => useEscapeToClose(true, onClose));

    act(() => pressKey("Escape"));

    expect(onClose).toHaveBeenCalledOnce();
  });

  it("ignores keys other than Escape", () => {
    const onClose = vi.fn();
    renderHook(() => useEscapeToClose(true, onClose));

    act(() => pressKey("Enter"));

    expect(onClose).not.toHaveBeenCalled();
  });

  it("does nothing while closed", () => {
    const onClose = vi.fn();
    renderHook(() => useEscapeToClose(false, onClose));

    act(() => pressKey("Escape"));

    expect(onClose).not.toHaveBeenCalled();
  });

  it("removes the listener on unmount", () => {
    const onClose = vi.fn();
    const { unmount } = renderHook(() => useEscapeToClose(true, onClose));

    unmount();

    act(() => pressKey("Escape"));

    expect(onClose).not.toHaveBeenCalled();
  });
});
