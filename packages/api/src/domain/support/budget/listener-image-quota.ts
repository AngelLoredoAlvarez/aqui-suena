import type { AiUsageLedger } from "@aqui-suena/api/domain/support/budget/ai-usage";

export const LISTENER_IMAGE_DAILY_LIMIT = 10;

export type ListenerImageQuotaOptions = {
  readonly ledger: Pick<AiUsageLedger, "reserveCount">;
  readonly limit?: number;
  readonly now?: () => Date;
  readonly onError?: (message: string, error: unknown) => void;
};

export class ListenerImageQuota {
  private readonly limit: number;
  private readonly now: () => Date;

  constructor(private readonly options: ListenerImageQuotaOptions) {
    this.limit = options.limit ?? LISTENER_IMAGE_DAILY_LIMIT;
    this.now = options.now ?? (() => new Date());
  }

  async reserve(ipHash: string): Promise<boolean> {
    try {
      return await this.options.ledger.reserveCount({
        day: this.now().toISOString().slice(0, 10),
        scope: `ip:${ipHash}`,
        kind: "vision",
        limit: this.limit,
      });
    } catch (error) {
      this.report("listener-image-quota: reservation failed", error);

      return false;
    }
  }

  private report(message: string, error: unknown): void {
    if (this.options.onError !== undefined) {
      this.options.onError(message, error);

      return;
    }

    console.error(message, error);
  }
}
