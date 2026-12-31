// @vitest-environment jsdom

import OwnerSpotsRoute from "@aqui-suena/mobile/app/owner/spots";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));

const session = vi.hoisted(() => ({
  status: "authenticated" as "loading" | "authenticated" | "unauthenticated",
}));

const spotStatus = vi.hoisted(() => ({
  data: undefined as { enabled: boolean; eligible: boolean } | undefined,
  isError: false,
  isPending: false,
  refetch: vi.fn(),
}));

const media = vi.hoisted(() => ({
  pickSpotAudio: vi.fn(),
}));

const audio = vi.hoisted(() => ({
  playing: false,
  play: vi.fn(),
  pause: vi.fn(),
  replace: vi.fn(),
  seekTo: vi.fn(),
}));

vi.mock("expo-router", () => ({
  useRouter: () => router,
}));

vi.mock("expo-audio", () => ({
  useAudioPlayer: () => audio,
  useAudioPlayerStatus: () => ({ playing: audio.playing }),
}));

vi.mock("@aqui-suena/ui/auth", () => ({
  useAuthSession: () => session,
}));

vi.mock("@aqui-suena/ui/spots/use-spot-status", () => ({
  useSpotStatus: () => spotStatus,
}));

vi.mock("@aqui-suena/mobile/lib/spot-media", () => media);

vi.mock("@aqui-suena/mobile/components/auth-route-shell", () => ({
  AuthRouteShell: ({ children }: { children: (variant: "mobile") => React.ReactNode }) =>
    React.createElement("div", { "data-testid": "auth-route-shell" }, children("mobile")),
}));

vi.mock("@aqui-suena/ui/spots/spot-upload-screen", () => ({
  SpotUploadScreen: (props: Record<string, unknown>) =>
    React.createElement(
      "div",
      {
        "data-testid": "spot-screen",
        "data-variant": props.variant,
        "data-mode": props.mode,
        "data-ownership": String(props.ownershipAccepted ?? false),
        "data-file": (props.spot as { fileName?: string } | undefined)?.fileName ?? "",
      },
      React.createElement(
        "button",
        { type: "button", onClick: props.onToggleOwnership },
        "toggle-ownership",
      ),
      props.onUpload
        ? React.createElement("button", { type: "button", onClick: props.onUpload }, "upload")
        : null,
      props.onSeePlans
        ? React.createElement("button", { type: "button", onClick: props.onSeePlans }, "see-plans")
        : null,
      props.onTogglePreview
        ? React.createElement(
            "button",
            { type: "button", onClick: props.onTogglePreview },
            "toggle-preview",
          )
        : null,
      props.onReplace
        ? React.createElement(
            "button",
            { type: "button", onClick: props.onReplace as () => void },
            "replace",
          )
        : null,
      props.onSave
        ? React.createElement(
            "button",
            { type: "button", onClick: props.onSave as () => void },
            "save",
          )
        : null,
      props.onRetry
        ? React.createElement("button", { type: "button", onClick: props.onRetry }, "retry")
        : null,
    ),
}));

const MP3 = {
  uri: "file:///spot.mp3",
  fileName: "Spot desayunos.mp3",
  mimeType: "audio/mpeg",
  sizeBytes: 2048,
  durationSeconds: null,
};

afterEach(cleanup);

beforeEach(() => {
  router.push.mockClear();
  router.replace.mockClear();
  session.status = "authenticated";
  spotStatus.data = { enabled: true, eligible: true };
  spotStatus.isError = false;
  spotStatus.isPending = false;
  spotStatus.refetch.mockReset();
  media.pickSpotAudio.mockReset().mockResolvedValue(MP3);
  audio.playing = false;
  audio.play.mockReset();
  audio.pause.mockReset();
  audio.replace.mockReset();
  audio.seekTo.mockReset();
});

describe("OwnerSpotsRoute", () => {
  it("sends unauthenticated sessions to login", () => {
    session.status = "unauthenticated";
    render(<OwnerSpotsRoute />);

    expect(router.replace).toHaveBeenCalledWith("/login");
    expect(screen.queryByTestId("spot-screen")).toBeNull();
  });

  it("redirects to owner home when the spots flag is disabled", () => {
    spotStatus.data = { enabled: false, eligible: true };
    render(<OwnerSpotsRoute />);

    expect(router.replace).toHaveBeenCalledWith("/owner");
    expect(screen.queryByTestId("spot-screen")).toBeNull();
  });

  it("shows the load error and retries the status request", () => {
    spotStatus.data = undefined;
    spotStatus.isError = true;
    render(<OwnerSpotsRoute />);

    expect(screen.getByTestId("spot-screen").getAttribute("data-mode")).toBe("load-error");
    fireEvent.click(screen.getByText("retry"));
    expect(spotStatus.refetch).toHaveBeenCalledTimes(1);
  });

  it("shows the blocked state and opens plans for ineligible plans", () => {
    spotStatus.data = { enabled: true, eligible: false };
    render(<OwnerSpotsRoute />);

    expect(screen.getByTestId("spot-screen").getAttribute("data-mode")).toBe("blocked");
    expect(screen.getByTestId("spot-screen").getAttribute("data-variant")).toBe("mobile");
    fireEvent.click(screen.getByText("see-plans"));
    expect(router.push).toHaveBeenCalledWith("/owner/register/plan");
  });

  it("uploads a selected spot, controls preview and reports the error state", async () => {
    render(<OwnerSpotsRoute />);

    expect(screen.getByTestId("spot-screen").getAttribute("data-mode")).toBe("empty");
    fireEvent.click(screen.getByText("toggle-ownership"));
    fireEvent.click(screen.getByText("upload"));

    await waitFor(() =>
      expect(screen.getByTestId("spot-screen").getAttribute("data-mode")).toBe("ready"),
    );
    expect(screen.getByTestId("spot-screen").getAttribute("data-file")).toBe("Spot desayunos.mp3");

    fireEvent.click(screen.getByText("toggle-preview"));
    expect(audio.seekTo).toHaveBeenCalledWith(0);
    expect(audio.play).toHaveBeenCalledTimes(1);
  });

  it("pauses an active preview, replaces the spot and saves to owner home", async () => {
    render(<OwnerSpotsRoute />);

    fireEvent.click(screen.getByText("toggle-ownership"));
    audio.playing = true;
    fireEvent.click(screen.getByText("upload"));

    await waitFor(() =>
      expect(screen.getByTestId("spot-screen").getAttribute("data-mode")).toBe("ready"),
    );

    audio.pause.mockClear();
    fireEvent.click(screen.getByText("toggle-preview"));
    expect(audio.pause).toHaveBeenCalledTimes(1);
    expect(audio.play).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText("replace"));
    await waitFor(() => expect(media.pickSpotAudio).toHaveBeenCalledTimes(2));

    fireEvent.click(screen.getByText("save"));
    expect(router.push).toHaveBeenCalledWith("/owner");
  });

  it("shows the upload error state for invalid audio and retries", async () => {
    media.pickSpotAudio
      .mockResolvedValueOnce({ ...MP3, mimeType: "audio/wav" })
      .mockResolvedValueOnce(MP3);
    render(<OwnerSpotsRoute />);

    fireEvent.click(screen.getByText("toggle-ownership"));
    fireEvent.click(screen.getByText("upload"));

    await waitFor(() =>
      expect(screen.getByTestId("spot-screen").getAttribute("data-mode")).toBe("error"),
    );

    fireEvent.click(screen.getByText("retry"));

    await waitFor(() =>
      expect(screen.getByTestId("spot-screen").getAttribute("data-mode")).toBe("ready"),
    );
  });
});
