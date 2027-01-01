// @vitest-environment jsdom

import AuthCallbackPage from "@aqui-suena/web/app/auth/callback/page";
import ForgotPasswordPage from "@aqui-suena/web/app/forgot-password/page";
import LoginPage from "@aqui-suena/web/app/login/page";
import BusinessRegistrationCategoryPage from "@aqui-suena/web/app/owner/register/page";
import BusinessRegistrationSubcategoryPage from "@aqui-suena/web/app/owner/register/subcategory/page";
import PasswordUpdatedPage from "@aqui-suena/web/app/password-updated/page";
import RecoverySentPage from "@aqui-suena/web/app/recovery-sent/page";
import RegisterPage from "@aqui-suena/web/app/register/page";
import ResetPasswordPage from "@aqui-suena/web/app/reset-password/page";
import VerifyEmailPage from "@aqui-suena/web/app/verify-email/page";
import { act, createElement, type ReactElement, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  back: vi.fn(),
  params: new URLSearchParams(),
}));

const session = vi.hoisted(() => ({
  status: "unauthenticated" as string,
  error: null as string | null,
  signingIn: false,
  oauthError: null as string | null,
  oauthSigningIn: false,
  signInWithPassword: vi.fn(),
  signInWithOAuth: vi.fn(),
  signUp: vi.fn(),
  signingUp: false,
  signUpError: null,
  requestPasswordReset: vi.fn(),
  requestingPasswordReset: false,
  passwordResetRequestError: null,
  verifyRecoveryOtp: vi.fn(),
  verifyingRecoveryOtp: false,
  recoveryOtpError: null,
  updatePassword: vi.fn(),
  updatingPassword: false,
  updatePasswordError: null,
  verifyOtp: vi.fn(),
  verifyingOtp: false,
  verifyOtpError: null,
  resend: vi.fn(),
  resendingOtp: false,
}));

const routes = vi.hoisted(() => ({
  webOAuthErrorFromSearch: vi.fn(() => null as string | null),
  authEmailFromParam: vi.fn((value: string | null | undefined) => value?.trim() ?? ""),
  webOAuthCallbackDestination: vi.fn(() => "/" as string | null),
}));

const locale = vi.hoisted(() => ({
  dictionary: new Proxy({}, { get: (_target, key) => (typeof key === "string" ? key : undefined) }),
  locale: "es" as const,
  onChange: () => {},
}));

type RegistrationDraft = {
  classification: { category: string | null; subcategory?: string | null };
};

const draft = vi.hoisted(() => ({
  ready: true,
  draft: undefined as RegistrationDraft | undefined,
  updateClassification: vi.fn(),
}));

const paths = vi.hoisted(() => ({
  register: vi.fn(() => "/after-register" as string | null),
  forgot: vi.fn(() => "/recovery-sent" as string | null),
  password: vi.fn(() => "/password-updated" as string | null),
  verify: vi.fn(() => "/verified" as string | null),
}));

const registration = vi.hoisted(() => ({
  businessDetailsPath: vi.fn(() => "/details"),
  businessSubcategoryPath: vi.fn((category: string) => `/subcategory?category=${category}`),
  businessRegistrationStepTabs: vi.fn(() => [{ key: "category", target: "/step" }]),
  businessRegistrationSpotTab: vi.fn(() => true),
  EMPTY_BUSINESS_CLASSIFICATION: { category: null },
  parsed: { category: "trades", categoryOther: null } as {
    category: string | null;
    categoryOther: string | null;
  },
  routes: { category: "/owner/register" },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
  useSearchParams: () => router.params,
}));

vi.mock("tamagui", () => {
  const host =
    (tag: string) =>
    ({ children, ...props }: { children?: ReactNode; [key: string]: unknown }) =>
      createElement(tag, props, children);

  return { YStack: host("div"), XStack: host("div"), Text: host("span") };
});

vi.mock("@aqui-suena/web/app/auth-page-shell", () => ({
  AuthPageShell: ({ children }: { children: (variant: string) => ReactNode }) =>
    createElement("div", { "data-testid": "shell" }, children("mobile")),
}));

vi.mock("@aqui-suena/web/app/auth-routes", () => routes);

vi.mock("@aqui-suena/ui/i18n", () => ({ useLocale: () => locale }));

vi.mock("@aqui-suena/ui/auth", () => {
  return {
    useAuthSession: () => session,
    LoginScreen: ({
      onSubmit,
      onGoogle,
      onFacebook,
      onCreateAccount,
      onForgotPassword,
      socialError,
    }: Record<string, (...args: unknown[]) => void>) =>
      createElement(
        "div",
        { "data-testid": "login-screen", "data-social-error": socialError ?? "none" },
        createElement(
          "button",
          { type: "button", onClick: () => onSubmit?.({ email: "a@b.c", password: "pw" }) },
          "submit",
        ),
        createElement("button", { type: "button", onClick: () => onGoogle?.() }, "google"),
        createElement("button", { type: "button", onClick: () => onFacebook?.() }, "facebook"),
        createElement("button", { type: "button", onClick: () => onCreateAccount?.() }, "create"),
        createElement("button", { type: "button", onClick: () => onForgotPassword?.() }, "forgot"),
      ),
    RegisterScreen: ({
      onSubmit,
      onGoogle,
      onFacebook,
      onSignIn,
    }: Record<string, (...args: unknown[]) => void>) =>
      createElement(
        "div",
        { "data-testid": "register-screen" },
        createElement(
          "button",
          { type: "button", onClick: () => onSubmit?.({ email: "a@b.c", password: "pw" }) },
          "submit",
        ),
        createElement("button", { type: "button", onClick: () => onGoogle?.() }, "google"),
        createElement("button", { type: "button", onClick: () => onFacebook?.() }, "facebook"),
        createElement("button", { type: "button", onClick: () => onSignIn?.() }, "signin"),
      ),
    ForgotPasswordScreen: ({ onSubmit }: Record<string, (...args: unknown[]) => void>) =>
      createElement(
        "div",
        { "data-testid": "forgot-screen" },
        createElement(
          "button",
          { type: "button", onClick: () => onSubmit?.({ email: "a@b.c" }) },
          "submit",
        ),
      ),
    ResetPasswordScreen: ({ onSubmit }: Record<string, (...args: unknown[]) => void>) =>
      createElement(
        "div",
        { "data-testid": "reset-screen" },
        createElement(
          "button",
          { type: "button", onClick: () => onSubmit?.({ password: "new", confirmation: "new" }) },
          "submit",
        ),
      ),
    VerifyEmailScreen: ({
      email,
      title,
      onVerify,
      onResend,
    }: Record<string, (...args: unknown[]) => void>) =>
      createElement(
        "div",
        { "data-testid": "verify-screen", "data-email": email, "data-title": title ?? "" },
        createElement("button", { type: "button", onClick: () => onVerify?.("123456") }, "verify"),
        createElement("button", { type: "button", onClick: () => onResend?.() }, "resend"),
      ),
    PasswordUpdatedScreen: ({ onSignIn }: Record<string, (...args: unknown[]) => void>) =>
      createElement(
        "div",
        { "data-testid": "password-updated-screen" },
        createElement("button", { type: "button", onClick: () => onSignIn?.() }, "signin"),
      ),
    RecoverySentScreen: ({ email, onEnterCode }: Record<string, (...args: unknown[]) => void>) =>
      createElement(
        "div",
        { "data-testid": "recovery-sent-screen", "data-email": email },
        createElement("button", { type: "button", onClick: () => onEnterCode?.() }, "enter-code"),
      ),
    authPostRegisterPath: paths.register,
    authPostForgotPasswordPath: paths.forgot,
    authPostPasswordUpdatePath: paths.password,
    authPostVerifyPath: paths.verify,
  };
});

vi.mock("@aqui-suena/ui/auth/routes", () => ({
  authRoutes: {
    signIn: "/login",
    forgotPassword: "/forgot-password",
    createAccount: "/register",
    resetPassword: "/reset-password",
    passwordUpdated: "/password-updated",
  },
  authEmailPath: (route: string, email: string) => `${route}?email=${encodeURIComponent(email)}`,
}));

vi.mock("@aqui-suena/ui/business-registration", () => ({
  BusinessCategoryScreen: ({
    onSelectStep,
    onDraftChange,
    onOpenSubcategory,
    onSubmit,
  }: Record<string, (...args: unknown[]) => void>) =>
    createElement(
      "div",
      { "data-testid": "category-screen" },
      createElement(
        "button",
        { type: "button", onClick: () => onSelectStep?.({ target: "/step" }) },
        "step",
      ),
      createElement(
        "button",
        { type: "button", onClick: () => onDraftChange?.({ category: "food" }) },
        "draft",
      ),
      createElement(
        "button",
        { type: "button", onClick: () => onOpenSubcategory?.("food") },
        "subcategory",
      ),
      createElement(
        "button",
        { type: "button", onClick: () => onSubmit?.({ category: "food" }) },
        "submit",
      ),
    ),
  businessDetailsPath: registration.businessDetailsPath,
  businessRegistrationStepTabs: registration.businessRegistrationStepTabs,
  businessSubcategoryPath: registration.businessSubcategoryPath,
  businessRegistrationRoutes: registration.routes,
  parseBusinessClassificationParams: () => registration.parsed,
  EMPTY_BUSINESS_CLASSIFICATION: registration.EMPTY_BUSINESS_CLASSIFICATION,
  useBusinessRegistrationSpotTab: registration.businessRegistrationSpotTab,
  BusinessSubcategoryScreen: ({
    category,
    initialSubcategory,
    onSelectStep,
    onDraftChange,
    onSubmit,
  }: Record<string, (...args: unknown[]) => void>) =>
    createElement(
      "div",
      {
        "data-testid": "subcategory-screen",
        "data-category": String(category),
        "data-initial": String(initialSubcategory),
      },
      createElement(
        "button",
        { type: "button", onClick: () => onSelectStep?.({ target: "/step" }) },
        "step",
      ),
      createElement(
        "button",
        { type: "button", onClick: () => onDraftChange?.({ subcategory: "electrician" }) },
        "draft",
      ),
      createElement(
        "button",
        { type: "button", onClick: () => onSubmit?.({ subcategory: "electrician" }) },
        "submit",
      ),
    ),
}));

vi.mock("@aqui-suena/ui/business-registration/use-business-registration-draft", () => ({
  useBusinessRegistrationDraft: () => draft,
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

function byTestId(testID: string): HTMLElement {
  const node = container?.querySelector<HTMLElement>(`[data-testid="${testID}"]`) ?? null;

  expect(node).not.toBeNull();

  return node as HTMLElement;
}

function buttonWithText(text: string): HTMLElement {
  const button = Array.from(container?.querySelectorAll("button") ?? []).find(
    (candidate) => candidate.textContent === text,
  );

  expect(button).not.toBeUndefined();

  return button as HTMLElement;
}

async function clickAsync(element: HTMLElement): Promise<void> {
  await act(async () => {
    element.click();
    await Promise.resolve();
    await Promise.resolve();
  });
}

beforeEach(() => {
  router.push.mockReset();
  router.replace.mockReset();
  router.params = new URLSearchParams("email=owner%40example.com");
  routes.webOAuthErrorFromSearch.mockReset().mockReturnValue(null);
  routes.webOAuthCallbackDestination.mockReset().mockReturnValue("/");
  session.status = "unauthenticated";
  session.signInWithPassword.mockReset().mockResolvedValue(null);
  session.signInWithOAuth.mockReset().mockResolvedValue(null);
  session.signUp.mockReset().mockResolvedValue(null);
  session.requestPasswordReset.mockReset().mockResolvedValue(null);
  session.verifyRecoveryOtp.mockReset().mockResolvedValue({ status: "verified" });
  session.updatePassword.mockReset().mockResolvedValue(null);
  session.verifyOtp.mockReset().mockResolvedValue({ status: "verified" });
  session.resend.mockReset().mockResolvedValue(undefined);
  paths.register.mockReset().mockReturnValue("/after-register");
  paths.forgot.mockReset().mockReturnValue("/recovery-sent");
  paths.password.mockReset().mockReturnValue("/password-updated");
  paths.verify.mockReset().mockReturnValue("/verified");
  draft.ready = true;
  draft.draft = { classification: { category: "food" } };
  registration.parsed = { category: "trades", categoryOther: null };
  draft.updateClassification.mockReset();
  window.history.replaceState(null, "", "/login");
});

afterEach(() => {
  if (root !== null) {
    act(() => {
      root?.unmount();
    });
    root = null;
  }
  container?.remove();
  container = null;
});

describe("LoginPage", () => {
  it("signs in with a password and navigates home on success", async () => {
    renderComponent(<LoginPage />);

    await clickAsync(buttonWithText("submit"));

    expect(session.signInWithPassword).toHaveBeenCalledWith({ email: "a@b.c", password: "pw" });
    expect(router.push).toHaveBeenCalledWith("/");
  });

  it("does not navigate when password sign-in fails", async () => {
    session.signInWithPassword.mockResolvedValue("invalid-credentials");
    renderComponent(<LoginPage />);

    await clickAsync(buttonWithText("submit"));

    expect(router.push).not.toHaveBeenCalled();
  });

  it("starts OAuth and navigates to register and recovery routes", async () => {
    renderComponent(<LoginPage />);

    await clickAsync(buttonWithText("google"));
    await clickAsync(buttonWithText("facebook"));
    await clickAsync(buttonWithText("create"));
    await clickAsync(buttonWithText("forgot"));

    expect(session.signInWithOAuth).toHaveBeenNthCalledWith(1, "google");
    expect(session.signInWithOAuth).toHaveBeenNthCalledWith(2, "facebook");
    expect(router.push).toHaveBeenCalledWith("/register");
    expect(router.push).toHaveBeenCalledWith("/forgot-password");
  });

  it("shows an OAuth callback error from the query string and cleans the URL", () => {
    routes.webOAuthErrorFromSearch.mockReturnValue("cancelled");
    window.history.replaceState(null, "", "/login?oauth_error=cancelled");

    renderComponent(<LoginPage />);

    expect(byTestId("login-screen").dataset.socialError).toBe("cancelled");
    expect(window.location.search).toBe("");
  });
});

describe("RegisterPage", () => {
  it("signs up with the active locale and navigates to the next step", async () => {
    renderComponent(<RegisterPage />);

    await clickAsync(buttonWithText("submit"));

    expect(session.signUp).toHaveBeenCalledWith({
      email: "a@b.c",
      password: "pw",
      locale: "es",
    });
    expect(router.push).toHaveBeenCalledWith("/after-register");
  });

  it("wires OAuth buttons and the sign-in link", async () => {
    renderComponent(<RegisterPage />);

    await clickAsync(buttonWithText("google"));
    await clickAsync(buttonWithText("facebook"));
    await clickAsync(buttonWithText("signin"));

    expect(session.signInWithOAuth).toHaveBeenNthCalledWith(1, "google");
    expect(session.signInWithOAuth).toHaveBeenNthCalledWith(2, "facebook");
    expect(router.push).toHaveBeenCalledWith("/login");
  });
});

describe("auth destination guards", () => {
  it("does not navigate when the post-register path is unavailable", async () => {
    paths.register.mockReturnValue(null);
    renderComponent(<RegisterPage />);

    await clickAsync(buttonWithText("submit"));

    expect(router.push).not.toHaveBeenCalled();
  });

  it("does not navigate when the recovery path is unavailable", async () => {
    paths.forgot.mockReturnValue(null);
    renderComponent(<ForgotPasswordPage />);

    await clickAsync(buttonWithText("submit"));

    expect(router.push).not.toHaveBeenCalled();
  });

  it("does not navigate when the password-updated path is unavailable", async () => {
    paths.password.mockReturnValue(null);
    renderComponent(<ResetPasswordPage />);
    await clickAsync(buttonWithText("verify"));
    await clickAsync(buttonWithText("submit"));

    expect(router.push).not.toHaveBeenCalled();
  });

  it("does not navigate when the verify path is unavailable", async () => {
    paths.verify.mockReturnValue(null);
    renderComponent(<VerifyEmailPage />);

    await clickAsync(buttonWithText("verify"));

    expect(router.push).not.toHaveBeenCalled();
  });
});

describe("ForgotPasswordPage", () => {
  it("requests a password reset and navigates to the recovery step", async () => {
    renderComponent(<ForgotPasswordPage />);

    await clickAsync(buttonWithText("submit"));

    expect(session.requestPasswordReset).toHaveBeenCalledWith("a@b.c");
    expect(router.push).toHaveBeenCalledWith("/recovery-sent");
  });
});

describe("ResetPasswordPage", () => {
  it("verifies the recovery code, then updates the password", async () => {
    renderComponent(<ResetPasswordPage />);

    expect(byTestId("verify-screen").dataset.email).toBe("owner@example.com");
    expect(byTestId("verify-screen").dataset.title).toBe("recoverPasswordTitle");

    await clickAsync(buttonWithText("verify"));

    expect(session.verifyRecoveryOtp).toHaveBeenCalledWith({
      email: "owner@example.com",
      token: "123456",
    });
    expect(byTestId("reset-screen")).toBeTruthy();

    await clickAsync(buttonWithText("submit"));

    expect(session.updatePassword).toHaveBeenCalledWith("new");
    expect(router.push).toHaveBeenCalledWith("/password-updated");
  });

  it("resends the recovery email and keeps the code step when verification fails", async () => {
    session.verifyRecoveryOtp.mockResolvedValue({ status: "invalid" });
    renderComponent(<ResetPasswordPage />);

    await clickAsync(buttonWithText("resend"));
    await clickAsync(buttonWithText("verify"));

    expect(session.requestPasswordReset).toHaveBeenCalledWith("owner@example.com");
    expect(byTestId("verify-screen")).toBeTruthy();
  });
});

describe("VerifyEmailPage", () => {
  it("verifies the email code and navigates on success", async () => {
    renderComponent(<VerifyEmailPage />);

    await clickAsync(buttonWithText("verify"));

    expect(session.verifyOtp).toHaveBeenCalledWith({
      email: "owner@example.com",
      token: "123456",
    });
    expect(router.push).toHaveBeenCalledWith("/verified");
  });

  it("resends the verification code", async () => {
    renderComponent(<VerifyEmailPage />);

    await clickAsync(buttonWithText("resend"));

    expect(session.resend).toHaveBeenCalledWith("owner@example.com");
  });
});

describe("PasswordUpdatedPage", () => {
  it("returns to the sign-in route", async () => {
    renderComponent(<PasswordUpdatedPage />);

    await clickAsync(buttonWithText("signin"));

    expect(router.push).toHaveBeenCalledWith("/login");
  });
});

describe("RecoverySentPage", () => {
  it("opens the reset route with the email parameter", async () => {
    renderComponent(<RecoverySentPage />);

    expect(byTestId("recovery-sent-screen").dataset.email).toBe("owner@example.com");

    await clickAsync(buttonWithText("enter-code"));

    expect(router.push).toHaveBeenCalledWith("/reset-password?email=owner%40example.com");
  });
});

describe("AuthCallbackPage", () => {
  it("replaces the route with the resolved destination once", async () => {
    session.status = "authenticated";

    renderComponent(<AuthCallbackPage />);
    await act(async () => {
      await Promise.resolve();
    });

    expect(routes.webOAuthCallbackDestination).toHaveBeenCalledWith({
      callbackUrl: "http://localhost:3000/login",
      status: "authenticated",
    });
    expect(router.replace).toHaveBeenCalledTimes(1);
    expect(router.replace).toHaveBeenCalledWith("/");
  });

  it("stays put while no destination is available", async () => {
    routes.webOAuthCallbackDestination.mockReturnValue(null);
    session.status = "loading";

    renderComponent(<AuthCallbackPage />);
    await act(async () => {
      await Promise.resolve();
    });

    expect(router.replace).not.toHaveBeenCalled();
  });

  it("handles the callback only once across session status changes", async () => {
    session.status = "authenticated";

    renderComponent(<AuthCallbackPage />);
    await act(async () => {
      await Promise.resolve();
    });

    expect(router.replace).toHaveBeenCalledTimes(1);

    session.status = "unauthenticated";
    await act(async () => {
      root?.render(<AuthCallbackPage />);
      await Promise.resolve();
    });

    expect(routes.webOAuthCallbackDestination).toHaveBeenCalledTimes(1);
    expect(router.replace).toHaveBeenCalledTimes(1);
  });
});

describe("BusinessRegistrationCategoryPage", () => {
  it("renders nothing until the draft is ready", () => {
    draft.ready = false;

    renderComponent(<BusinessRegistrationCategoryPage />);

    expect(container?.querySelector('[data-testid="category-screen"]')).toBeNull();
  });

  it("renders the empty classification when no draft exists", () => {
    draft.draft = undefined;

    renderComponent(<BusinessRegistrationCategoryPage />);

    expect(byTestId("category-screen")).toBeTruthy();
    expect(registration.businessRegistrationStepTabs).toHaveBeenLastCalledWith(
      expect.objectContaining({
        classification: { category: null },
        activeStep: "category",
      }),
    );
  });

  it("wires step, draft, subcategory and submit navigation", async () => {
    renderComponent(<BusinessRegistrationCategoryPage />);

    expect(byTestId("category-screen")).toBeTruthy();
    expect(registration.businessRegistrationStepTabs).toHaveBeenCalledWith(
      expect.objectContaining({ activeStep: "category", spotEnabled: true }),
    );

    await clickAsync(buttonWithText("step"));
    await clickAsync(buttonWithText("draft"));
    await clickAsync(buttonWithText("subcategory"));
    await clickAsync(buttonWithText("submit"));

    expect(router.push).toHaveBeenCalledWith("/step");
    expect(draft.updateClassification).toHaveBeenCalledWith({ category: "food" });
    expect(router.push).toHaveBeenCalledWith("/subcategory?category=food");
    expect(registration.businessDetailsPath).toHaveBeenCalled();
    expect(router.push).toHaveBeenCalledWith("/details");
  });
});

describe("BusinessRegistrationSubcategoryPage", () => {
  it("redirects to the category step when the category is not selectable", async () => {
    registration.parsed = { category: "food", categoryOther: null };

    renderComponent(<BusinessRegistrationSubcategoryPage />);
    await act(async () => {
      await Promise.resolve();
    });

    expect(router.replace).toHaveBeenCalledWith("/owner/register");
    expect(container?.querySelector('[data-testid="subcategory-screen"]')).toBeNull();
  });

  it("hydrates a matching stored subcategory and wires step, draft and submit navigation", async () => {
    draft.draft = { classification: { category: "trades", subcategory: "plumber" } };

    renderComponent(<BusinessRegistrationSubcategoryPage />);

    const screen = byTestId("subcategory-screen");

    expect(screen.dataset.category).toBe("trades");
    expect(screen.dataset.initial).toBe("plumber");

    await clickAsync(buttonWithText("step"));
    await clickAsync(buttonWithText("draft"));
    await clickAsync(buttonWithText("submit"));

    expect(router.push).toHaveBeenCalledWith("/step");
    expect(draft.updateClassification).toHaveBeenCalledWith({
      category: "trades",
      subcategory: "electrician",
      subcategoryOther: null,
    });
    expect(registration.businessDetailsPath).toHaveBeenCalledWith(
      expect.objectContaining({ category: "trades", subcategory: "electrician" }),
    );
    expect(router.push).toHaveBeenCalledWith("/details");
  });

  it("starts with no subcategory when the stored draft belongs to another category", () => {
    draft.draft = { classification: { category: "food", subcategory: null } };

    renderComponent(<BusinessRegistrationSubcategoryPage />);

    expect(byTestId("subcategory-screen").dataset.initial).toBe("null");
  });

  it("starts with no subcategory when the matching draft has none stored", () => {
    draft.draft = { classification: { category: "trades", subcategory: null } };

    renderComponent(<BusinessRegistrationSubcategoryPage />);

    expect(byTestId("subcategory-screen").dataset.initial).toBe("null");
  });

  it("renders nothing until the draft is ready", () => {
    draft.ready = false;

    renderComponent(<BusinessRegistrationSubcategoryPage />);

    expect(container?.querySelector('[data-testid="subcategory-screen"]')).toBeNull();
  });
});
