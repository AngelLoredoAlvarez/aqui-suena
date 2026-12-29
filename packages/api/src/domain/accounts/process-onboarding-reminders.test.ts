import type { AccountNotifier } from "@aqui-suena/api/domain/accounts/account-notifier";
import type {
  OnboardingReminderCandidate,
  OnboardingReminderRepository,
} from "@aqui-suena/api/domain/accounts/onboarding-reminder-repository";
import { ProcessOnboardingReminders } from "@aqui-suena/api/domain/accounts/process-onboarding-reminders";
import { FakeAccountNotifier } from "@aqui-suena/api/testing/notifiers";
import { describe, expect, it, vi } from "vitest";

const NOW = new Date("2026-12-29T12:00:00Z");
const CUTOFF = new Date("2026-12-27T12:00:00Z");

function repository(candidates: OnboardingReminderCandidate[]) {
  const listCandidates = vi.fn<
    (input: { createdBefore: Date; limit: number }) => Promise<OnboardingReminderCandidate[]>
  >(async () => candidates);
  const markSent = vi.fn<(accountId: string, sentAt: Date) => Promise<void>>(async () => {});

  return {
    port: { listCandidates, markSent } satisfies OnboardingReminderRepository,
    listCandidates,
    markSent,
  };
}

describe("ProcessOnboardingReminders", () => {
  it("selects accounts older than 48 hours, sends and marks each candidate", async () => {
    const repo = repository([
      { accountId: "acc-1", email: "one@example.com", locale: "en" },
      { accountId: "acc-2", email: "two@example.com", locale: "es-MX" },
    ]);

    const notifier = new FakeAccountNotifier();

    const sweep = new ProcessOnboardingReminders({
      reminders: repo.port,
      notifier,
      now: () => NOW,
    });

    const processed = await sweep.execute();

    expect(processed).toBe(2);
    expect(repo.listCandidates).toHaveBeenCalledWith({ createdBefore: CUTOFF, limit: 20 });
    expect(notifier.calls).toEqual([
      { event: "onboarding-reminder", recipient: { email: "one@example.com", locale: "en" } },
      { event: "onboarding-reminder", recipient: { email: "two@example.com", locale: "es-MX" } },
    ]);
    expect(repo.markSent).toHaveBeenNthCalledWith(1, "acc-1", NOW);
    expect(repo.markSent).toHaveBeenNthCalledWith(2, "acc-2", NOW);
    expect(notifier.calls.length).toBe(2);
  });

  it("uses the configured batch limit", async () => {
    const repo = repository([]);

    const sweep = new ProcessOnboardingReminders({
      reminders: repo.port,
      notifier: new FakeAccountNotifier(),
      limit: 5,
      now: () => NOW,
    });

    await sweep.execute();

    expect(repo.listCandidates).toHaveBeenCalledWith({ createdBefore: CUTOFF, limit: 5 });
  });

  it("marks the account only after a successful send", async () => {
    const repo = repository([{ accountId: "acc-1", email: "one@example.com", locale: "es-MX" }]);
    const calls: string[] = [];

    const notifier: Pick<AccountNotifier, "onboardingReminder"> = {
      onboardingReminder: vi.fn(async () => {
        calls.push("send");
      }),
    };

    const originalMark = repo.port.markSent;
    repo.port.markSent = vi.fn(async (accountId: string, sentAt: Date) => {
      calls.push("mark");
      await originalMark(accountId, sentAt);
    });

    await new ProcessOnboardingReminders({
      reminders: repo.port,
      notifier,
      now: () => NOW,
    }).execute();

    expect(calls).toEqual(["send", "mark"]);
  });

  it("continues with remaining accounts when a send fails and leaves it unmarked", async () => {
    const repo = repository([
      { accountId: "acc-1", email: "one@example.com", locale: "es-MX" },
      { accountId: "acc-2", email: "two@example.com", locale: "es-MX" },
    ]);

    const onboardingReminder = vi
      .fn()
      .mockRejectedValueOnce(new Error("smtp down"))
      .mockResolvedValueOnce(undefined);

    const onError = vi.fn();

    const processed = await new ProcessOnboardingReminders({
      reminders: repo.port,
      notifier: { onboardingReminder },
      onError,
      now: () => NOW,
    }).execute();

    expect(processed).toBe(1);
    expect(repo.markSent).toHaveBeenCalledTimes(1);
    expect(repo.markSent).toHaveBeenCalledWith("acc-2", NOW);
    expect(onError).toHaveBeenCalledWith("smtp down", "acc-1");
  });

  it("reports a mark failure without stopping the batch", async () => {
    const repo = repository([
      { accountId: "acc-1", email: "one@example.com", locale: "es-MX" },
      { accountId: "acc-2", email: "two@example.com", locale: "es-MX" },
    ]);
    repo.markSent.mockRejectedValueOnce(new Error("d1 unavailable"));

    const notifier = new FakeAccountNotifier();
    const onError = vi.fn();

    const processed = await new ProcessOnboardingReminders({
      reminders: repo.port,
      notifier,
      onError,
      now: () => NOW,
    }).execute();

    expect(processed).toBe(1);
    expect(onError).toHaveBeenCalledWith("d1 unavailable", "acc-1");
    expect(repo.markSent).toHaveBeenLastCalledWith("acc-2", NOW);
  });

  it("returns zero without sending when there are no candidates", async () => {
    const repo = repository([]);
    const notifier = new FakeAccountNotifier();

    const processed = await new ProcessOnboardingReminders({
      reminders: repo.port,
      notifier,
      now: () => NOW,
    }).execute();

    expect(processed).toBe(0);
    expect(notifier.calls).toEqual([]);
    expect(repo.markSent).not.toHaveBeenCalled();
  });
});
