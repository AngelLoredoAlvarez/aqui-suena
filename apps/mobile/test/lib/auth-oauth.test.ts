// @vitest-environment jsdom

import { useMobileOAuthSignIn } from "@aqui-suena/mobile/lib/auth-oauth";
import { authPostOAuthPath } from "@aqui-suena/ui/auth/routes";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ push: vi.fn() }));
const auth = vi.hoisted(() => ({
  signInWithOAuth: vi.fn<() => Promise<unknown>>(),
}));

vi.mock("expo-router", () => ({ useRouter: () => router }));
vi.mock("@aqui-suena/ui/auth", () => ({
  useAuthSession: () => ({ signInWithOAuth: auth.signInWithOAuth }),
}));

beforeEach(() => {
  router.push.mockReset();
  auth.signInWithOAuth.mockReset();
});

describe("useMobileOAuthSignIn", () => {
  it("starts the provider sign-in and navigates to the post-OAuth destination", async () => {
    auth.signInWithOAuth.mockResolvedValue(null);
    const { result } = renderHook(() => useMobileOAuthSignIn());

    await act(async () => {
      result.current("google");
    });

    expect(auth.signInWithOAuth).toHaveBeenCalledWith("google");
    expect(router.push).toHaveBeenCalledWith(authPostOAuthPath(null));
  });

  it("stays on the current route when the provider sign-in fails", async () => {
    auth.signInWithOAuth.mockResolvedValue("cancelled");
    const { result } = renderHook(() => useMobileOAuthSignIn());

    await act(async () => {
      result.current("facebook");
    });

    expect(auth.signInWithOAuth).toHaveBeenCalledWith("facebook");
    expect(router.push).not.toHaveBeenCalled();
  });
});
