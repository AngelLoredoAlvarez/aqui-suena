// @vitest-environment jsdom

import { MenuDialog } from "@aqui-suena/ui/menu/components/menu-dialog.native";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const native = vi.hoisted(() => ({
  onRequestClose: null as (() => void) | null,
}));

vi.mock("react-native", async () => {
  const React = await import("react");

  const Modal = (props: {
    children?: ReactNode;
    visible: boolean;
    onRequestClose?: () => void;
  }) => {
    native.onRequestClose = props.onRequestClose ?? null;

    return props.visible
      ? React.createElement(
          "div",
          { "data-testid": "native-modal" },
          props.children,
          React.createElement(
            "button",
            {
              type: "button",
              "data-testid": "native-modal-request-close",
              onClick: props.onRequestClose,
            },
            "request-close",
          ),
        )
      : null;
  };

  const Pressable = (props: { children?: ReactNode; onPress?: () => void; testID?: string }) =>
    React.createElement(
      "button",
      { type: "button", "data-testid": props.testID, onClick: props.onPress },
      props.children,
    );

  return {
    Modal,
    Pressable,
    StyleSheet: { absoluteFill: {} },
    View: (props: { children?: ReactNode }) => React.createElement("div", null, props.children),
  };
});

describe("MenuDialog (native)", () => {
  afterEach(() => {
    cleanup();
    native.onRequestClose = null;
  });

  it("renders the panel and closes from the close button", () => {
    const onClose = vi.fn();

    renderWithProviders(<MenuDialog onClose={onClose} onReport={() => {}} />, { locale: "es" });

    expect(screen.getByTestId("menu-dialog-panel").getAttribute("role")).toBe("dialog");
    expect(screen.getByTestId("labs-card")).toBeTruthy();
    expect(screen.getByText("Tengo un negocio")).toBeTruthy();

    fireEvent.click(screen.getByTestId("menu-dialog-close"));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes from the backdrop and the modal request", () => {
    const onClose = vi.fn();

    renderWithProviders(<MenuDialog onClose={onClose} onReport={() => {}} />, { locale: "es" });

    fireEvent.click(screen.getByTestId("menu-dialog-backdrop"));
    native.onRequestClose?.();

    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("reports content from the dialog", () => {
    const onReport = vi.fn();

    renderWithProviders(<MenuDialog onClose={() => {}} onReport={onReport} />, { locale: "es" });

    fireEvent.click(screen.getByTestId("menu-report"));

    expect(onReport).toHaveBeenCalledTimes(1);
  });
});
