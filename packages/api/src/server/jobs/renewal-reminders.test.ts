import type { WorkerEnv } from "@aqui-suena/api/server/worker-env";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let runRenewalReminders: (env: WorkerEnv) => Promise<void>;

const mocks = vi.hoisted(() => ({
  createSubscriptionNotifier: vi.fn(),
  sweepExecute: vi.fn(),
}));

vi.mock("@aqui-suena/api/server/composition/email", () => ({
  createSubscriptionNotifier: mocks.createSubscriptionNotifier,
}));

vi.mock("@aqui-suena/api/server/composition/repositories", () => ({
  createD1Repositories: () => ({ subscription: {}, account: {} }),
}));

vi.mock("@aqui-suena/api/infrastructure/billing/subscriptions/d1-reminder-log-repository", () => ({
  D1ReminderLogRepository: class {},
}));

vi.mock("@aqui-suena/api/domain/billing/subscriptions/use-cases/renewal-reminder-service", () => ({
  RenewalReminderService: class {},
}));

vi.mock("@aqui-suena/api/domain/billing/subscriptions/use-cases/process-renewal-reminders", () => ({
  ProcessRenewalReminders: class {
    execute(...args: unknown[]) {
      return mocks.sweepExecute(...args);
    }
  },
}));

const env = {} as unknown as WorkerEnv;

beforeEach(async () => {
  mocks.createSubscriptionNotifier.mockReset();
  mocks.sweepExecute.mockReset();
  vi.resetModules();
  ({ runRenewalReminders } = await import("@aqui-suena/api/server/jobs/renewal-reminders"));
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("runRenewalReminders", () => {
  it("resolves without throwing when email is unconfigured", async () => {
    mocks.createSubscriptionNotifier.mockReturnValue(undefined);
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(runRenewalReminders(env)).resolves.toBeUndefined();

    expect(error).toHaveBeenCalledWith("worker: renewal reminders skipped, email is unconfigured");
    expect(mocks.sweepExecute).not.toHaveBeenCalled();
  });

  it("runs the reminder sweep when email is configured", async () => {
    mocks.createSubscriptionNotifier.mockReturnValue({});
    mocks.sweepExecute.mockResolvedValue(undefined);

    await expect(runRenewalReminders(env)).resolves.toBeUndefined();

    expect(mocks.sweepExecute).toHaveBeenCalledTimes(1);
  });
});
