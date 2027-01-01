// @vitest-environment jsdom

import { LocaleProvider } from "@aqui-suena/ui/i18n";
import { getDictionary } from "@aqui-suena/ui/i18n/locales";
import { PlaybackProvider, usePlayback } from "@aqui-suena/ui/playback";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { type ReactNode, useEffect } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const driver = vi.hoisted(() => ({
  play: vi.fn(() => Promise.resolve()),
  pause: vi.fn(),
}));

vi.mock("@aqui-suena/ui/drivers", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@aqui-suena/ui/drivers")>();
  return {
    ...actual,
    useExpoAudioDriver: () => driver,
  };
});

function Consumer({ active = true }: { active?: boolean }) {
  const { status, activate } = usePlayback();

  useEffect(() => {
    if (active) {
      activate();
    }
  }, [active, activate]);

  return <span data-testid="playback-status">{status}</span>;
}

function providerTree(children: ReactNode) {
  return (
    <LocaleProvider locale="en" dictionary={getDictionary("en")} onChange={() => {}}>
      <PlaybackProvider>{children}</PlaybackProvider>
    </LocaleProvider>
  );
}

describe("PlaybackProvider", () => {
  beforeEach(() => {
    driver.play.mockClear();
    driver.pause.mockClear();
  });

  afterEach(() => {
    cleanup();
  });

  it("stays idle until a consumer activates playback", async () => {
    render(providerTree(<Consumer active={false} />));

    await waitFor(() => {
      expect(screen.getByTestId("playback-status").textContent).toBe("idle");
    });

    expect(driver.play).not.toHaveBeenCalled();
  });

  it("keeps playing when the landing consumer unmounts and remounts", async () => {
    const view = render(providerTree(<Consumer />));

    await waitFor(() => {
      expect(screen.getByTestId("playback-status").textContent).toBe("playing");
    });

    expect(driver.play).toHaveBeenCalledTimes(1);

    view.rerender(providerTree(<span />));

    expect(driver.play).toHaveBeenCalledTimes(1);

    view.rerender(providerTree(<Consumer />));

    expect(screen.getByTestId("playback-status").textContent).toBe("playing");
    expect(driver.play).toHaveBeenCalledTimes(1);
  });
});
