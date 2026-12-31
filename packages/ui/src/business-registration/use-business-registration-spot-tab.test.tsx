// @vitest-environment jsdom

import { useBusinessRegistrationSpotTab } from "@aqui-suena/ui/business-registration/use-business-registration-spot-tab";
import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({
  status: "authenticated" as "loading" | "authenticated" | "unauthenticated",
}));

const spot = vi.hoisted(() => ({
  calls: [] as boolean[],
  data: undefined as { enabled: boolean; eligible: boolean } | undefined,
}));

vi.mock("@aqui-suena/ui/auth", () => ({
  useAuthSession: () => auth,
}));

vi.mock("@aqui-suena/ui/spots/use-spot-status", () => ({
  useSpotStatus: (enabled: boolean) => {
    spot.calls.push(enabled);

    return { data: spot.data };
  },
}));

beforeEach(() => {
  auth.status = "authenticated";
  spot.calls = [];
  spot.data = { enabled: true, eligible: true };
});

describe("useBusinessRegistrationSpotTab", () => {
  it("only queries the flag once authenticated and reflects it", () => {
    const { result } = renderHook(() => useBusinessRegistrationSpotTab());

    expect(result.current).toBe(true);
    expect(spot.calls).toEqual([true]);
  });

  it("stays off while the session is loading or unauthenticated", () => {
    auth.status = "loading";
    spot.data = undefined;

    const { result } = renderHook(() => useBusinessRegistrationSpotTab());

    expect(result.current).toBe(false);
    expect(spot.calls).toEqual([false]);
  });
});
