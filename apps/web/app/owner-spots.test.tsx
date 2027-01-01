// @vitest-environment jsdom

import OwnerSpotsPage from "@aqui-suena/web/app/owner/spots/page";
import { act, createElement, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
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

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

vi.mock("@aqui-suena/ui/auth", () => ({
  useAuthSession: () => session,
}));

vi.mock("@aqui-suena/ui/spots/use-spot-status", () => ({
  useSpotStatus: () => spotStatus,
}));

vi.mock("@aqui-suena/web/app/spot-media", () => media);

vi.mock("@aqui-suena/web/app/auth-page-shell", () => ({
  AuthPageShell: ({ children }: { children: (variant: "web") => React.ReactNode }) =>
    createElement("div", { "data-testid": "auth-page-shell" }, children("web")),
}));

vi.mock("@aqui-suena/ui/spots/spot-upload-screen", () => ({
  SpotUploadScreen: (props: Record<string, unknown>) => {
    return createElement(
      "div",
      {
        "data-testid": "spot-screen",
        "data-variant": props.variant,
        "data-mode": props.mode,
        "data-ownership": String(props.ownershipAccepted ?? false),
        "data-ownership-error": String(props.ownershipError ?? false),
        "data-playing": String(props.isPlaying ?? false),
        "data-active": String(props.active ?? false),
        "data-file": (props.spot as { fileName?: string } | undefined)?.fileName ?? "",
        "data-file-name": props.fileName ?? "",
        "data-progress": String(props.progress ?? ""),
      },
      createElement(
        "button",
        { type: "button", onClick: props.onToggleOwnership },
        "toggle-ownership",
      ),
      props.onUpload
        ? createElement("button", { type: "button", onClick: props.onUpload }, "upload")
        : null,
      props.onSeePlans
        ? createElement("button", { type: "button", onClick: props.onSeePlans }, "see-plans")
        : null,
      props.onTogglePreview
        ? createElement(
            "button",
            { type: "button", onClick: props.onTogglePreview },
            "toggle-preview",
          )
        : null,
      props.onReplace
        ? createElement("button", { type: "button", onClick: props.onReplace }, "replace")
        : null,
      props.onDelete
        ? createElement("button", { type: "button", onClick: props.onDelete }, "delete")
        : null,
      props.onToggleActive
        ? createElement(
            "button",
            { type: "button", onClick: props.onToggleActive },
            "toggle-active",
          )
        : null,
      props.onSave
        ? createElement("button", { type: "button", onClick: props.onSave }, "save")
        : null,
      props.onCancelUpload
        ? createElement(
            "button",
            { type: "button", onClick: props.onCancelUpload },
            "cancel-upload",
          )
        : null,
      props.onRetry
        ? createElement("button", { type: "button", onClick: props.onRetry }, "retry")
        : null,
    );
  },
}));

class FakeAudio {
  static instances: FakeAudio[] = [];
  static rejectPlay = false;
  src: string;
  paused = true;
  preload = "";
  listeners = new Map<string, (() => void)[]>();

  constructor(src?: string) {
    this.src = src ?? "";
    FakeAudio.instances.push(this);
  }

  addEventListener(event: string, listener: () => void): void {
    this.listeners.set(event, [...(this.listeners.get(event) ?? []), listener]);
  }

  removeEventListener(event: string, listener: () => void): void {
    this.listeners.set(
      event,
      (this.listeners.get(event) ?? []).filter((candidate) => candidate !== listener),
    );
  }

  pause(): void {
    this.paused = true;
  }

  play(): Promise<void> {
    if (FakeAudio.rejectPlay) {
      return Promise.reject(new Error("blocked"));
    }

    this.paused = false;
    return Promise.resolve();
  }

  emit(event: string): void {
    for (const listener of this.listeners.get(event) ?? []) {
      listener();
    }
  }
}

const MP3 = {
  uri: "blob:spot-1",
  fileName: "Spot desayunos.mp3",
  mimeType: "audio/mpeg",
  sizeBytes: 2048,
  durationSeconds: 24,
};

let container: HTMLDivElement | null = null;
let root: Root | null = null;

function renderComponent(element: ReactElement): void {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);

  act(() => {
    root?.render(element);
  });
}

function node(testID: string): Element | null {
  return container?.querySelector(`[data-testid="${testID}"]`) ?? null;
}

function click(label: string): void {
  const button = Array.from(container?.querySelectorAll("button") ?? []).find(
    (candidate) => candidate.textContent === label,
  );

  expect(button).not.toBeUndefined();

  act(() => {
    button?.click();
  });
}

afterEach(() => {
  if (root !== null) {
    act(() => root?.unmount());
  }

  container?.remove();
  root = null;
  container = null;
  vi.unstubAllGlobals();
});

beforeEach(() => {
  router.push.mockClear();
  router.replace.mockClear();
  session.status = "authenticated";
  spotStatus.data = { enabled: true, eligible: true };
  spotStatus.isError = false;
  spotStatus.isPending = false;
  spotStatus.refetch.mockReset();
  media.pickSpotAudio.mockReset().mockResolvedValue(MP3);
  FakeAudio.instances = [];
  FakeAudio.rejectPlay = false;
  vi.stubGlobal("Audio", FakeAudio);
});

describe("OwnerSpotsPage", () => {
  it("sends unauthenticated sessions to login and renders nothing", () => {
    session.status = "unauthenticated";
    renderComponent(createElement(OwnerSpotsPage));

    expect(router.replace).toHaveBeenCalledWith("/login");
    expect(node("spot-screen")).toBeNull();
  });

  it("redirects to owner home when the spots flag is disabled", () => {
    spotStatus.data = { enabled: false, eligible: true };
    renderComponent(createElement(OwnerSpotsPage));

    expect(router.replace).toHaveBeenCalledWith("/owner");
    expect(node("spot-screen")).toBeNull();
  });

  it("shows the load error with retry when the status request fails", () => {
    spotStatus.data = undefined;
    spotStatus.isError = true;
    renderComponent(createElement(OwnerSpotsPage));

    expect(node("spot-screen")?.getAttribute("data-mode")).toBe("load-error");
    click("retry");
    expect(spotStatus.refetch).toHaveBeenCalledTimes(1);
  });

  it("shows the blocked state for ineligible plans and opens plan selection", () => {
    spotStatus.data = { enabled: true, eligible: false };
    renderComponent(createElement(OwnerSpotsPage));

    expect(node("spot-screen")?.getAttribute("data-mode")).toBe("blocked");
    expect(node("spot-screen")?.getAttribute("data-variant")).toBe("web");
    click("see-plans");
    expect(router.push).toHaveBeenCalledWith("/owner/register/plan");
  });

  it("runs the upload view flow with ownership, preview, active toggle, save and delete", async () => {
    renderComponent(createElement(OwnerSpotsPage));

    expect(node("spot-screen")?.getAttribute("data-mode")).toBe("empty");
    click("upload");
    expect(media.pickSpotAudio).not.toHaveBeenCalled();
    expect(node("spot-screen")?.getAttribute("data-ownership-error")).toBe("true");

    click("toggle-ownership");
    expect(node("spot-screen")?.getAttribute("data-ownership")).toBe("true");
    click("upload");
    await vi.waitFor(() => expect(node("spot-screen")?.getAttribute("data-mode")).toBe("ready"));
    expect(node("spot-screen")?.getAttribute("data-file")).toBe("Spot desayunos.mp3");

    click("toggle-preview");
    await vi.waitFor(() => expect(node("spot-screen")?.getAttribute("data-playing")).toBe("true"));

    click("toggle-active");
    expect(node("spot-screen")?.getAttribute("data-active")).toBe("false");

    click("save");
    expect(router.push).toHaveBeenCalledWith("/owner");

    click("delete");
    expect(node("spot-screen")?.getAttribute("data-mode")).toBe("empty");
  });

  it("shows the error state for invalid audio and retries by picking again", async () => {
    media.pickSpotAudio
      .mockResolvedValueOnce({ ...MP3, durationSeconds: 31 })
      .mockResolvedValueOnce(MP3);
    renderComponent(createElement(OwnerSpotsPage));

    click("toggle-ownership");
    click("upload");
    await vi.waitFor(() => expect(node("spot-screen")?.getAttribute("data-mode")).toBe("error"));
    expect(node("spot-screen")?.getAttribute("data-file-name")).toBe("Spot desayunos.mp3");

    click("retry");
    await vi.waitFor(() => expect(node("spot-screen")?.getAttribute("data-mode")).toBe("ready"));
    expect(media.pickSpotAudio).toHaveBeenCalledTimes(2);
  });

  it("pauses the preview on a second toggle and resets it when playback ends", async () => {
    renderComponent(createElement(OwnerSpotsPage));

    click("toggle-ownership");
    click("upload");
    await vi.waitFor(() => expect(node("spot-screen")?.getAttribute("data-mode")).toBe("ready"));

    click("toggle-preview");
    await vi.waitFor(() => expect(node("spot-screen")?.getAttribute("data-playing")).toBe("true"));
    expect(FakeAudio.instances).toHaveLength(1);

    click("toggle-preview");
    expect(node("spot-screen")?.getAttribute("data-playing")).toBe("false");

    click("toggle-preview");
    await vi.waitFor(() => expect(node("spot-screen")?.getAttribute("data-playing")).toBe("true"));

    act(() => {
      FakeAudio.instances[0]?.emit("ended");
    });

    expect(node("spot-screen")?.getAttribute("data-playing")).toBe("false");
  });

  it("keeps the preview stopped when playback is blocked", async () => {
    FakeAudio.rejectPlay = true;
    renderComponent(createElement(OwnerSpotsPage));

    click("toggle-ownership");
    click("upload");
    await vi.waitFor(() => expect(node("spot-screen")?.getAttribute("data-mode")).toBe("ready"));

    click("toggle-preview");

    await vi.waitFor(() => expect(FakeAudio.instances).toHaveLength(1));
    expect(node("spot-screen")?.getAttribute("data-playing")).toBe("false");
  });

  it("replaces the ready spot by picking audio again", async () => {
    renderComponent(createElement(OwnerSpotsPage));

    click("toggle-ownership");
    click("upload");
    await vi.waitFor(() => expect(node("spot-screen")?.getAttribute("data-mode")).toBe("ready"));

    click("replace");

    await vi.waitFor(() => expect(media.pickSpotAudio).toHaveBeenCalledTimes(2));
    expect(node("spot-screen")?.getAttribute("data-mode")).toBe("ready");
    expect(node("spot-screen")?.getAttribute("data-file")).toBe("Spot desayunos.mp3");
  });
});
