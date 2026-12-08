import type { FeatureFlags } from "@aqui-suena/api/domain/flags/feature-flags";
import type { AccountPlanResolver } from "@aqui-suena/api/domain/plans/account-plan";
import type { PlanId } from "@aqui-suena/api/domain/plans/entitlements";
import type { Plan } from "@aqui-suena/api/domain/plans/plans";
import type {
  AssistantMetricEvent,
  AssistantMetrics,
} from "@aqui-suena/api/domain/support/answer/assistant-metrics";
import type { PlanCatalogRetriever } from "@aqui-suena/api/domain/support/answer/plan-catalog";
import { selectHighlightedMatches } from "@aqui-suena/api/domain/support/answer/plan-priority";
import type {
  ProductCatalogSearch,
  VisibleProduct,
} from "@aqui-suena/api/domain/support/answer/product-catalog";
import { resolveSupportIntent } from "@aqui-suena/api/domain/support/answer/resolve-support-intent";
import type { SupportAnswerModel } from "@aqui-suena/api/domain/support/answer/support-answer-model";
import { validateSupportAnswer } from "@aqui-suena/api/domain/support/answer/support-answer-validation";
import { businessLocationDetails } from "@aqui-suena/api/domain/support/answer/support-business-format";
import { normalizeSupportText } from "@aqui-suena/api/domain/support/answer/support-chat-text";
import {
  DEFAULT_SUPPORT_TIME_ZONE,
  requestedDirectoryDay,
} from "@aqui-suena/api/domain/support/answer/support-directory-intent";
import { renderDirectoryReply } from "@aqui-suena/api/domain/support/answer/support-directory-reply";
import type {
  SupportBusinessProfileEvidence,
  SupportDirectoryEvidence,
  SupportEvidencePack,
} from "@aqui-suena/api/domain/support/answer/support-evidence";
import { SUPPORT_FALLBACKS } from "@aqui-suena/api/domain/support/answer/support-fallbacks";
import type { SupportLink } from "@aqui-suena/api/domain/support/answer/support-links";
import {
  buildBusinessProfileLinks,
  buildProductBusinessLinks,
  buildSupportLinks,
  citedDirectoryEntries,
  citedEntries,
} from "@aqui-suena/api/domain/support/answer/support-links";
import type { SupportLocale } from "@aqui-suena/api/domain/support/answer/support-locale";
import { isPlanCatalogQuestion } from "@aqui-suena/api/domain/support/answer/support-plan-catalog-intent";
import {
  matchesProductQuery,
  type ProductQuery,
} from "@aqui-suena/api/domain/support/answer/support-product-query";
import { renderProductReply } from "@aqui-suena/api/domain/support/answer/support-product-reply";
import { buildSupportPrompt } from "@aqui-suena/api/domain/support/answer/support-prompt";
import {
  isExplicitAppNameQuestion,
  sanitizeSupportReply,
} from "@aqui-suena/api/domain/support/answer/support-reply";
import { formatSupportReply } from "@aqui-suena/api/domain/support/answer/support-reply-format";
import type { BuildBusinessProfileEvidence } from "@aqui-suena/api/domain/support/answer/use-cases/build-business-profile-evidence";
import type { BuildDirectoryEvidence } from "@aqui-suena/api/domain/support/answer/use-cases/build-directory-evidence";
import { buildProductMatchEvidence } from "@aqui-suena/api/domain/support/answer/use-cases/build-product-match-evidence";
import type { BuildSupportEvidence } from "@aqui-suena/api/domain/support/answer/use-cases/build-support-evidence";
import { AiBudgetExceededError } from "@aqui-suena/api/domain/support/budget/ai-budget";
import { contextualQuery } from "@aqui-suena/api/domain/support/conversation/follow-up";
import type {
  MediaInsightRetrievalMatch,
  MediaInsightRetriever,
} from "@aqui-suena/api/domain/support/media/media-insight-retriever";
import {
  detectSpanishProfanity,
  detectSpanishSexualContent,
} from "@aqui-suena/api/domain/support/moderation/spanish-profanity";
import type {
  ModerationAbuseCounter,
  TextModeration,
} from "@aqui-suena/api/domain/support/moderation/support-moderation";
import type {
  ScopeClassification,
  ScopeReason,
  SupportScopeGate,
} from "@aqui-suena/api/domain/support/scope/support-scope-gate";
import type { SupportScopeMetrics } from "@aqui-suena/api/domain/support/scope/support-scope-metrics";

const MAIN_EVIDENCE_LIMIT = 5;
const HIGHLIGHTED_EVIDENCE_LIMIT = 3;
const BLOCK_SUMMARY_LIMIT = 80;

export type AnswerSupportQuestionActor = {
  readonly ipHash?: string;
  readonly accountId?: string;
};

export type AnswerSupportHistoryMessage = {
  readonly role: "user" | "assistant";
  readonly content: string;
};

export type AnswerSupportQuestionInput = {
  readonly message: string;
  readonly locale: SupportLocale;
  readonly actor?: AnswerSupportQuestionActor;
  readonly history?: readonly AnswerSupportHistoryMessage[];
};

export type SupportAnswer = {
  readonly reply: string;
  readonly fallback: boolean;
  readonly links: readonly SupportLink[];
  /** False for blocked, off-topic and failed turns; conversation storage skips them. */
  readonly persist?: boolean;
};

export type AnswerSupportQuestionDeps = {
  readonly plans: PlanCatalogRetriever;
  readonly media?: Pick<MediaInsightRetriever, "retrieve">;
  readonly evidence?: Pick<BuildSupportEvidence, "build">;
  readonly directory?: Pick<BuildDirectoryEvidence, "build">;
  readonly profile?: Pick<BuildBusinessProfileEvidence, "build">;
  readonly productCatalog?: Pick<ProductCatalogSearch, "searchVisible">;
  readonly answer?: SupportAnswerModel;
  readonly plan?: Pick<AccountPlanResolver, "resolve">;
  readonly flags?: Pick<FeatureFlags, "isEnabled">;
  readonly metrics?: Pick<AssistantMetrics, "record">;
  readonly scope?: SupportScopeGate;
  readonly scopeMetrics?: SupportScopeMetrics;
  readonly textModeration?: Pick<TextModeration, "check">;
  readonly moderationAbuse?: Pick<ModerationAbuseCounter, "isBlocked" | "record">;
  readonly now?: () => Date;
  readonly timeZone?: string;
  readonly onError?: (message: string, error: unknown) => void;
};

type ProductFilter = {
  readonly query: ProductQuery;
  readonly businessIds: ReadonlySet<string>;
};

function matchText(match: MediaInsightRetrievalMatch): string {
  return [match.document, match.ocrText ?? "", match.caption ?? ""].join(" ");
}

export class AnswerSupportQuestion {
  private readonly now: () => Date;
  private readonly timeZone: string;

  constructor(private readonly deps: AnswerSupportQuestionDeps) {
    this.now = deps.now ?? (() => new Date());
    this.timeZone = deps.timeZone ?? DEFAULT_SUPPORT_TIME_ZONE;
  }

  async execute(input: AnswerSupportQuestionInput): Promise<SupportAnswer> {
    if (this.deps.answer === undefined) {
      return {
        reply: SUPPORT_FALLBACKS.noAi[input.locale],
        fallback: true,
        links: [],
        persist: false,
      };
    }

    if (await this.isModerationBlocked(input.message, input.actor)) {
      return {
        reply: SUPPORT_FALLBACKS.blocked[input.locale],
        fallback: true,
        links: [],
        persist: false,
      };
    }

    const normalizedMessage = normalizeSupportText(input.message);

    const previousUserMessage = this.previousUserMessage(input.history);

    const retrievalText = contextualQuery(
      normalizedMessage,
      previousUserMessage === undefined ? undefined : normalizeSupportText(previousUserMessage),
    );

    const scope = await this.classifyScope(retrievalText);

    if (scope.scope === "off_topic") {
      await this.recordScopeRejection(scope.reason);

      return {
        reply: SUPPORT_FALLBACKS.outOfScope[input.locale],
        fallback: true,
        links: [],
        persist: false,
      };
    }

    const mediaEnabled = await this.mediaEnabled();

    const intent = resolveSupportIntent(retrievalText, {
      profile: this.deps.profile !== undefined,
      directory: this.deps.directory !== undefined,
    });

    const plansPromise =
      intent.wantsDirectory && !intent.profile
        ? Promise.resolve<Plan[]>([])
        : this.plans(retrievalText);

    const [plans, matches, profile, productResults] = await Promise.all([
      plansPromise,
      this.matches(retrievalText, mediaEnabled),
      this.profileEvidence(intent.profile, retrievalText),
      this.productSearch(intent.productSearchQuery),
    ]);

    const hasProfile = profile !== null && profile.entries.length > 0;

    const directoryIntent = intent.wantsDirectory && !hasProfile;

    const directoryDay = directoryIntent
      ? requestedDirectoryDay(retrievalText, this.now(), this.timeZone)
      : null;

    const listing = directoryIntent && directoryDay === null && intent.directoryListing;

    const directoryBusinessIds =
      intent.directoryProductQuery === null ||
      productResults === null ||
      productResults.length === 0
        ? undefined
        : new Set(productResults.map((product) => product.businessId));

    const productFilterMiss =
      intent.directoryProductQuery !== null &&
      productResults !== null &&
      productResults.length === 0;

    const directory = await this.directoryEvidence(
      directoryIntent,
      directoryDay,
      directoryBusinessIds,
      productFilterMiss,
      listing,
    );

    if (directoryIntent && directory !== null) {
      if (directoryDay !== null && directory.totalOpen === 0) {
        const filteredByProduct =
          intent.directoryProductQuery !== null && directoryBusinessIds !== undefined;

        const fallback = filteredByProduct
          ? SUPPORT_FALLBACKS.noProductOnDay
          : SUPPORT_FALLBACKS.noBusinessesOnDay;

        return {
          reply: fallback[input.locale],
          fallback: true,
          links: [],
        };
      }

      if (directoryDay === null && directory.totalOpen === 0) {
        const fallback = listing
          ? SUPPORT_FALLBACKS.noBusinesses
          : SUPPORT_FALLBACKS.noOpenBusinesses;

        return {
          reply: fallback[input.locale],
          fallback: true,
          links: [],
        };
      }
    }

    const plannedMatches = await this.withAccountPlans(matches);

    const mediaEvidence = await this.buildEvidence(plannedMatches, MAIN_EVIDENCE_LIMIT);

    const productMatches =
      intent.product && !hasProfile ? buildProductMatchEvidence(productResults ?? []) : null;

    const productHours =
      productMatches !== null && productMatches.entries.length > 0
        ? await this.directoryEvidence(
            true,
            null,
            new Set(productMatches.entries.map((entry) => entry.businessId)),
            false,
            true,
          )
        : null;

    const hoursByBusinessId = new Map(
      (productHours?.entries ?? []).map((entry) => [entry.businessId, entry.hours]),
    );

    const evidence: SupportEvidencePack = {
      ...mediaEvidence,
      ...(directory === null ? {} : { directory }),
      ...(profile === null ? {} : { businessProfiles: profile }),
      ...(productMatches === null ? {} : { productMatches }),
    };

    let reply: string;

    if (directoryIntent && directory !== null) {
      reply = renderDirectoryReply({
        locale: input.locale,
        evidence: directory,
        productQuery: intent.directoryProductQuery,
      });
    } else if (intent.product && !hasProfile && productMatches !== null) {
      reply = renderProductReply({
        locale: input.locale,
        evidence: productMatches,
        productQuery: intent.productSearchQuery,
        hoursByBusinessId,
      });
    } else {
      const system = buildSupportPrompt({ locale: input.locale, plans, evidence });

      const user = `<user_message>${input.message}</user_message>`;

      try {
        reply = (
          await this.deps.answer.answer({
            system,
            user,
            ...(input.history === undefined ? {} : { history: input.history }),
          })
        ).text.trim();
      } catch (error) {
        if (error instanceof AiBudgetExceededError) {
          this.report("support-answer: AI budget exhausted", error);

          return {
            reply: SUPPORT_FALLBACKS.budget[input.locale],
            fallback: true,
            links: [],
            persist: false,
          };
        }

        this.report("support-answer: AI call failed", error);

        return {
          reply: SUPPORT_FALLBACKS.error[input.locale],
          fallback: true,
          links: [],
          persist: false,
        };
      }

      if (reply.length === 0) {
        return {
          reply: SUPPORT_FALLBACKS.validation[input.locale],
          fallback: true,
          links: [],
          persist: false,
        };
      }

      const validation = validateSupportAnswer(reply, { evidence, plans });

      if (!validation.valid) {
        this.report(
          "support-answer: validation failed",
          new Error(validation.violations.join(", ")),
        );

        return {
          reply: SUPPORT_FALLBACKS.validation[input.locale],
          fallback: true,
          links: [],
          persist: false,
        };
      }

      reply = sanitizeSupportReply(reply, {
        allowAppName: isExplicitAppNameQuestion(input.message),
        locale: input.locale,
      });
    }

    const productNameByBusiness = new Map<string, string>();

    if (intent.product && !hasProfile) {
      for (const product of productResults ?? []) {
        if (!productNameByBusiness.has(product.businessId)) {
          productNameByBusiness.set(product.businessId, product.productName);
        }
      }
    }

    const productFilter =
      intent.product && !hasProfile && !directoryIntent && intent.productSearchQuery !== null
        ? {
            query: intent.productSearchQuery,
            businessIds: new Set((productResults ?? []).map((product) => product.businessId)),
          }
        : null;

    const highlighted = await this.highlighted(plannedMatches, evidence, reply, productFilter);

    const block = this.highlightedBlock(
      highlighted,
      input.locale,
      productFilter === null ? undefined : productNameByBusiness,
    );

    const profileLinks =
      evidence.businessProfiles === undefined
        ? []
        : buildBusinessProfileLinks(evidence.businessProfiles, reply);

    const productLinks =
      evidence.productMatches === undefined
        ? []
        : buildProductBusinessLinks(evidence.productMatches);

    const links = buildSupportLinks({
      cited: citedEntries(evidence, reply),
      directory:
        evidence.directory === undefined ? [] : citedDirectoryEntries(evidence.directory, reply),
      profileLinks,
      productLinks,
      highlighted: highlighted.entries,
    });

    await this.recordMetrics(evidence, highlighted);

    return { reply: formatSupportReply(`${reply}${block}`), fallback: false, links };
  }

  private previousUserMessage(history: AnswerSupportQuestionInput["history"]): string | undefined {
    if (history === undefined) {
      return undefined;
    }

    for (let index = history.length - 1; index >= 0; index -= 1) {
      const message = history[index];

      if (message !== undefined && message.role === "user" && message.content.trim().length > 0) {
        return message.content;
      }
    }

    return undefined;
  }

  private moderationScopes(actor: AnswerSupportQuestionActor | undefined): string[] {
    const scopes: string[] = [];

    if (actor?.ipHash !== undefined && actor.ipHash.length > 0) {
      scopes.push(`ip:${actor.ipHash}`);
    }

    if (actor?.accountId !== undefined && actor.accountId.length > 0) {
      scopes.push(`account:${actor.accountId}`);
    }

    return scopes;
  }

  private async isModerationBlocked(
    message: string,
    actor: AnswerSupportQuestionActor | undefined,
  ): Promise<boolean> {
    const scopes = this.moderationScopes(actor);

    if (this.deps.moderationAbuse !== undefined && scopes.length > 0) {
      try {
        if (await this.deps.moderationAbuse.isBlocked(scopes)) {
          return true;
        }
      } catch (error) {
        this.report("support-answer: moderation abuse check failed", error);
      }
    }

    const local = [...detectSpanishProfanity(message), ...detectSpanishSexualContent(message)];

    if (local.length > 0) {
      await this.recordModerationAttempt(scopes);

      return true;
    }

    if (this.deps.textModeration === undefined) {
      return false;
    }

    try {
      const decision = await this.deps.textModeration.check(message);

      if (!decision.allowed) {
        await this.recordModerationAttempt(scopes);

        return true;
      }

      return false;
    } catch (error) {
      this.report("support-answer: moderation failed", error);

      return false;
    }
  }

  private async recordModerationAttempt(scopes: readonly string[]): Promise<void> {
    if (this.deps.moderationAbuse === undefined || scopes.length === 0) {
      return;
    }

    try {
      await this.deps.moderationAbuse.record(scopes);
    } catch (error) {
      this.report("support-answer: moderation counter failed", error);
    }
  }

  private async classifyScope(message: string): Promise<ScopeClassification> {
    if (this.deps.scope === undefined) {
      return { scope: "on_topic", reason: "rules" };
    }

    try {
      if (this.deps.scope.classifyWithReason !== undefined) {
        return await this.deps.scope.classifyWithReason(message);
      }

      return {
        scope: await this.deps.scope.classify(message),
        reason: "rules",
      };
    } catch (error) {
      this.report("support-answer: scope classification failed", error);

      return { scope: "on_topic", reason: "rules" };
    }
  }

  private async recordScopeRejection(reason: ScopeReason): Promise<void> {
    if (this.deps.scopeMetrics === undefined) {
      return;
    }

    try {
      await this.deps.scopeMetrics.record(reason);
    } catch (error) {
      this.report("support-answer: scope metrics failed", error);
    }
  }

  private async withAccountPlans(
    matches: readonly MediaInsightRetrievalMatch[],
  ): Promise<MediaInsightRetrievalMatch[]> {
    if (this.deps.plan === undefined || matches.length === 0) {
      return [...matches];
    }

    const resolved = new Map<string, PlanId>();
    const planned: MediaInsightRetrievalMatch[] = [];

    for (const match of matches) {
      let planId = resolved.get(match.accountId);

      if (planId === undefined) {
        try {
          planId = await this.deps.plan.resolve(match.accountId);
        } catch (error) {
          this.report("support-answer: plan resolution failed", error);
          planId = match.planId;
        }

        resolved.set(match.accountId, planId);
      }

      planned.push(planId === match.planId ? match : { ...match, planId });
    }

    return planned;
  }

  private async mediaEnabled(): Promise<boolean> {
    if (this.deps.flags === undefined) {
      return false;
    }

    try {
      return await this.deps.flags.isEnabled("mediaContext");
    } catch (error) {
      this.report("support-answer: media flag failed", error);

      return false;
    }
  }

  private async plans(message: string) {
    try {
      if (this.deps.plans.retrieveAll !== undefined && isPlanCatalogQuestion(message)) {
        return await this.deps.plans.retrieveAll();
      }

      return await this.deps.plans.retrieve(message);
    } catch (error) {
      this.report("support-answer: plan retrieval failed", error);

      return [];
    }
  }

  private async matches(
    message: string,
    mediaEnabled: boolean,
  ): Promise<MediaInsightRetrievalMatch[]> {
    if (!mediaEnabled || this.deps.media === undefined) {
      return [];
    }

    try {
      return await this.deps.media.retrieve({ text: message });
    } catch (error) {
      this.report("support-answer: media retrieval failed", error);

      return [];
    }
  }

  private async productSearch(query: ProductQuery | null): Promise<VisibleProduct[] | null> {
    if (
      query === null ||
      (query.terms.length === 0 && query.categories.length === 0) ||
      this.deps.productCatalog === undefined
    ) {
      return null;
    }

    try {
      return await this.deps.productCatalog.searchVisible(query);
    } catch (error) {
      this.report("support-answer: product search failed", error);

      return null;
    }
  }

  private async profileEvidence(
    enabled: boolean,
    message: string,
  ): Promise<SupportBusinessProfileEvidence | null> {
    if (!enabled || this.deps.profile === undefined) {
      return null;
    }

    try {
      return await this.deps.profile.build(message);
    } catch (error) {
      this.report("support-answer: business profile build failed", error);

      return { entries: [] };
    }
  }

  private async directoryEvidence(
    enabled: boolean,
    day: number | null,
    businessIds: ReadonlySet<string> | undefined,
    productFilterMiss: boolean,
    listing = false,
  ): Promise<SupportDirectoryEvidence | null> {
    if (!enabled || this.deps.directory === undefined) {
      return null;
    }

    try {
      return await this.deps.directory.build({
        ...(day === null ? {} : { day }),
        ...(businessIds === undefined ? {} : { businessIds }),
        ...(productFilterMiss ? { productFilterMiss: true } : {}),
        ...(listing ? { listing: true } : {}),
      });
    } catch (error) {
      this.report("support-answer: directory evidence build failed", error);

      return { entries: [], totalOpen: 0 };
    }
  }

  private async buildEvidence(
    matches: readonly MediaInsightRetrievalMatch[],
    limit: number,
  ): Promise<SupportEvidencePack> {
    if (this.deps.evidence === undefined || matches.length === 0) {
      return { entries: [] };
    }

    try {
      return await this.deps.evidence.build(matches.slice(0, limit), limit);
    } catch (error) {
      this.report("support-answer: evidence build failed", error);

      return { entries: [] };
    }
  }

  private async highlighted(
    matches: readonly MediaInsightRetrievalMatch[],
    evidence: SupportEvidencePack,
    reply: string,
    productFilter: ProductFilter | null = null,
  ): Promise<SupportEvidencePack> {
    const categories = new Set(evidence.entries.map((entry) => entry.businessCategory));
    const citedBusinessIds = new Set([
      ...evidence.entries
        .filter((entry) => reply.includes(entry.businessName))
        .map((entry) => entry.businessId),
      ...(evidence.businessProfiles?.entries ?? [])
        .filter((entry) => reply.includes(entry.businessName))
        .map((entry) => entry.businessId),
      ...(evidence.productMatches?.entries ?? [])
        .filter((entry) => reply.includes(entry.businessName))
        .map((entry) => entry.businessId),
    ]);

    // "Other options" only make sense after citing one of the evidence businesses;
    // a plan-only answer (or any answer that ignored the evidence) gets no block.
    if (citedBusinessIds.size === 0) {
      return { entries: [] };
    }

    const eligibleBusinessIds =
      productFilter === null
        ? undefined
        : new Set([
            ...productFilter.businessIds,
            ...matches
              .filter((match) => matchesProductQuery(matchText(match), productFilter.query))
              .map((match) => match.businessId),
          ]);

    const selected = selectHighlightedMatches(matches, {
      categories,
      citedBusinessIds,
      ...(eligibleBusinessIds === undefined ? {} : { eligibleBusinessIds }),
    });

    return this.buildEvidence(selected, HIGHLIGHTED_EVIDENCE_LIMIT);
  }

  private highlightedBlock(
    evidence: SupportEvidencePack,
    locale: SupportLocale,
    productNames?: ReadonlyMap<string, string>,
  ): string {
    if (evidence.entries.length === 0) {
      return "";
    }

    const title = locale === "es" ? "Otras opciones destacadas" : "Other highlighted options";
    const label = locale === "es" ? "Destacado" : "Featured";

    const lines = evidence.entries.map((entry) => {
      const summary =
        productNames?.get(entry.businessId) ??
        entry.productName ??
        entry.workTitle ??
        entry.ocrText ??
        entry.caption;

      if (summary === null) {
        return `★ ${entry.businessName} | ${label}`;
      }

      const clean = summary.replace(/\s+/g, " ").trim().slice(0, BLOCK_SUMMARY_LIMIT);

      const parts = [
        entry.businessName,
        clean,
        ...businessLocationDetails(entry, locale),
        label,
      ].map((part) => part.replace(/\|/gu, "·"));

      return `★ ${parts.join(" | ")}`;
    });

    return `\n\n${title}:\n${lines.join("\n")}`;
  }

  private async recordMetrics(
    evidence: SupportEvidencePack,
    highlighted: SupportEvidencePack,
  ): Promise<void> {
    if (this.deps.metrics === undefined) {
      return;
    }

    const events: AssistantMetricEvent[] = [
      ...evidence.entries.map((entry) => ({
        businessId: entry.businessId,
        mediaId: entry.mediaId,
        kind: "citation" as const,
        channel: "organic" as const,
      })),
      ...highlighted.entries.map((entry) => ({
        businessId: entry.businessId,
        mediaId: entry.mediaId,
        kind: "impression" as const,
        channel: "highlighted" as const,
      })),
    ];

    if (events.length === 0) {
      return;
    }

    try {
      await this.deps.metrics.record(events);
    } catch (error) {
      this.report("support-answer: metrics failed", error);
    }
  }

  private report(message: string, error: unknown): void {
    if (this.deps.onError !== undefined) {
      this.deps.onError(message, error);

      return;
    }

    console.error(message, error);
  }
}
