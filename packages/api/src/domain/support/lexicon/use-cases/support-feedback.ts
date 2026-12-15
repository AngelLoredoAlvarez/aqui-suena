import type { FeatureFlags } from "@aqui-suena/api/domain/flags/feature-flags";
import { normalizeSupportText } from "@aqui-suena/api/domain/support/answer/support-chat-text";
import type { SupportSuggestion } from "@aqui-suena/api/domain/support/answer/support-suggestions";
import type { SupportVocabularySource } from "@aqui-suena/api/domain/support/answer/support-typo-tolerance";
import {
  DEFAULT_SUPPORT_FEEDBACK_POLICY,
  deriveSupportFeedbackObservations,
  type SupportFeedbackEvent,
  type SupportFeedbackPair,
  type SupportFeedbackPolicy,
  type SupportFeedbackPurgeCounts,
  type SupportFeedbackRepository,
  type SupportLearnedVariant,
  type SupportSuggestionOffer,
  selectLearnedVariants,
} from "@aqui-suena/api/domain/support/lexicon/support-feedback";

export type SupportFeedbackDeps = {
  readonly repository: SupportFeedbackRepository;
  readonly vocabulary?: Pick<SupportVocabularySource, "load">;
  readonly flags?: Pick<FeatureFlags, "isEnabled">;
  readonly now?: () => Date;
  readonly generateId?: () => string;
  readonly policy?: Partial<SupportFeedbackPolicy>;
  readonly onError?: (message: string, error: unknown) => void;
};

export type SupportFeedbackMaintenanceResult = {
  readonly enabled: boolean;
  readonly learned: number;
  readonly purged: SupportFeedbackPurgeCounts;
};

export class SupportFeedback {
  private readonly now: () => Date;
  private readonly generateId: () => string;
  private readonly policy: SupportFeedbackPolicy;

  constructor(private readonly deps: SupportFeedbackDeps) {
    this.now = deps.now ?? (() => new Date());
    this.generateId = deps.generateId ?? (() => crypto.randomUUID());
    this.policy = { ...DEFAULT_SUPPORT_FEEDBACK_POLICY, ...deps.policy };
  }

  async recordLowConfidence(input: {
    readonly message: string;
    readonly suggestions: readonly SupportSuggestion[];
    readonly conversationId?: string;
  }): Promise<void> {
    try {
      if (!(await this.enabled()) || this.deps.vocabulary === undefined) {
        return;
      }

      if (input.suggestions.length === 0) {
        return;
      }

      const vocabulary = await this.deps.vocabulary.load();

      const observations = deriveSupportFeedbackObservations({
        message: input.message,
        suggestions: input.suggestions,
        vocabulary,
        policy: this.policy,
      });

      if (observations.pairs.length === 0) {
        return;
      }

      const now = this.now();

      const expiresAt = this.expiresAt(now, this.policy.feedbackRetentionSeconds);

      const events: SupportFeedbackEvent[] = observations.pairs.map((pair) => ({
        id: this.generateId(),
        kind: "unresolved",
        variant: pair.variant,
        canonical: pair.canonical,
        createdAt: now,
        expiresAt,
      }));

      await this.deps.repository.recordEvents(events);

      if (input.conversationId !== undefined && observations.offers.length > 0) {
        const conversationId = input.conversationId;

        const offers: SupportSuggestionOffer[] = observations.offers.map((offer) => ({
          id: this.generateId(),
          conversationId,
          variant: offer.variant,
          canonical: offer.canonical,
          query: offer.query,
          createdAt: now,
          expiresAt,
        }));

        await this.deps.repository.replacePendingOffers({
          conversationId,
          offers,
        });
      }
    } catch (error) {
      this.report("support-feedback: record low confidence failed", error);
    }
  }

  async recordAccepted(input: {
    readonly conversationId: string;
    readonly message: string;
  }): Promise<void> {
    try {
      if (!(await this.enabled())) {
        return;
      }

      const now = this.now();

      const offers = await this.deps.repository.takePendingOffers({
        conversationId: input.conversationId,
        now,
      });

      if (offers.length === 0) {
        return;
      }

      const normalizedMessage = normalizeSupportText(input.message);

      const accepted = new Map<string, SupportFeedbackPair>();

      for (const offer of offers) {
        if (offer.query === normalizedMessage) {
          accepted.set(`${offer.variant}\0${offer.canonical}`, {
            variant: offer.variant,
            canonical: offer.canonical,
          });
        }
      }

      if (accepted.size === 0) {
        return;
      }

      const expiresAt = this.expiresAt(now, this.policy.feedbackRetentionSeconds);

      const events: SupportFeedbackEvent[] = [...accepted.values()].map((pair) => ({
        id: this.generateId(),
        kind: "accepted_correction",
        variant: pair.variant,
        canonical: pair.canonical,
        createdAt: now,
        expiresAt,
      }));

      await this.deps.repository.recordEvents(events);
    } catch (error) {
      this.report("support-feedback: record accepted correction failed", error);
    }
  }

  async maintain(): Promise<SupportFeedbackMaintenanceResult> {
    const now = this.now();
    let enabled = false;
    let learned: SupportLearnedVariant[] = [];

    try {
      enabled = await this.enabled();

      if (enabled && this.deps.vocabulary !== undefined) {
        const vocabulary = await this.deps.vocabulary.load();

        const aggregates = await this.deps.repository.listAggregates({
          now,
          limit: this.policy.maxAggregateCandidates,
        });

        const selected = selectLearnedVariants({
          aggregates,
          vocabulary,
          policy: this.policy,
        });

        const expiresAt = this.expiresAt(now, this.policy.learnedVariantRetentionSeconds);

        learned = selected.map((entry) => ({
          ...entry,
          updatedAt: now,
          expiresAt,
        }));

        if (learned.length > 0) {
          await this.deps.repository.upsertLearnedVariants({
            now,
            entries: learned,
            limit: this.policy.maxLearnedVariants,
          });
        }
      }
    } catch (error) {
      this.report("support-feedback: aggregate learned variants failed", error);
    }

    let purged: SupportFeedbackPurgeCounts = { events: 0, offers: 0, variants: 0 };

    try {
      purged = await this.deps.repository.deleteExpired(now);
    } catch (error) {
      this.report("support-feedback: purge expired data failed", error);
    }

    return { enabled, learned: learned.length, purged };
  }

  private async enabled(): Promise<boolean> {
    if (this.deps.flags === undefined) {
      return false;
    }

    try {
      return await this.deps.flags.isEnabled("supportLearnedVariants");
    } catch (error) {
      this.report("support-feedback: feature flag failed", error);

      return false;
    }
  }

  private expiresAt(now: Date, seconds: number): Date {
    return new Date(now.getTime() + seconds * 1000);
  }

  private report(message: string, error: unknown): void {
    if (this.deps.onError !== undefined) {
      this.deps.onError(message, error);

      return;
    }

    console.error(message, error);
  }
}
