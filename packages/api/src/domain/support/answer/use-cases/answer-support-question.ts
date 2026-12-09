import type { FeatureFlags } from "@aqui-suena/api/domain/flags/feature-flags";
import type { AccountPlanResolver } from "@aqui-suena/api/domain/plans/account-plan";
import type { PlanId } from "@aqui-suena/api/domain/plans/entitlements";
import type { Plan } from "@aqui-suena/api/domain/plans/plans";
import type {
  AssistantMetricEvent,
  AssistantMetrics,
} from "@aqui-suena/api/domain/support/answer/assistant-metrics";
import type { PlanCatalogRetriever } from "@aqui-suena/api/domain/support/answer/plan-catalog";
import {
  planPriority,
  selectHighlightedMatches,
} from "@aqui-suena/api/domain/support/answer/plan-priority";
import type {
  ProductCatalogSearch,
  VisibleProduct,
} from "@aqui-suena/api/domain/support/answer/product-catalog";
import { resolveSupportIntent } from "@aqui-suena/api/domain/support/answer/resolve-support-intent";
import type { SupportAnswerModel } from "@aqui-suena/api/domain/support/answer/support-answer-model";
import {
  stripInvalidTimes,
  validateSupportAnswer,
} from "@aqui-suena/api/domain/support/answer/support-answer-validation";
import {
  businessDetails,
  businessLocationDetails,
} from "@aqui-suena/api/domain/support/answer/support-business-format";
import {
  foldForMatch,
  normalizeSupportText,
} from "@aqui-suena/api/domain/support/answer/support-chat-text";
import {
  DEFAULT_SUPPORT_TIME_ZONE,
  requestedDirectoryDay,
} from "@aqui-suena/api/domain/support/answer/support-directory-intent";
import {
  noProductReply,
  renderDirectoryReply,
} from "@aqui-suena/api/domain/support/answer/support-directory-reply";
import type {
  SupportBusinessProfileEvidence,
  SupportDirectoryEvidence,
  SupportEvidenceEntry,
  SupportEvidencePack,
} from "@aqui-suena/api/domain/support/answer/support-evidence";
import { SUPPORT_FALLBACKS } from "@aqui-suena/api/domain/support/answer/support-fallbacks";
import {
  buildHighlightedDescriptionPrompt,
  parseHighlightedDescriptions,
} from "@aqui-suena/api/domain/support/answer/support-highlighted-description";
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
  productQuery,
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
  readonly describeHighlighted?: SupportAnswerModel;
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

function withoutBusinessName(message: string, businessName: string | undefined): string {
  if (businessName === undefined) {
    return message;
  }

  const foldedName = foldForMatch(businessName).trim();

  if (foldedName.length === 0) {
    return message;
  }

  return foldForMatch(message).replace(foldedName, " ");
}

function hasBusinessCard(reply: string, businessName: string): boolean {
  const foldedName = foldForMatch(businessName).trim();

  return reply.split("\n").some((line) => {
    const trimmed = line.trim();

    if (!trimmed.startsWith("‣")) {
      return false;
    }

    const cardName = trimmed.slice(1).split("|")[0]?.trim() ?? "";

    return foldForMatch(cardName) === foldedName;
  });
}

function stripModelBusinessCards(reply: string): string {
  return reply
    .split("\n")
    .filter((line) => {
      const trimmed = line.trimStart();

      return !trimmed.startsWith("‣") && !trimmed.startsWith("★");
    })
    .join("\n");
}

function productQueryText(query: ProductQuery): string {
  return [
    ...query.terms,
    ...query.categories.flatMap((category) => category.alternatives.slice(0, 1)),
  ].join(" ");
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

    const directoryProductQuery = intent.directoryProductQuery;

    const directoryDay = directoryIntent
      ? requestedDirectoryDay(retrievalText, this.now(), this.timeZone)
      : null;

    const listing = directoryIntent && directoryDay === null && intent.directoryListing;

    const plannedMatches = await this.withAccountPlans(matches);

    const plannedProducts = await this.withProductPlans(productResults ?? []);

    const mediaEvidence = await this.buildEvidence(plannedMatches, MAIN_EVIDENCE_LIMIT);

    const mediaProductBusinessIds =
      directoryProductQuery === null
        ? []
        : mediaEvidence.entries
            .filter((entry) =>
              matchesProductQuery(
                [
                  entry.document,
                  entry.ocrText ?? "",
                  entry.caption ?? "",
                  entry.productName ?? "",
                  entry.workTitle ?? "",
                ].join(" "),
                directoryProductQuery,
              ),
            )
            .map((entry) => entry.businessId);

    const directoryBusinessIds =
      directoryProductQuery === null
        ? undefined
        : new Set([
            ...(productResults ?? []).map((product) => product.businessId),
            ...mediaProductBusinessIds,
          ]);

    const productFilterMiss =
      directoryProductQuery !== null && (directoryBusinessIds?.size ?? 0) === 0;

    const directory = await this.directoryEvidence(
      directoryIntent,
      directoryDay,
      directoryBusinessIds,
      productFilterMiss,
      listing,
    );

    const paidPriority = new Map<string, number>();

    for (const product of plannedProducts) {
      if (product.planId === undefined || planPriority(product.planId) === 0) {
        continue;
      }

      paidPriority.set(
        product.businessId,
        Math.max(paidPriority.get(product.businessId) ?? 0, planPriority(product.planId)),
      );
    }

    for (const match of plannedMatches) {
      if (match.planId === "community") {
        continue;
      }

      paidPriority.set(
        match.businessId,
        Math.max(paidPriority.get(match.businessId) ?? 0, planPriority(match.planId)),
      );
    }

    const orderedDirectory =
      directory === null
        ? null
        : {
            ...directory,
            entries: [...directory.entries].sort(
              (left, right) =>
                (paidPriority.get(right.businessId) ?? 0) -
                (paidPriority.get(left.businessId) ?? 0),
            ),
          };

    if (directoryIntent && orderedDirectory !== null) {
      if (directoryDay !== null && orderedDirectory.totalOpen === 0) {
        if (directoryProductQuery !== null) {
          return {
            reply: noProductReply(input.locale, directoryProductQuery, directoryDay),
            fallback: true,
            links: [],
          };
        }

        return {
          reply: SUPPORT_FALLBACKS.noBusinessesOnDay[input.locale],
          fallback: true,
          links: [],
        };
      }

      if (directoryDay === null && orderedDirectory.totalOpen === 0) {
        if (directoryProductQuery !== null) {
          return {
            reply: noProductReply(input.locale, directoryProductQuery, undefined),
            fallback: true,
            links: [],
          };
        }

        return {
          reply: listing
            ? SUPPORT_FALLBACKS.noBusinesses[input.locale]
            : SUPPORT_FALLBACKS.noOpenBusinesses[input.locale],
          fallback: true,
          links: [],
        };
      }
    }

    const productMatches =
      intent.product && !hasProfile ? buildProductMatchEvidence(plannedProducts) : null;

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
      ...(orderedDirectory === null ? {} : { directory: orderedDirectory }),
      ...(profile === null ? {} : { businessProfiles: profile }),
      ...(productMatches === null ? {} : { productMatches }),
    };

    let reply: string;
    let productReplyBase: string | null = null;

    if (directoryIntent && orderedDirectory !== null) {
      reply = renderDirectoryReply({
        locale: input.locale,
        evidence: orderedDirectory,
        productQuery: directoryProductQuery,
      });
    } else if (intent.product && !hasProfile && productMatches !== null) {
      productReplyBase = renderProductReply({
        locale: input.locale,
        evidence: productMatches,
        productQuery: intent.productSearchQuery,
        hoursByBusinessId,
      });
      reply = productReplyBase;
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

      reply = stripModelBusinessCards(reply);

      if (reply.trim().length === 0) {
        return {
          reply: SUPPORT_FALLBACKS.validation[input.locale],
          fallback: true,
          links: [],
          persist: false,
        };
      }

      let validation = validateSupportAnswer(reply, { evidence, plans });

      if (
        !validation.valid &&
        validation.violations.every((violation) => violation.startsWith("time:"))
      ) {
        const repaired = stripInvalidTimes(reply, validation.violations);

        if (repaired.length > 0) {
          reply = repaired;
          validation = validateSupportAnswer(reply, { evidence, plans });
        }
      }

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

    if (hasProfile && profile !== null) {
      const profileEntry = profile.entries[0];
      const profileCard = this.profileCard(profile, input.locale);

      if (
        profileEntry !== undefined &&
        profileCard.length > 0 &&
        !hasBusinessCard(reply, profileEntry.businessName)
      ) {
        reply = `${reply}\n\n${profileCard}`;
      }
    }

    const productNameByBusiness = new Map<string, string>();

    if (intent.productSearchQuery !== null) {
      for (const product of productResults ?? []) {
        if (!productNameByBusiness.has(product.businessId)) {
          productNameByBusiness.set(product.businessId, product.productName);
        }
      }
    }

    const highlightedProductQuery =
      hasProfile && profile !== null
        ? productQuery(withoutBusinessName(retrievalText, profile.entries[0]?.businessName))
        : intent.productSearchQuery;

    const productFilter =
      highlightedProductQuery !== null &&
      (highlightedProductQuery.terms.length > 0 || highlightedProductQuery.categories.length > 0)
        ? {
            query: highlightedProductQuery,
            businessIds: new Set((productResults ?? []).map((product) => product.businessId)),
          }
        : null;

    let highlightedMatches = plannedMatches;

    if (hasProfile && highlightedProductQuery !== null) {
      const productText = productQueryText(highlightedProductQuery);

      if (productText.length > 0) {
        const productHighlightedMatches = await this.withAccountPlans(
          await this.matches(productText, mediaEnabled),
        );
        const byMediaId = new Map(plannedMatches.map((match) => [match.mediaId, match] as const));

        for (const match of productHighlightedMatches) {
          if (!byMediaId.has(match.mediaId)) {
            byMediaId.set(match.mediaId, match);
          }
        }

        highlightedMatches = [...byMediaId.values()];
      }
    }

    const highlighted = await this.highlighted(highlightedMatches, evidence, reply, productFilter);

    const descriptions = await this.highlightedDescriptions(highlighted, input.locale);

    const featuredLabel = input.locale === "es" ? "Destacado" : "Featured";

    const block =
      productReplyBase === null
        ? this.highlightedBlock(
            highlighted,
            input.locale,
            productFilter === null ? undefined : productNameByBusiness,
            descriptions,
          )
        : "";

    const profileLinks =
      evidence.businessProfiles === undefined
        ? []
        : buildBusinessProfileLinks(evidence.businessProfiles, productReplyBase ?? reply);

    const citationReply = productReplyBase ?? reply;

    const productLinks =
      evidence.productMatches === undefined
        ? []
        : buildProductBusinessLinks(evidence.productMatches);

    const links = buildSupportLinks({
      cited: citedEntries(evidence, citationReply),
      directory:
        evidence.directory === undefined
          ? []
          : citedDirectoryEntries(evidence.directory, citationReply),
      profileLinks,
      productLinks,
      highlighted: highlighted.entries,
    });

    await this.recordMetrics(evidence, highlighted);

    const finalReply =
      productReplyBase !== null && productMatches !== null
        ? renderProductReply({
            locale: input.locale,
            evidence: productMatches,
            productQuery: intent.productSearchQuery,
            hoursByBusinessId,
            featuredLines: highlighted.entries.map((entry) =>
              this.highlightedEntryLine(
                entry,
                input.locale,
                featuredLabel,
                productFilter === null ? undefined : productNameByBusiness,
                descriptions.get(entry.businessId),
              ),
            ),
          })
        : `${reply}${block}`;

    return { reply: formatSupportReply(finalReply), fallback: false, links };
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

  private async withProductPlans(products: readonly VisibleProduct[]): Promise<VisibleProduct[]> {
    const resolved = new Map<string, PlanId>();
    const planned: VisibleProduct[] = [];

    for (const product of products) {
      let planId = product.planId;

      if (planId === undefined && this.deps.plan !== undefined) {
        planId = resolved.get(product.accountId);

        if (planId === undefined) {
          try {
            planId = await this.deps.plan.resolve(product.accountId);
          } catch (error) {
            this.report("support-answer: product plan resolution failed", error);
            planId = "community";
          }

          resolved.set(product.accountId, planId);
        }
      }

      planned.push(planId === undefined ? product : { ...product, planId });
    }

    const priority = (product: VisibleProduct): number =>
      product.planId === undefined ? 0 : planPriority(product.planId);

    return planned.sort((left, right) => priority(right) - priority(left));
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
    const categories = new Set([
      ...evidence.entries.map((entry) => entry.businessCategory),
      ...(evidence.businessProfiles?.entries ?? []).map((entry) => entry.businessCategory),
      ...(evidence.productMatches?.entries ?? []).map((entry) => entry.businessCategory),
    ]);
    const citedBusinessIds = new Set([
      ...evidence.entries
        .filter((entry) => reply.includes(entry.businessName))
        .map((entry) => entry.businessId),
      ...(evidence.directory?.entries ?? [])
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

  private async highlightedDescriptions(
    evidence: SupportEvidencePack,
    locale: SupportLocale,
  ): Promise<ReadonlyMap<string, string>> {
    if (evidence.entries.length === 0 || this.deps.describeHighlighted === undefined) {
      return new Map();
    }

    const prompt = buildHighlightedDescriptionPrompt(evidence.entries, locale);

    try {
      const result = await this.deps.describeHighlighted.answer({
        system: prompt.system,
        user: prompt.user,
      });

      return parseHighlightedDescriptions(result.text, evidence.entries);
    } catch (error) {
      this.report("support-answer: highlighted description failed", error);

      return new Map();
    }
  }

  private highlightedBlock(
    evidence: SupportEvidencePack,
    locale: SupportLocale,
    productNames?: ReadonlyMap<string, string>,
    descriptions?: ReadonlyMap<string, string>,
  ): string {
    if (evidence.entries.length === 0) {
      return "";
    }

    const title = locale === "es" ? "Otras opciones destacadas" : "Other highlighted options";
    const label = locale === "es" ? "Destacado" : "Featured";
    const lines = evidence.entries.map((entry) =>
      this.highlightedEntryLine(
        entry,
        locale,
        label,
        productNames,
        descriptions?.get(entry.businessId),
      ),
    );

    return `\n\n${title}:\n${lines.join("\n")}`;
  }

  private highlightedEntryLine(
    entry: SupportEvidenceEntry,
    locale: SupportLocale,
    label: string,
    productNames?: ReadonlyMap<string, string>,
    description?: string,
  ): string {
    const summary =
      description ??
      productNames?.get(entry.businessId) ??
      entry.productName ??
      entry.workTitle ??
      entry.ocrText ??
      entry.caption;

    if (summary === null) {
      return `★ ${[entry.businessName, label].map((part) => part.replace(/\|/gu, "·")).join(" | ")}`;
    }

    const clean = summary.replace(/\s+/g, " ").trim().slice(0, BLOCK_SUMMARY_LIMIT);
    const parts = [entry.businessName, clean, ...businessLocationDetails(entry, locale), label].map(
      (part) => part.replace(/\|/gu, "·"),
    );

    return `★ ${parts.join(" | ")}`;
  }

  private profileCard(evidence: SupportBusinessProfileEvidence, locale: SupportLocale): string {
    const entry = evidence.entries[0];

    if (entry === undefined) {
      return "";
    }

    const details = businessDetails(entry, locale, "listing");

    return `‣ ${[entry.businessName, ...details]
      .map((part) => part.replace(/\|/gu, "·"))
      .join(" | ")}`;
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
