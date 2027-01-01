// @vitest-environment jsdom

import { SpotCaptureSection } from "@aqui-suena/ui/spots/spot-capture-section";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { act, cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const spotStatus = vi.hoisted(() => ({
  data: undefined as { enabled: boolean; eligible: boolean } | undefined,
}));

vi.mock("@aqui-suena/ui/spots/use-spot-status", () => ({
  useSpotStatus: () => ({ data: spotStatus.data, isError: false, isPending: false }),
}));

class FakeAudio {
  paused = true;
  addEventListener(): void {}
  pause(): void {
    this.paused = true;
  }
  play(): Promise<void> {
    this.paused = false;
    return Promise.resolve();
  }
}

const MP3 = {
  uri: "blob:spot-1",
  fileName: "Spot desayunos.mp3",
  mimeType: "audio/mpeg",
  sizeBytes: 2048,
  durationSeconds: 24,
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

beforeEach(() => {
  spotStatus.data = { enabled: true, eligible: true };
  vi.stubGlobal("Audio", FakeAudio);
});

describe("SpotCaptureSection", () => {
  it("renders nothing while the spots feature flag is off", () => {
    spotStatus.data = { enabled: false, eligible: true };
    const { container } = renderWithProviders(
      <SpotCaptureSection pickAudio={vi.fn(async () => MP3)} />,
    );

    expect(container.querySelector('[data-testid="business-section-spot"]')).toBeNull();
  });

  it("captures a spot inside the business details section with ownership validation", async () => {
    const pickAudio = vi.fn(async () => MP3);
    renderWithProviders(<SpotCaptureSection pickAudio={pickAudio} />);

    expect(screen.getByTestId("business-section-spot")).not.toBeNull();
    expect(screen.getByText("Add your audio spot")).not.toBeNull();
    expect(screen.getByText("Optional · plays between songs")).not.toBeNull();

    fireEvent.click(screen.getByTestId("spot-capture-upload"));
    expect(pickAudio).not.toHaveBeenCalled();
    expect(screen.getByText("Accept the ownership declaration.")).not.toBeNull();

    fireEvent.click(screen.getByTestId("spot-capture-ownership"));
    fireEvent.click(screen.getByTestId("spot-capture-upload"));

    await waitFor(() => expect(screen.getByText("Spot desayunos.mp3")).not.toBeNull());
    expect(screen.getByText("0:24 of 30 s max")).not.toBeNull();
    await act(async () => {});
    expect(screen.getByTestId("spot-capture-preview").getAttribute("aria-label")).toBe(
      "Listen to spot",
    );

    await act(async () => {
      fireEvent.click(screen.getByTestId("spot-capture-preview"));
    });
    expect(screen.getByTestId("spot-capture-preview").getAttribute("aria-label")).toBe(
      "Pause spot",
    );

    fireEvent.click(screen.getByTestId("spot-capture-delete"));
    expect(screen.getByTestId("spot-capture-upload")).not.toBeNull();
  });

  it("shows the upload error for invalid audio and retries", async () => {
    const pickAudio = vi
      .fn<() => Promise<typeof MP3 | null>>()
      .mockResolvedValueOnce({ ...MP3, durationSeconds: 31 })
      .mockResolvedValueOnce(MP3);
    renderWithProviders(<SpotCaptureSection pickAudio={pickAudio} />);

    fireEvent.click(screen.getByTestId("spot-capture-ownership"));
    fireEvent.click(screen.getByTestId("spot-capture-upload"));

    await waitFor(() =>
      expect(
        screen.getByText(
          "We couldn't upload the audio. Check your connection and try again. The file must last up to 30 seconds.",
        ),
      ).not.toBeNull(),
    );

    fireEvent.click(screen.getByTestId("spot-capture-retry"));

    await waitFor(() => expect(screen.getByText("Spot desayunos.mp3")).not.toBeNull());
    expect(pickAudio).toHaveBeenCalledTimes(2);
  });
});
