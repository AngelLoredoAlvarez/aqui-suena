// @vitest-environment jsdom

import { defaultStationId } from "@aqui-suena/config";
import type { SupportedLocale } from "@aqui-suena/ui/i18n";
import { LocaleProvider } from "@aqui-suena/ui/i18n";
import { getDictionary } from "@aqui-suena/ui/i18n/locales";
import { PlaybackProvider } from "@aqui-suena/ui/playback";
import { PlayerLanding } from "@aqui-suena/ui/player-landing/components/player-landing";
import { useListenerStatus } from "@aqui-suena/ui/player-landing/hooks/use-listener-status";
import { UiProvider } from "@aqui-suena/ui/shared";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { createStore, Provider as JotaiProvider } from "jotai";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// jsdom ships an Audio element whose play() is not implemented. Stub it so
// the shared web driver resolves deterministically in these suites.
class FakeAudio {
  src = "";

  setAttribute(_name: string, _value: string): void {}

  play(): Promise<void> {
    return Promise.resolve();
  }

  pause(): void {}
}

let supportEnabled = true;

beforeEach(() => {
  supportEnabled = true;
  vi.stubGlobal("Audio", FakeAudio);
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("support.status")) {
        return new Response(JSON.stringify({ result: { data: { enabled: supportEnabled } } }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }

      if (!url.includes("listener.getStatus")) {
        return new Response("not found", { status: 404 });
      }

      return new Response(
        JSON.stringify({
          result: {
            data: {
              station: { id: "aqui-suena-pop", name: "Test Pop" },
              activeUrl: "http://localhost:3000/test-streams/aqui-suena-pop.m4a",
              listeners: 0,
            },
          },
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    }),
  );
});

function renderLanding(locale: SupportedLocale = "en") {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const jotaiStore = createStore();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <JotaiProvider store={jotaiStore}>
      <UiProvider>
        <LocaleProvider locale={locale} dictionary={getDictionary(locale)} onChange={() => {}}>
          <PlaybackProvider>
            <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
          </PlaybackProvider>
        </LocaleProvider>
      </UiProvider>
    </JotaiProvider>
  );
  return render(<PlayerLanding />, { wrapper });
}

describe("PlayerLanding listener status", () => {
  afterEach(() => {
    cleanup();
  });

  it("shows the station player without the removed loading label", () => {
    renderLanding();

    expect(screen.queryByText("Loading station status…")).toBeNull();
    expect(screen.getByTestId("player-dock")).toBeTruthy();
  });

  it("does not render the removed loading label under the es locale", () => {
    renderLanding("es");

    expect(screen.queryByText("Cargando estado de la estación…")).toBeNull();
  });

  it("shows the station status once loaded", async () => {
    renderLanding();

    expect(await screen.findByText(/listening/)).toBeTruthy();
  });

  it("keeps the SSR-identical loading fallback on first paint with a warm listener cache", async () => {
    // Mounted-gate invariant: client-only state (a warm react-query cache,
    // e.g. after client-side navigation) must not change the first paint —
    // it renders the same loading fallback as SSR until mounted, so
    // hydration compares identical trees. Note: usePlayer initializes to
    // "idle" on both sides, so this holds without the gate today; the test
    // pins the invariant the gate guarantees against future hook changes.
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    queryClient.setQueryData(["listener-status", defaultStationId], {
      station: { id: defaultStationId, name: "Aquí Suena" },
      activeUrl: "https://stream.example.com/live",
      listeners: 42,
    });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <JotaiProvider store={createStore()}>
        <UiProvider>
          <LocaleProvider locale="en" dictionary={getDictionary("en")} onChange={() => {}}>
            <PlaybackProvider>
              <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
            </PlaybackProvider>
          </LocaleProvider>
        </UiProvider>
      </JotaiProvider>
    );
    render(<PlayerLanding />, { wrapper });

    expect(screen.queryByText("Loading station status…")).toBeNull();
    expect(screen.getByTestId("player-dock")).toBeTruthy();
    expect(screen.queryByText(/listening/)).toBeNull();
    expect(await screen.findByText(/listening/)).toBeTruthy();
  });

  it("renders the player even when the listener status request fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("upstream down", { status: 500 })),
    );
    renderLanding();

    expect(await screen.findByTestId("player-dock")).toBeTruthy();
    expect(await screen.findByText("Playing")).toBeTruthy();
    expect(screen.queryByText(/listening/)).toBeNull();
  });

  it("shows an error state when the status fails", async () => {
    function BrokenStatus() {
      const { isError } = useListenerStatus("");
      return isError ? <span>Station status unavailable.</span> : null;
    }

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={queryClient}>
        <BrokenStatus />
      </QueryClientProvider>,
    );

    expect(await screen.findByText("Station status unavailable.")).toBeTruthy();
  });
});

describe("PlayerLanding assistant switch", () => {
  afterEach(() => {
    cleanup();
  });

  it("hides the assistant entry point when the global switch is off", async () => {
    supportEnabled = false;
    renderLanding();

    await waitFor(() => expect(screen.queryByTestId("landing-assistant")).toBeNull());
  });
});
