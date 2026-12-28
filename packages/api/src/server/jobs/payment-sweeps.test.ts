import type { WorkerEnv } from "@aqui-suena/api/server/worker-env";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let runPaymentSweeps: (env: WorkerEnv) => Promise<void>;

const mocks = vi.hoisted(() => ({
  refreshExecute: vi.fn(),
  renewExecute: vi.fn(),
  createPaymentGraph: vi.fn(),
}));

vi.mock("@aqui-suena/api/domain/billing/payments/use-cases/refresh-pending-payments", () => ({
  RefreshPendingPayments: class {
    execute(...args: unknown[]) {
      return mocks.refreshExecute(...args);
    }
  },
}));

vi.mock("@aqui-suena/api/domain/billing/payments/use-cases/renew-subscriptions", () => ({
  RenewSubscriptions: class {
    execute(...args: unknown[]) {
      return mocks.renewExecute(...args);
    }
  },
}));

vi.mock("@aqui-suena/api/domain/billing/subscriptions/use-cases/fail-renewal", () => ({
  FailRenewal: class {},
}));

vi.mock("@aqui-suena/api/domain/billing/subscriptions/use-cases/downgrade-grace", () => ({
  DowngradeExpiredGrace: class {},
}));

vi.mock("@aqui-suena/api/infrastructure/plans/d1-plan-repository", () => ({
  D1PlanRepository: class {},
}));

vi.mock("@aqui-suena/api/server/composition/email", () => ({
  createPaymentNotifier: () => ({}),
  createSubscriptionNotifier: () => ({}),
}));

vi.mock("@aqui-suena/api/server/composition/repositories", () => ({
  createD1Repositories: () => ({
    subscription: {},
    account: {},
    business: {},
  }),
}));

vi.mock("@aqui-suena/api/server/composition/payments", () => ({
  createPaymentGraph: mocks.createPaymentGraph,
}));

function configuredEnv(): WorkerEnv {
  return { CONEKTA_PRIVATE_KEY: "test-key", aqui_suena_db: {} } as unknown as WorkerEnv;
}

beforeEach(async () => {
  mocks.refreshExecute.mockReset();
  mocks.renewExecute.mockReset();
  mocks.createPaymentGraph.mockReset();
  mocks.createPaymentGraph.mockReturnValue({
    payments: {},
    conekta: {},
    createPayment: {},
    completePayment: {},
    failPayment: {},
    expirePayment: {},
  });
  vi.resetModules();
  ({ runPaymentSweeps } = await import("@aqui-suena/api/server/jobs/payment-sweeps"));
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("runPaymentSweeps", () => {
  it("resolves without throwing when Conekta is unconfigured", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(runPaymentSweeps({} as unknown as WorkerEnv)).resolves.toBeUndefined();

    expect(error).toHaveBeenCalledWith("worker: payment sweeps skipped, Conekta is unconfigured");
  });

  it("keeps the worker alive when the refresh sweep fails and still runs the renewal sweep", async () => {
    mocks.refreshExecute.mockRejectedValue(new Error("refresh boom"));
    mocks.renewExecute.mockResolvedValue(undefined);
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(runPaymentSweeps(configuredEnv())).resolves.toBeUndefined();

    expect(mocks.refreshExecute).toHaveBeenCalledTimes(1);
    expect(mocks.renewExecute).toHaveBeenCalledTimes(1);
    expect(error).toHaveBeenCalledWith("worker: pending payment refresh failed: refresh boom");
  });

  it("keeps the worker alive when the renewal sweep fails", async () => {
    mocks.refreshExecute.mockResolvedValue(undefined);
    mocks.renewExecute.mockRejectedValue(new Error("renew boom"));
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(runPaymentSweeps(configuredEnv())).resolves.toBeUndefined();

    expect(error).toHaveBeenCalledWith("worker: subscription renewal failed: renew boom");
  });

  it("skips the sweeps when the payment graph lacks a provider", async () => {
    mocks.createPaymentGraph.mockReturnValue({
      payments: {},
      conekta: undefined,
      createPayment: undefined,
      completePayment: {},
      failPayment: {},
      expirePayment: {},
    });
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(runPaymentSweeps(configuredEnv())).resolves.toBeUndefined();

    expect(error).toHaveBeenCalledWith("worker: payment sweeps skipped, Conekta is unconfigured");
    expect(mocks.refreshExecute).not.toHaveBeenCalled();
    expect(mocks.renewExecute).not.toHaveBeenCalled();
  });
});
