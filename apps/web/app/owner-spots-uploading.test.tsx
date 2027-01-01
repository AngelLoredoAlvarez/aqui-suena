// @vitest-environment jsdom

import OwnerSpotsPage from "@aqui-suena/web/app/owner/spots/page";
import { act, createElement, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

// The page's local preview uploader resolves in the same React batch as
// `upload-start`, so the integration suite never renders the transient
// uploading state. This file pins the page's contract for it: a mocked session
// hook yields `{ kind: "uploading" }` and the page must forward the file name,
// the progress and the cancel action to the screen.

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));

const auth = vi.hoisted(() => ({ status: "authenticated" as const }));

const spotStatus = vi.hoisted(() => ({
  data: { enabled: true, eligible: true } as { enabled: boolean; eligible: boolean } | undefined,
  isError: false,
  isPending: false,
  refetch: vi.fn(),
}));

const session = vi.hoisted(() => ({
  state: {
    kind: "uploading" as const,
    fileName: "Spot desayunos.mp3",
    progress: 42,
    previous: null,
  },
  ownershipAccepted: true,
  ownershipError: false,
  toggleOwnership: vi.fn(),
  requestUpload: vi.fn(),
  replaceSpot: vi.fn(),
  retry: vi.fn(),
  cancelUpload: vi.fn(),
  deleteSpot: vi.fn(),
  toggleActive: vi.fn(),
  save: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

vi.mock("@aqui-suena/ui/auth", () => ({
  useAuthSession: () => auth,
}));

vi.mock("@aqui-suena/ui/spots/use-spot-status", () => ({
  useSpotStatus: () => spotStatus,
}));

vi.mock("@aqui-suena/ui/spots/use-spot-upload-session", () => ({
  useSpotUploadSession: () => session,
}));

vi.mock("@aqui-suena/web/app/spot-media", () => ({
  pickSpotAudio: vi.fn(async () => null),
}));

vi.mock("@aqui-suena/web/app/auth-page-shell", () => ({
  AuthPageShell: ({ children }: { children: (variant: "web") => React.ReactNode }) =>
    createElement("div", { "data-testid": "auth-page-shell" }, children("web")),
}));

vi.mock("@aqui-suena/ui/spots/spot-upload-screen", () => ({
  SpotUploadScreen: (props: Record<string, unknown>) =>
    createElement(
      "div",
      {
        "data-testid": "spot-screen",
        "data-variant": props.variant,
        "data-mode": props.mode,
        "data-file-name": props.fileName ?? "",
        "data-progress": String(props.progress ?? ""),
      },
      props.onCancelUpload
        ? createElement(
            "button",
            { type: "button", onClick: props.onCancelUpload },
            "cancel-upload",
          )
        : null,
      props.onRetry ? createElement("button", { type: "button" }, "retry") : null,
    ),
}));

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

afterEach(() => {
  if (root !== null) {
    act(() => root?.unmount());
  }

  container?.remove();
  root = null;
  container = null;
  session.cancelUpload.mockClear();
});

describe("OwnerSpotsPage uploading state", () => {
  it("renders the uploading screen with the file name, the progress and cancel action", () => {
    renderComponent(createElement(OwnerSpotsPage));

    const screen = node("spot-screen");

    expect(screen?.getAttribute("data-mode")).toBe("uploading");
    expect(screen?.getAttribute("data-variant")).toBe("web");
    expect(screen?.getAttribute("data-file-name")).toBe("Spot desayunos.mp3");
    expect(screen?.getAttribute("data-progress")).toBe("42");
    expect(container?.querySelector("button")).not.toBeNull();
    expect(container?.textContent).not.toContain("retry");

    const cancel = Array.from(container?.querySelectorAll("button") ?? []).find(
      (candidate) => candidate.textContent === "cancel-upload",
    );

    expect(cancel).not.toBeUndefined();

    act(() => {
      cancel?.click();
    });

    expect(session.cancelUpload).toHaveBeenCalledOnce();
  });
});
