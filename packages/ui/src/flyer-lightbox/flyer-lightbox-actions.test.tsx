// @vitest-environment jsdom

import { downloadFlyer } from "@aqui-suena/ui/flyer-lightbox/download-flyer";
import { FlyerLightboxMenu } from "@aqui-suena/ui/flyer-lightbox/lightbox-menu";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(cleanup);

const URL_VALUE = "https://api.test/images/a.jpg";

describe("downloadFlyer", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("fetches the flyer and downloads it with the business name", async () => {
    const blob = new Blob(["flyer"], { type: "image/jpeg" });
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, blob: async () => blob });
    const createObjectURL = vi.fn(() => "blob:flyer");
    const revokeObjectURL = vi.fn();
    const downloads: string[] = [];

    vi.stubGlobal("fetch", fetchMock);
    Object.defineProperty(URL, "createObjectURL", { configurable: true, value: createObjectURL });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: revokeObjectURL });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      downloads.push(this.download);
    });

    await downloadFlyer(URL_VALUE, "El Sazón de Ale");

    expect(fetchMock).toHaveBeenCalledWith(URL_VALUE);
    expect(createObjectURL).toHaveBeenCalledWith(blob);
    expect(downloads).toEqual(["flyer-el-sazon-de-ale.jpg"]);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:flyer");
    expect(document.querySelector("a")).toBeNull();
  });

  it("fails without downloading when the response is not ok", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 404 }));
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    Object.defineProperty(URL, "createObjectURL", { configurable: true, value: vi.fn() });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: vi.fn() });

    await expect(downloadFlyer(URL_VALUE, "Ad A")).rejects.toThrow("404");

    expect(click).not.toHaveBeenCalled();
  });
});

function renderMenu(overrides: Partial<Parameters<typeof FlyerLightboxMenu>[0]> = {}) {
  return renderWithProviders(
    <FlyerLightboxMenu
      scale={1}
      bottom={0}
      busy={false}
      saveLabel="Save flyer"
      onZoomIn={() => {}}
      onZoomOut={() => {}}
      onReset={() => {}}
      onSave={() => {}}
      {...overrides}
    />,
    { locale: "en" },
  );
}

describe("FlyerLightboxMenu", () => {
  it("renders the four actions without a share handler", () => {
    renderMenu();

    expect(screen.getByRole("button", { name: "Zoom in" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Zoom out" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Reset zoom" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Save flyer" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Share flyer" })).toBeNull();
  });

  it("renders the share action when a share handler is provided", () => {
    renderMenu({ onShare: () => {} });

    expect(screen.getByRole("button", { name: "Share flyer" })).toBeTruthy();
  });

  it("disables zoom out and reset at the minimum scale", () => {
    renderMenu({ scale: 1 });

    expect(
      screen.getByRole("button", { name: "Zoom out" }).getAttribute("disabled"),
    ).not.toBeNull();
    expect(
      screen.getByRole("button", { name: "Reset zoom" }).getAttribute("disabled"),
    ).not.toBeNull();
    expect(screen.getByRole("button", { name: "Zoom in" }).getAttribute("disabled")).toBeNull();
  });

  it("disables zoom in at the maximum scale", () => {
    renderMenu({ scale: 3 });

    expect(screen.getByRole("button", { name: "Zoom in" }).getAttribute("disabled")).not.toBeNull();
  });

  it("disables save and share while busy", () => {
    renderMenu({ busy: true, onShare: () => {} });

    expect(
      screen.getByRole("button", { name: "Save flyer" }).getAttribute("disabled"),
    ).not.toBeNull();
    expect(
      screen.getByRole("button", { name: "Share flyer" }).getAttribute("disabled"),
    ).not.toBeNull();
  });

  it("calls the matching callback when an enabled action is pressed", () => {
    const onZoomIn = vi.fn();
    const onZoomOut = vi.fn();
    const onReset = vi.fn();
    const onSave = vi.fn();
    const onShare = vi.fn();

    renderMenu({ scale: 2, onZoomIn, onZoomOut, onReset, onSave, onShare });

    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    fireEvent.click(screen.getByRole("button", { name: "Zoom out" }));
    fireEvent.click(screen.getByRole("button", { name: "Reset zoom" }));
    fireEvent.click(screen.getByRole("button", { name: "Save flyer" }));
    fireEvent.click(screen.getByRole("button", { name: "Share flyer" }));

    expect(onZoomIn).toHaveBeenCalledTimes(1);
    expect(onZoomOut).toHaveBeenCalledTimes(1);
    expect(onReset).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onShare).toHaveBeenCalledTimes(1);
  });
});
