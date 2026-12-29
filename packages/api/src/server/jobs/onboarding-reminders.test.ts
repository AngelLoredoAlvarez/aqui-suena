import type { WorkerEnv } from "@aqui-suena/api/server/worker-env";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let runOnboardingReminders: (env: WorkerEnv) => Promise<void>;

const mocks = vi.hoisted(() => ({
  createAccountNotifier: vi.fn(),
  sweepExecute: vi.fn(),
  sweepDeps: undefined as
    | {
        readonly onError?: (message: string, accountId: string) => void;
      }
    | undefined,
}));

vi.mock("@aqui-suena/api/server/composition/email", () => ({
  createAccountNotifier: mocks.createAccountNotifier,
}));

vi.mock("@aqui-suena/api/infrastructure/accounts/d1-onboarding-reminder-repository", () => ({
  D1OnboardingReminderRepository: class {},
}));

vi.mock("@aqui-suena/api/domain/accounts/process-onboarding-reminders", () => ({
  ProcessOnboardingReminders: class {
    constructor(deps: { readonly onError?: (message: string, accountId: string) => void }) {
      mocks.sweepDeps = deps;
    }

    execute(...args: unknown[]) {
      return mocks.sweepExecute(...args);
    }
  },
}));

const env = { aqui_suena_db: {} } as unknown as WorkerEnv;

beforeEach(async () => {
  mocks.createAccountNotifier.mockReset();
  mocks.sweepExecute.mockReset();
  mocks.sweepDeps = undefined;
  vi.resetModules();
  ({ runOnboardingReminders } = await import("@aqui-suena/api/server/jobs/onboarding-reminders"));
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("runOnboardingReminders", () => {
  it("resolves without throwing when email is unconfigured", async () => {
    mocks.createAccountNotifier.mockReturnValue(undefined);

    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(runOnboardingReminders(env)).resolves.toBeUndefined();

    expect(error).toHaveBeenCalledWith(
      "worker: onboarding reminders skipped, email is unconfigured",
    );
    expect(mocks.sweepExecute).not.toHaveBeenCalled();
  });

  it("runs the reminder sweep and logs per-account failures", async () => {
    mocks.createAccountNotifier.mockReturnValue({ onboardingReminder: vi.fn() });
    mocks.sweepExecute.mockResolvedValue(2);

    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(runOnboardingReminders(env)).resolves.toBeUndefined();

    expect(mocks.sweepExecute).toHaveBeenCalledTimes(1);
    mocks.sweepDeps?.onError?.("smtp down", "acc-1");

    expect(error).toHaveBeenCalledWith("worker: onboarding reminder for acc-1 failed: smtp down");
  });
});
