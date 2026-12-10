// @vitest-environment jsdom

import { FlyerLightbox } from "@aqui-suena/ui/flyer-lightbox/flyer-lightbox.native";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type AlertButton = {
  text?: string;
  onPress?: () => void;
};

const native = vi.hoisted(() => ({
  modalProps: null as {
    visible: boolean;
    onRequestClose?: () => void;
  } | null,
  alertCalls: [] as Array<{
    title: string;
    message?: string;
    buttons?: AlertButton[];
  }>,
  openSettings: vi.fn(async () => true),
  saveFlyerToLibrary: vi.fn(
    async (): Promise<{ status: "saved" } | { status: "denied"; canAskAgain: boolean }> => ({
      status: "saved",
    }),
  ),
  shareFlyer: vi.fn(async () => undefined),
}));

vi.mock("react-native", async () => {
  const React = await import("react");

  class FakeValue {
    setValue(): void {}
  }

  class FakeValueXY {
    readonly x = new FakeValue();
    readonly y = new FakeValue();

    setValue(): void {}
  }

  const View = React.forwardRef(function View(props: { children?: ReactNode }, _ref) {
    return React.createElement("div", null, props.children);
  });

  const Modal = (props: {
    children?: ReactNode;
    visible: boolean;
    onRequestClose?: () => void;
  }) => {
    native.modalProps = props;

    return props.visible ? React.createElement("div", null, props.children) : null;
  };

  return {
    Alert: {
      alert: (title: string, message?: string, buttons?: AlertButton[]) => {
        native.alertCalls.push({ title, message, buttons });
      },
    },
    Animated: {
      Value: FakeValue,
      ValueXY: FakeValueXY,
      View,
      spring: () => ({ start: () => {} }),
    },
    Linking: { openSettings: native.openSettings },
    PanResponder: { create: () => ({ panHandlers: {} }) },
    Modal,
    View,
  };
});

vi.mock("@aqui-suena/ui/flyer-lightbox/download-flyer.native", () => ({
  saveFlyerToLibrary: native.saveFlyerToLibrary,
  shareFlyer: native.shareFlyer,
}));

vi.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

const ITEM = {
  id: "a",
  imageUrl: "https://example.com/a.png",
  alt: "Ad A",
  name: "El Sazón de Ale",
};

describe("FlyerLightbox (native)", () => {
  beforeEach(() => {
    native.alertCalls = [];
    native.openSettings.mockClear();
    native.saveFlyerToLibrary.mockClear();
    native.shareFlyer.mockClear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    native.modalProps = null;
  });

  it("keeps the modal hidden without an item", () => {
    renderWithProviders(<FlyerLightbox item={null} onClose={() => {}} />, { locale: "es" });

    expect(native.modalProps?.visible).toBe(false);
    expect(screen.queryByTestId("flyer-lightbox")).toBeNull();
  });

  it("shows the flyer and closes from the modal request", () => {
    const onClose = vi.fn();
    renderWithProviders(<FlyerLightbox item={ITEM} onClose={onClose} />, { locale: "es" });

    expect(native.modalProps?.visible).toBe(true);
    expect(screen.getByAltText("Ad A")).toBeTruthy();
    expect(screen.getByLabelText("Cerrar flyer")).toBeTruthy();

    act(() => {
      native.modalProps?.onRequestClose?.();
    });

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("saves the flyer from the save action", async () => {
    renderWithProviders(<FlyerLightbox item={ITEM} onClose={() => {}} />, { locale: "es" });

    expect(screen.getByLabelText("Acercar")).toBeTruthy();
    expect(screen.getByLabelText("Guardar flyer")).toBeTruthy();
    expect(screen.getByLabelText("Compartir flyer")).toBeTruthy();

    await act(async () => {
      fireEvent.click(screen.getByTestId("flyer-save"));
    });

    expect(native.saveFlyerToLibrary).toHaveBeenCalledWith(
      "https://example.com/a.png",
      "El Sazón de Ale",
    );
    expect(native.shareFlyer).not.toHaveBeenCalled();
    expect(native.alertCalls).toHaveLength(0);
  });

  it("shares the flyer from the share action", async () => {
    renderWithProviders(<FlyerLightbox item={ITEM} onClose={() => {}} />, { locale: "es" });

    await act(async () => {
      fireEvent.click(screen.getByTestId("flyer-share"));
    });

    expect(native.shareFlyer).toHaveBeenCalledWith("https://example.com/a.png", "El Sazón de Ale");
    expect(native.saveFlyerToLibrary).not.toHaveBeenCalled();
  });

  it("explains a denied save permission and opens settings", async () => {
    native.saveFlyerToLibrary.mockResolvedValueOnce({ status: "denied", canAskAgain: false });
    renderWithProviders(<FlyerLightbox item={ITEM} onClose={() => {}} />, { locale: "es" });

    await act(async () => {
      fireEvent.click(screen.getByTestId("flyer-save"));
    });

    expect(native.alertCalls).toHaveLength(1);
    const [call] = native.alertCalls;

    expect(call?.title).toBe("No se pudo guardar el flyer");
    expect(call?.message).toBe(
      "Permite el acceso a tus fotos para guardar el flyer en tu galería.",
    );

    const settingsButton = call?.buttons?.find((button) => button.text === "Abrir ajustes");

    expect(settingsButton).toBeTruthy();
    settingsButton?.onPress?.();
    expect(native.openSettings).toHaveBeenCalledTimes(1);
  });

  it("shows only the permission message when it can be requested again", async () => {
    native.saveFlyerToLibrary.mockResolvedValueOnce({ status: "denied", canAskAgain: true });
    renderWithProviders(<FlyerLightbox item={ITEM} onClose={() => {}} />, { locale: "es" });

    await act(async () => {
      fireEvent.click(screen.getByTestId("flyer-save"));
    });

    expect(native.alertCalls).toHaveLength(1);
    expect(native.alertCalls[0]?.buttons).toBeUndefined();
    expect(native.openSettings).not.toHaveBeenCalled();
  });

  it("closes with the close button", () => {
    const onClose = vi.fn();
    renderWithProviders(<FlyerLightbox item={ITEM} onClose={onClose} />, { locale: "es" });

    fireEvent.click(screen.getByTestId("flyer-lightbox-close"));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
