// @vitest-environment jsdom

import {
  ContactActions,
  ContactRow,
  FlyerNavButton,
  ViewBusinessCta,
} from "@aqui-suena/ui/ads-carousel/components/carousel-parts";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

describe("ContactRow", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders the label and value without an action", () => {
    renderWithProviders(<ContactRow label="Phone" value="+54 9 11 5555-1234" />);

    expect(screen.getByText("Phone")).toBeTruthy();
    expect(screen.getByText("+54 9 11 5555-1234")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("ContactActions", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders the whatsapp and directions actions on web", () => {
    renderWithProviders(<ContactActions />, { locale: "en" });

    expect(screen.queryByText("Call")).toBeNull();
    expect(screen.getByText("WhatsApp")).toBeTruthy();
    expect(screen.getByText("Get directions")).toBeTruthy();
  });

  it("hides the call action on web in Spanish", () => {
    renderWithProviders(<ContactActions />, { locale: "es" });

    expect(screen.queryByText("Llamar")).toBeNull();
    expect(screen.getByText("WhatsApp")).toBeTruthy();
    expect(screen.getByText("Cómo llegar")).toBeTruthy();
  });

  it("opens the WhatsApp and maps actions", () => {
    const open = vi.spyOn(window, "open").mockImplementation(() => null);

    renderWithProviders(<ContactActions phone="4871078749" address="Calle Hidalgo 214" />, {
      locale: "en",
    });

    fireEvent.click(screen.getByText("WhatsApp"));
    fireEvent.click(screen.getByText("Get directions"));

    expect(open).toHaveBeenNthCalledWith(
      1,
      "https://wa.me/524871078749",
      "_blank",
      "noopener,noreferrer",
    );
    expect(open).toHaveBeenNthCalledWith(
      2,
      "https://www.google.com/maps/search/?api=1&query=Calle%20Hidalgo%20214",
      "_blank",
      "noopener,noreferrer",
    );

    open.mockRestore();
  });
});

describe("ViewBusinessCta", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders the label at the responsive size", () => {
    renderWithProviders(
      <ViewBusinessCta label="Ver negocio" isWide={false} fontSize={17} availableWidth={600} />,
      { locale: "es" },
    );

    expect(getComputedStyle(screen.getByText("Ver negocio")).fontSize).toBe("17px");
  });

  it("shrinks the label when the available width is narrow", () => {
    renderWithProviders(
      <ViewBusinessCta label="Ver negocio" isWide={false} fontSize={17} availableWidth={60} />,
      { locale: "es" },
    );

    const fontSize = Number.parseInt(
      getComputedStyle(screen.getByText("Ver negocio")).fontSize,
      10,
    );

    expect(fontSize).toBeLessThan(17);
    expect(fontSize).toBeGreaterThanOrEqual(11);
  });

  it("opens the business from the CTA", () => {
    const onPress = vi.fn();

    renderWithProviders(
      <ViewBusinessCta
        label="Ver negocio"
        isWide
        fontSize={16}
        availableWidth={490}
        onPress={onPress}
      />,
      { locale: "es" },
    );

    fireEvent.click(screen.getByTestId("ads-carousel-view-business"));

    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe("FlyerNavButton", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders a previous button with the given label and fires onPress", () => {
    const onPress = vi.fn();
    renderWithProviders(
      <FlyerNavButton direction="previous" label="Previous ad" onPress={onPress} />,
    );

    const button = screen.getByRole("button", { name: "Previous ad" });
    expect(button.getAttribute("data-testid")).toBe("ads-carousel-previous");

    fireEvent.click(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("renders a next button with the given label", () => {
    renderWithProviders(<FlyerNavButton direction="next" label="Next ad" onPress={() => {}} />);

    expect(screen.getByRole("button", { name: "Next ad" }).getAttribute("data-testid")).toBe(
      "ads-carousel-next",
    );
  });
});
