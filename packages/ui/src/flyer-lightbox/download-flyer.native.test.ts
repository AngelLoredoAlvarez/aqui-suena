// @vitest-environment jsdom

import {
  saveFlyerToLibrary,
  shareFlyer,
} from "@aqui-suena/ui/flyer-lightbox/download-flyer.native";
import { beforeEach, describe, expect, it, vi } from "vitest";

const native = vi.hoisted(() => ({
  available: true,
  exists: false,
  order: [] as string[],
  platform: { OS: "ios", Version: "17.0" } as { OS: string; Version: string | number },
  permission: { status: "granted", canAskAgain: true } as {
    status: string;
    canAskAgain: boolean;
  },
  requestPermissionsAsync: vi.fn(async () => {
    native.order.push("permission");

    return native.permission;
  }),
  saveToLibraryAsync: vi.fn(async (_uri: string) => {
    native.order.push("asset");
  }),
  shareAsync: vi.fn(async () => {
    native.order.push("share");
  }),
  openURL: vi.fn(async () => {
    native.order.push("open-url");

    return true;
  }),
  downloadFileAsync: vi.fn(async () => {
    native.order.push("download");

    return { uri: "file:///cache/flyer-el-sazon.jpg" };
  }),
  deleted: [] as string[],
  lastFileParts: [] as unknown[],
}));

vi.mock("expo-file-system", () => {
  class File {
    readonly uri: string;
    readonly name: string;

    constructor(...parts: unknown[]) {
      native.lastFileParts = parts;
      this.name = String(parts[1]);
      this.uri = "file:///cache/flyer-el-sazon.jpg";
    }

    get exists(): boolean {
      return native.exists;
    }

    delete(): void {
      native.order.push("delete");
      native.deleted.push(this.name);
      native.exists = false;
    }

    static downloadFileAsync = native.downloadFileAsync;
  }

  return { File, Paths: { cache: "CACHE" } };
});

vi.mock("expo-media-library/legacy", () => ({
  requestPermissionsAsync: native.requestPermissionsAsync,
  saveToLibraryAsync: native.saveToLibraryAsync,
}));

vi.mock("expo-sharing", () => ({
  isAvailableAsync: async () => native.available,
  shareAsync: native.shareAsync,
}));

vi.mock("react-native", () => ({
  Linking: { openURL: native.openURL },
  Platform: native.platform,
}));

const URL_VALUE = "https://api.test/images/a.jpg";

describe("saveFlyerToLibrary (native)", () => {
  beforeEach(() => {
    native.available = true;
    native.exists = false;
    native.platform.OS = "ios";
    native.platform.Version = "17.0";
    native.permission = { status: "granted", canAskAgain: true };
    native.requestPermissionsAsync.mockClear();
    native.saveToLibraryAsync.mockClear();
    native.shareAsync.mockClear();
    native.openURL.mockClear();
    native.downloadFileAsync.mockClear();
    native.deleted = [];
    native.lastFileParts = [];
    native.order = [];
  });

  it("requests write-only photo access and adds the cached flyer to the library", async () => {
    const result = await saveFlyerToLibrary(URL_VALUE, "El Sazón de Ale");

    expect(native.requestPermissionsAsync).toHaveBeenCalledWith(true, ["photo"]);
    expect(native.downloadFileAsync).toHaveBeenCalledWith(URL_VALUE, expect.anything());
    expect(native.lastFileParts).toEqual(["CACHE", "flyer-el-sazon-de-ale.jpg"]);
    expect(native.saveToLibraryAsync).toHaveBeenCalledWith("file:///cache/flyer-el-sazon.jpg");
    expect(result).toEqual({ status: "saved" });
    expect(native.shareAsync).not.toHaveBeenCalled();
    expect(native.order).toEqual(["permission", "download", "asset"]);
  });

  it("replaces a cached copy from an earlier save", async () => {
    native.exists = true;

    await saveFlyerToLibrary(URL_VALUE, "El Sazón de Ale");

    expect(native.deleted).toEqual(["flyer-el-sazon-de-ale.jpg"]);
    expect(native.downloadFileAsync).toHaveBeenCalled();
    expect(native.order).toEqual(["permission", "delete", "download", "asset"]);
  });

  it("does not download or save when the permission is denied", async () => {
    native.permission = { status: "denied", canAskAgain: true };

    const result = await saveFlyerToLibrary(URL_VALUE, "El Sazón de Ale");

    expect(native.downloadFileAsync).not.toHaveBeenCalled();
    expect(native.saveToLibraryAsync).not.toHaveBeenCalled();
    expect(result).toEqual({ status: "denied", canAskAgain: true });
    expect(native.order).toEqual(["permission"]);
  });

  it("reports that the permission cannot be requested again", async () => {
    native.permission = { status: "denied", canAskAgain: false };

    const result = await saveFlyerToLibrary(URL_VALUE, "El Sazón de Ale");

    expect(result).toEqual({ status: "denied", canAskAgain: false });
  });

  it("skips the photo permission on Android 11 and newer", async () => {
    native.platform.OS = "android";
    native.platform.Version = 33;

    const result = await saveFlyerToLibrary(URL_VALUE, "El Sazón de Ale");

    expect(native.requestPermissionsAsync).not.toHaveBeenCalled();
    expect(native.saveToLibraryAsync).toHaveBeenCalledWith("file:///cache/flyer-el-sazon.jpg");
    expect(result).toEqual({ status: "saved" });
    expect(native.order).toEqual(["download", "asset"]);
  });

  it("requests write access on Android 10", async () => {
    native.platform.OS = "android";
    native.platform.Version = 29;

    await saveFlyerToLibrary(URL_VALUE, "El Sazón de Ale");

    expect(native.requestPermissionsAsync).toHaveBeenCalledWith(true, ["photo"]);
  });
});

describe("shareFlyer (native)", () => {
  beforeEach(() => {
    native.available = true;
    native.exists = false;
    native.platform.OS = "ios";
    native.platform.Version = "17.0";
    native.permission = { status: "granted", canAskAgain: true };
    native.requestPermissionsAsync.mockClear();
    native.saveToLibraryAsync.mockClear();
    native.shareAsync.mockClear();
    native.openURL.mockClear();
    native.downloadFileAsync.mockClear();
    native.deleted = [];
    native.lastFileParts = [];
    native.order = [];
  });

  it("downloads into the cache and opens the share sheet", async () => {
    await shareFlyer(URL_VALUE, "El Sazón de Ale");

    expect(native.downloadFileAsync).toHaveBeenCalledWith(URL_VALUE, expect.anything());
    expect(native.lastFileParts).toEqual(["CACHE", "flyer-el-sazon-de-ale.jpg"]);
    expect(native.shareAsync).toHaveBeenCalledWith("file:///cache/flyer-el-sazon.jpg");
    expect(native.requestPermissionsAsync).not.toHaveBeenCalled();
    expect(native.saveToLibraryAsync).not.toHaveBeenCalled();
    expect(native.order).toEqual(["download", "share"]);
  });

  it("replaces a cached copy from an earlier download", async () => {
    native.exists = true;

    await shareFlyer(URL_VALUE, "El Sazón de Ale");

    expect(native.deleted).toEqual(["flyer-el-sazon-de-ale.jpg"]);
    expect(native.downloadFileAsync).toHaveBeenCalled();
    expect(native.order).toEqual(["delete", "download", "share"]);
  });

  it("falls back to the browser when sharing is unavailable", async () => {
    native.available = false;

    await shareFlyer(URL_VALUE, "El Sazón de Ale");

    expect(native.openURL).toHaveBeenCalledWith(URL_VALUE);
    expect(native.downloadFileAsync).not.toHaveBeenCalled();
    expect(native.shareAsync).not.toHaveBeenCalled();
    expect(native.order).toEqual(["open-url"]);
  });
});
