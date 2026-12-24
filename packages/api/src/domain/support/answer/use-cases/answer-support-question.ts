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
import { PRODUCT_CATALOG_PRICE_SEARCH_LIMIT } from "@aqui-suena/api/domain/support/answer/product-catalog";
import {
  resolveSupportIntent,
  type SupportIntent,
  type SupportIntentCapabilities,
} from "@aqui-suena/api/domain/support/answer/resolve-support-intent";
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
  isSupportCategoryGuideQuestion,
  SUPPORT_CATEGORY_GUIDE_OFFERING_LIMIT,
  supportCategoryGuideReply,
} from "@aqui-suena/api/domain/support/answer/support-category-guide";
import {
  foldForMatch,
  normalizeSupportText,
} from "@aqui-suena/api/domain/support/answer/support-chat-text";
import {
  directoryClarificationFollowUpQuery,
  isDirectoryClarificationMessage,
} from "@aqui-suena/api/domain/support/answer/support-directory-clarification-follow-up";
import {
  resolveSupportDirectoryClassification,
  type SupportDirectoryClassification,
} from "@aqui-suena/api/domain/support/answer/support-directory-classification";
import {
  DEFAULT_SUPPORT_TIME_ZONE,
  isDiningQuestion,
  requestedDirectoryDay,
} from "@aqui-suena/api/domain/support/answer/support-directory-intent";
import {
  noBusinessesAfterTimeReply,
  noOpenProductReply,
  noProductReply,
  renderDirectoryReply,
  type SupportProductOffer,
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
import type {
  SupportBusinessLinkTarget,
  SupportBusinessLinkTargetSource,
} from "@aqui-suena/api/domain/support/answer/support-link-targets";
import type { SupportLink } from "@aqui-suena/api/domain/support/answer/support-links";
import {
  buildBusinessProfileLinks,
  buildProductBusinessLinks,
  buildSupportLinks,
  citedDirectoryEntries,
  citedEntries,
} from "@aqui-suena/api/domain/support/answer/support-links";
import type { SupportLocale } from "@aqui-suena/api/domain/support/answer/support-locale";
import {
  extractSupportLocation,
  matchesSupportLocation,
} from "@aqui-suena/api/domain/support/answer/support-location";
import { isPlanCatalogQuestion } from "@aqui-suena/api/domain/support/answer/support-plan-catalog-intent";
import {
  DEFAULT_PRODUCT_CATEGORY_GROUPS,
  type SupportProductCategoryGroup,
  type SupportProductCategoryGroupSource,
} from "@aqui-suena/api/domain/support/answer/support-product-category-groups";
import { productQuery } from "@aqui-suena/api/domain/support/answer/support-product-query";
import { matchesProductQuery } from "@aqui-suena/api/domain/support/answer/support-product-query-matching";
import type { ProductQuery } from "@aqui-suena/api/domain/support/answer/support-product-query-model";
import { renderProductReply } from "@aqui-suena/api/domain/support/answer/support-product-reply";
import { buildSupportPrompt } from "@aqui-suena/api/domain/support/answer/support-prompt";
import {
  buildSupportQueryRewritePrompt,
  parseSupportQueryRewrite,
  type SupportQueryRewrite,
} from "@aqui-suena/api/domain/support/answer/support-query-rewrite";
import {
  isExplicitAppNameQuestion,
  sanitizeSupportReply,
} from "@aqui-suena/api/domain/support/answer/support-reply";
import { formatSupportReply } from "@aqui-suena/api/domain/support/answer/support-reply-format";
import {
  buildSupportSuggestions,
  type SupportSuggestion,
  type SupportSuggestionCandidate,
} from "@aqui-suena/api/domain/support/answer/support-suggestions";
import type {
  SupportVocabulary,
  SupportVocabularySource,
} from "@aqui-suena/api/domain/support/answer/support-typo-tolerance";
import {
  correctTermWithVocabulary,
  isKnownVocabularyTerm,
} from "@aqui-suena/api/domain/support/answer/support-typo-tolerance";
import type { BuildBusinessProfileEvidence } from "@aqui-suena/api/domain/support/answer/use-cases/build-business-profile-evidence";
import type { BuildDirectoryEvidence } from "@aqui-suena/api/domain/support/answer/use-cases/build-directory-evidence";
import { buildProductMatchEvidence } from "@aqui-suena/api/domain/support/answer/use-cases/build-product-match-evidence";
import type { BuildSupportEvidence } from "@aqui-suena/api/domain/support/answer/use-cases/build-support-evidence";
import { AiBudgetExceededError } from "@aqui-suena/api/domain/support/budget/ai-budget";
import type {
  SupportCatalogEntryKind,
  SupportCatalogRetrievalMatch,
  SupportCatalogRetriever,
} from "@aqui-suena/api/domain/support/catalog/support-catalog";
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
  readonly suggestions?: readonly SupportSuggestion[];
  /** False for blocked, off-topic and failed turns; conversation storage skips them. */
  readonly persist?: boolean;
};

export type AnswerSupportQuestionDeps = {
  readonly plans: PlanCatalogRetriever;
  readonly media?: Pick<MediaInsightRetriever, "retrieve">;
  readonly evidence?: Pick<BuildSupportEvidence, "build">;
  readonly directory?: Pick<BuildDirectoryEvidence, "build">;
  readonly profile?: Pick<BuildBusinessProfileEvidence, "build">;
  readonly productCatalog?: Pick<ProductCatalogSearch, "searchVisible"> &
    Partial<Pick<ProductCatalogSearch, "listVisibleByIds" | "listVisibleCategoryOfferings">>;
  readonly linkTargets?: Pick<SupportBusinessLinkTargetSource, "load">;
  readonly productGroups?: Pick<SupportProductCategoryGroupSource, "load">;
  readonly catalog?: Pick<SupportCatalogRetriever, "retrieve">;
  readonly answer?: SupportAnswerModel;
  readonly describeHighlighted?: SupportAnswerModel;
  readonly rewriteQuery?: SupportAnswerModel;
  readonly productVocabulary?: Pick<SupportVocabularySource, "load">;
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

type TypoRewriteOutcome = {
  readonly intent: SupportIntent;
  readonly profile: SupportBusinessProfileEvidence | null;
  readonly products: VisibleProduct[] | null;
  readonly text: string;
};

function productQueryFromHint(
  hint: SupportQueryRewrite,
  hintedIntent: SupportIntent,
  groups: readonly SupportProductCategoryGroup[],
): ProductQuery | null {
  if (hint.productTerms.length > 0) {
    const query = productQuery(hint.correctedQuery, groups, {
      allowedTerms: hint.productTerms,
    });

    if (query.terms.length > 0 || query.categories.length > 0) {
      return query;
    }
  }

  return hintedIntent.productSearchQuery;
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

function cheapestProductOffers(
  products: readonly VisibleProduct[],
): Map<string, SupportProductOffer> {
  const offers = new Map<string, SupportProductOffer>();

  for (const product of products) {
    const current = offers.get(product.businessId);

    if (current === undefined || product.productPrice < current.price) {
      offers.set(product.businessId, {
        name: product.productName,
        price: product.productPrice,
      });
    }
  }

  return offers;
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
    const normalizedPreviousUserMessage =
      previousUserMessage === undefined ? undefined : normalizeSupportText(previousUserMessage);

    const lastAssistantMessage = this.lastAssistantMessage(input.history);

    const clarificationFollowUp =
      lastAssistantMessage !== undefined && isDirectoryClarificationMessage(lastAssistantMessage)
        ? directoryClarificationFollowUpQuery(normalizedMessage, normalizedPreviousUserMessage)
        : null;

    const retrievalText =
      clarificationFollowUp ?? contextualQuery(normalizedMessage, normalizedPreviousUserMessage);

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

    const location = extractSupportLocation(retrievalText);
    const baseIntentText = location === null ? retrievalText : location.remainingText;

    const capabilities: SupportIntentCapabilities = {
      profile: this.deps.profile !== undefined,
      directory: this.deps.directory !== undefined,
    };

    const classificationResolution = capabilities.directory
      ? resolveSupportDirectoryClassification(baseIntentText)
      : null;

    const intentText =
      classificationResolution?.classification !== null && classificationResolution !== null
        ? classificationResolution.correctedText
        : baseIntentText;

    const mediaEnabled = await this.mediaEnabled();

    const productGroups = await this.loadProductGroups();

    const intent = resolveSupportIntent(intentText, capabilities, productGroups);
    const deliveryClarificationFollowUp =
      clarificationFollowUp !== null && intent.directoryDelivery;

    if (
      intent.wantsDirectory &&
      !intent.profile &&
      !deliveryClarificationFollowUp &&
      !intent.directoryClassificationUnresolved &&
      intent.directoryClassification === null &&
      intent.directoryProductQuery === null &&
      intent.productSearchQuery === null
    ) {
      return {
        reply: SUPPORT_FALLBACKS.directoryClarification[input.locale],
        fallback: false,
        links: [],
      };
    }

    const now = this.now();

    const plansPromise =
      intent.wantsDirectory && !intent.profile
        ? Promise.resolve<Plan[]>([])
        : this.plans(intentText);

    const [plans, matches, profile, productResults] = await Promise.all([
      plansPromise,
      this.matches(intentText, mediaEnabled),
      this.profileEvidence(intent.profile, intentText),
      this.productSearch(
        intent.directoryClassificationUnresolved ? null : intent.productSearchQuery,
        intent.cheapestProduct ? PRODUCT_CATALOG_PRICE_SEARCH_LIMIT : undefined,
      ),
    ]);

    const rewrite = await this.applyTypoRewrite({
      normalizedText: intentText,
      locale: input.locale,
      capabilities,
      productGroups,
      intent,
      profile,
      products: productResults,
      matches,
      now,
    });

    const activeIntent = rewrite.intent;
    const activeProfile = rewrite.profile;
    let activeProducts = rewrite.products;
    const pipelineText = rewrite.text;

    const hasProfile = activeProfile !== null && activeProfile.entries.length > 0;

    const directoryIntent = activeIntent.wantsDirectory && !hasProfile;

    const semantic = await this.resolveSemanticCatalog({
      text: pipelineText,
      intent: activeIntent,
      directoryIntent,
      products: activeProducts,
      hasProfile,
    });

    if ((activeProducts?.length ?? 0) === 0 && semantic.products.length > 0) {
      activeProducts = [...semantic.products];
    }

    if (location !== null && activeProducts !== null) {
      activeProducts = activeProducts.filter((product) =>
        matchesSupportLocation(product.businessAddress, location.location),
      );
    }

    const directoryProductQuery = activeIntent.directoryProductQuery;

    const directoryDay = directoryIntent
      ? requestedDirectoryDay(pipelineText, now, this.timeZone)
      : null;

    const directoryAfterMinute = directoryIntent ? activeIntent.directoryAfterMinute : null;

    const listing = directoryIntent && directoryDay === null && activeIntent.directoryListing;

    const directoryDelivery = directoryIntent && activeIntent.directoryDelivery;

    const directoryLocation = directoryIntent && location !== null ? location.location : undefined;

    const plannedMatches = await this.withAccountPlans(matches);

    const plannedProducts = await this.withProductPlans(activeProducts ?? []);

    const priceOrderedProducts = activeIntent.cheapestProduct
      ? [...plannedProducts].sort((left, right) => left.productPrice - right.productPrice)
      : plannedProducts;

    const productOffers = activeIntent.cheapestProduct
      ? cheapestProductOffers(activeProducts ?? [])
      : null;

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

    const builtMediaEvidence = await this.buildEvidence(plannedMatches, MAIN_EVIDENCE_LIMIT);

    const mediaEvidence =
      location === null
        ? builtMediaEvidence
        : {
            ...builtMediaEvidence,
            entries: builtMediaEvidence.entries.filter((entry) =>
              matchesSupportLocation(entry.businessAddress, location.location),
            ),
          };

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
                ].join("\n"),
                directoryProductQuery,
              ),
            )
            .map((entry) => entry.businessId);

    const unresolvedClassification =
      directoryIntent && activeIntent.directoryClassificationUnresolved;

    let directoryBusinessIds: Set<string> | undefined;

    if (directoryProductQuery !== null) {
      directoryBusinessIds = new Set([
        ...(activeProducts ?? []).map((product) => product.businessId),
        ...mediaProductBusinessIds,
      ]);
    } else if (semantic.directoryBusinessIds.length > 0) {
      directoryBusinessIds = new Set(semantic.directoryBusinessIds);
    }

    if (unresolvedClassification) {
      directoryBusinessIds = new Set();
    }

    const productFilterMiss =
      (directoryProductQuery !== null && (directoryBusinessIds?.size ?? 0) === 0) ||
      unresolvedClassification;

    let lowConfidence = directoryIntent && productFilterMiss;

    const priceOrderedBusinessIds =
      activeIntent.cheapestProduct &&
      directoryProductQuery !== null &&
      directoryBusinessIds !== undefined
        ? [...directoryBusinessIds].sort((left, right) => {
            const leftPriority = paidPriority.get(left) ?? 0;
            const rightPriority = paidPriority.get(right) ?? 0;
            const byGroup = (leftPriority > 0 ? 0 : 1) - (rightPriority > 0 ? 0 : 1);

            if (byGroup !== 0) {
              return byGroup;
            }

            const leftPrice = productOffers?.get(left)?.price ?? Number.POSITIVE_INFINITY;
            const rightPrice = productOffers?.get(right)?.price ?? Number.POSITIVE_INFINITY;

            if (leftPrice !== rightPrice) {
              return leftPrice - rightPrice;
            }

            return rightPriority - leftPriority;
          })
        : undefined;

    const directory = await this.directoryEvidence(
      directoryIntent,
      directoryDay,
      directoryBusinessIds,
      productFilterMiss,
      listing,
      priceOrderedBusinessIds,
      directoryDelivery,
      directoryLocation,
      activeIntent.directoryClassification,
      directoryAfterMinute,
    );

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
        const dayMissReply =
          directoryAfterMinute === null
            ? SUPPORT_FALLBACKS.noBusinessesOnDay[input.locale]
            : noBusinessesAfterTimeReply(input.locale, directoryDay, directoryAfterMinute);

        if (directoryProductQuery !== null) {
          const suggestionFields = await this.lowConfidenceSuggestionFields({
            text: pipelineText,
            locale: input.locale,
            productGroups,
          });

          return {
            reply: noProductReply(
              input.locale,
              directoryProductQuery,
              directoryDay,
              directoryAfterMinute ?? undefined,
            ),
            fallback: true,
            links: [],
            ...suggestionFields,
          };
        }

        if (activeIntent.directoryClassificationUnresolved) {
          const suggestionFields = await this.lowConfidenceSuggestionFields({
            text: pipelineText,
            locale: input.locale,
            productGroups,
          });

          return {
            reply: dayMissReply,
            fallback: true,
            links: [],
            ...suggestionFields,
          };
        }

        return {
          reply: dayMissReply,
          fallback: true,
          links: [],
        };
      }

      if (directoryDay === null && orderedDirectory.totalOpen === 0) {
        if (directoryProductQuery !== null) {
          const suggestionFields = await this.lowConfidenceSuggestionFields({
            text: pipelineText,
            locale: input.locale,
            productGroups,
          });

          return {
            reply: listing
              ? noProductReply(
                  input.locale,
                  directoryProductQuery,
                  undefined,
                  directoryAfterMinute ?? undefined,
                )
              : noOpenProductReply(
                  input.locale,
                  directoryProductQuery,
                  directoryAfterMinute ?? undefined,
                ),
            fallback: true,
            links: [],
            ...suggestionFields,
          };
        }

        if (activeIntent.directoryClassificationUnresolved) {
          const suggestionFields = await this.lowConfidenceSuggestionFields({
            text: pipelineText,
            locale: input.locale,
            productGroups,
          });

          return {
            reply: listing
              ? SUPPORT_FALLBACKS.noBusinesses[input.locale]
              : SUPPORT_FALLBACKS.noOpenBusinesses[input.locale],
            fallback: true,
            links: [],
            ...suggestionFields,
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
      activeIntent.product && !hasProfile ? buildProductMatchEvidence(priceOrderedProducts) : null;

    if (productMatches !== null && productMatches.entries.length === 0) {
      lowConfidence = true;
    }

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
      ...(activeProfile === null ? {} : { businessProfiles: activeProfile }),
      ...(productMatches === null ? {} : { productMatches }),
    };

    let reply: string;
    let productReplyBase: string | null = null;

    if (directoryIntent && orderedDirectory !== null) {
      const categoryGuide =
        listing &&
        activeIntent.directoryClassification !== null &&
        isSupportCategoryGuideQuestion(pipelineText);

      const categoryOfferings =
        categoryGuide && activeIntent.directoryClassification !== null
          ? await this.categoryOfferings(activeIntent.directoryClassification.category)
          : [];

      reply =
        categoryGuide && activeIntent.directoryClassification !== null
          ? supportCategoryGuideReply({
              classification: activeIntent.directoryClassification,
              locale: input.locale,
              offerings: categoryOfferings,
            })
          : renderDirectoryReply({
              locale: input.locale,
              evidence: orderedDirectory,
              productQuery: directoryProductQuery,
              ...(productOffers === null ? {} : { productOffers }),
              businessPriority: paidPriority,
              pricePreference: activeIntent.cheapestProduct && directoryProductQuery !== null,
            });
    } else if (activeIntent.product && !hasProfile && productMatches !== null) {
      productReplyBase = renderProductReply({
        locale: input.locale,
        evidence: productMatches,
        productQuery: activeIntent.productSearchQuery,
        hoursByBusinessId,
        pricePreference: activeIntent.cheapestProduct,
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
        return this.validationFallback({
          locale: input.locale,
          text: pipelineText,
          productGroups,
          profile: activeProfile,
        });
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

        return this.validationFallback({
          locale: input.locale,
          text: pipelineText,
          productGroups,
          profile: activeProfile,
        });
      }

      reply = sanitizeSupportReply(reply, {
        allowAppName: isExplicitAppNameQuestion(input.message),
        locale: input.locale,
      });
    }

    if (hasProfile && activeProfile !== null) {
      const profileEntry = activeProfile.entries[0];
      const profileCard = this.profileCard(activeProfile, input.locale);

      if (
        profileEntry !== undefined &&
        profileCard.length > 0 &&
        !hasBusinessCard(reply, profileEntry.businessName)
      ) {
        reply = `${reply}\n\n${profileCard}`;
      }
    }

    const productNameByBusiness = new Map<string, string>();

    if (activeIntent.productSearchQuery !== null) {
      for (const product of priceOrderedProducts) {
        if (!productNameByBusiness.has(product.businessId)) {
          productNameByBusiness.set(product.businessId, product.productName);
        }
      }
    }

    const highlightedProductQuery =
      hasProfile && activeProfile !== null
        ? productQuery(
            withoutBusinessName(pipelineText, activeProfile.entries[0]?.businessName),
            productGroups,
          )
        : activeIntent.productSearchQuery;

    const productFilter =
      highlightedProductQuery !== null &&
      (highlightedProductQuery.terms.length > 0 || highlightedProductQuery.categories.length > 0)
        ? {
            query: highlightedProductQuery,
            businessIds: new Set((activeProducts ?? []).map((product) => product.businessId)),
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

    const linkBusinessIds = new Set<string>([
      ...evidence.entries.map((entry) => entry.businessId),
      ...(evidence.directory?.entries ?? []).map((entry) => entry.businessId),
      ...(evidence.businessProfiles?.entries ?? []).map((entry) => entry.businessId),
      ...(evidence.productMatches?.entries ?? []).map((entry) => entry.businessId),
      ...highlighted.entries.map((entry) => entry.businessId),
    ]);

    const businessTargets = await this.businessLinkTargets([...linkBusinessIds]);

    const links = buildSupportLinks({
      cited: citedEntries(evidence, citationReply),
      directory:
        evidence.directory === undefined
          ? []
          : citedDirectoryEntries(evidence.directory, citationReply),
      profileLinks,
      productLinks,
      highlighted: highlighted.entries,
      ...(businessTargets === undefined ? {} : { businessTargets }),
    });

    await this.recordMetrics(evidence, highlighted);

    const finalReply =
      productReplyBase !== null && productMatches !== null
        ? renderProductReply({
            locale: input.locale,
            evidence: productMatches,
            productQuery: activeIntent.productSearchQuery,
            hoursByBusinessId,
            pricePreference: activeIntent.cheapestProduct,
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

    const suggestionFields = lowConfidence
      ? await this.lowConfidenceSuggestionFields({
          text: pipelineText,
          locale: input.locale,
          productGroups,
        })
      : {};

    return { reply: formatSupportReply(finalReply), fallback: false, links, ...suggestionFields };
  }

  private async validationFallback(input: {
    readonly locale: SupportLocale;
    readonly text: string;
    readonly productGroups: readonly SupportProductCategoryGroup[];
    readonly profile: SupportBusinessProfileEvidence | null;
  }): Promise<SupportAnswer> {
    const candidates: SupportSuggestionCandidate[] = [];

    for (const entry of input.profile?.entries ?? []) {
      for (const product of entry.products) {
        candidates.push({ kind: "product", label: product.name });
      }
    }

    const suggestionFields = await this.lowConfidenceSuggestionFields({
      text: input.text,
      locale: input.locale,
      productGroups: input.productGroups,
      candidates,
    });

    return {
      reply: SUPPORT_FALLBACKS.validation[input.locale],
      fallback: true,
      links: [],
      persist: false,
      ...suggestionFields,
    };
  }

  private async lowConfidenceSuggestionFields(input: {
    readonly text: string;
    readonly locale: SupportLocale;
    readonly productGroups: readonly SupportProductCategoryGroup[];
    readonly candidates?: readonly SupportSuggestionCandidate[];
  }): Promise<{ readonly suggestions?: readonly SupportSuggestion[] }> {
    const vocabulary = await this.loadProductVocabulary();

    if (vocabulary === null) {
      return {};
    }

    const suggestions = buildSupportSuggestions({
      message: input.text,
      locale: input.locale,
      vocabulary,
      groups: input.productGroups,
      ...(input.candidates === undefined || input.candidates.length === 0
        ? {}
        : { candidates: input.candidates }),
    });

    return suggestions.length === 0 ? {} : { suggestions };
  }

  private async applyTypoRewrite(input: {
    readonly normalizedText: string;
    readonly locale: SupportLocale;
    readonly capabilities: SupportIntentCapabilities;
    readonly productGroups: readonly SupportProductCategoryGroup[];
    readonly intent: SupportIntent;
    readonly profile: SupportBusinessProfileEvidence | null;
    readonly products: VisibleProduct[] | null;
    readonly matches: readonly MediaInsightRetrievalMatch[];
    readonly now: Date;
  }): Promise<TypoRewriteOutcome> {
    const fallback: TypoRewriteOutcome = {
      intent: input.intent,
      profile: input.profile,
      products: input.products,
      text: input.normalizedText,
    };

    if (this.deps.rewriteQuery === undefined || this.deps.productVocabulary === undefined) {
      return fallback;
    }

    if (input.intent.directoryClassificationUnresolved) {
      return fallback;
    }

    if ((input.profile?.entries.length ?? 0) > 0) {
      return fallback;
    }

    const rawQuery = productQuery(input.normalizedText, input.productGroups);

    const hasProductTerms = rawQuery.terms.length > 0 || rawQuery.categories.length > 0;

    const productMiss =
      input.intent.productSearchQuery !== null && (input.products?.length ?? 0) === 0;

    const noIntent =
      !input.intent.product &&
      !input.intent.wantsDirectory &&
      input.matches.length === 0 &&
      hasProductTerms;

    if (!productMiss && !noIntent) {
      return fallback;
    }

    const vocabulary = await this.loadProductVocabulary();

    if (vocabulary === null) {
      return fallback;
    }

    const hasKnownTerm = rawQuery.terms.some(
      (term) =>
        isKnownVocabularyTerm(term, vocabulary) ||
        correctTermWithVocabulary(term, vocabulary) !== null,
    );

    if (!hasKnownTerm && rawQuery.categories.length === 0) {
      return fallback;
    }

    const hint = await this.rewriteSupportQuery(
      input.normalizedText,
      input.locale,
      vocabulary,
      input.now,
    );

    if (hint === null) {
      return fallback;
    }

    const originalDay = requestedDirectoryDay(input.normalizedText, input.now, this.timeZone);
    const hintedDay = requestedDirectoryDay(hint.correctedQuery, input.now, this.timeZone);

    if (hintedDay !== originalDay) {
      return fallback;
    }

    const hintedIntent = resolveSupportIntent(
      hint.correctedQuery,
      input.capabilities,
      input.productGroups,
    );

    const hintedQuery = productQueryFromHint(hint, hintedIntent, input.productGroups);

    if (
      hintedQuery === null &&
      hint.businessName === null &&
      !hintedIntent.wantsDirectory &&
      !hintedIntent.profile
    ) {
      return fallback;
    }

    let nextProfile = input.profile;

    if ((nextProfile?.entries.length ?? 0) === 0 && input.capabilities.profile) {
      if (hint.businessName !== null || hint.correctedQuery !== input.normalizedText) {
        nextProfile = await this.profileEvidence(true, hint.businessName ?? hint.correctedQuery);
      }
    }

    const profileFound = (nextProfile?.entries.length ?? 0) > 0;

    const nextProducts =
      hintedQuery === null
        ? input.products
        : await this.productSearch(
            hintedQuery,
            input.intent.cheapestProduct ? PRODUCT_CATALOG_PRICE_SEARCH_LIMIT : undefined,
          );

    let nextIntent = input.intent;

    if (hintedQuery !== null) {
      if (input.intent.product || input.intent.wantsDirectory) {
        nextIntent = {
          ...input.intent,
          productSearchQuery: hintedQuery,
          directoryProductQuery: input.intent.wantsDirectory ? hintedQuery : null,
          directoryDelivery: input.intent.directoryDelivery || hintedIntent.directoryDelivery,
        };
      } else if (hintedIntent.wantsDirectory || hintedIntent.product) {
        nextIntent = hintedIntent;
      } else if (!profileFound) {
        nextIntent = { ...input.intent, product: true, productSearchQuery: hintedQuery };
      }
    }

    if (profileFound) {
      nextIntent = { ...nextIntent, profile: true };
    }

    nextIntent = {
      ...nextIntent,
      cheapestProduct: input.intent.cheapestProduct || nextIntent.cheapestProduct,
    };

    return {
      intent: nextIntent,
      profile: nextProfile,
      products: nextProducts,
      text: hint.correctedQuery,
    };
  }

  private async resolveSemanticCatalog(input: {
    readonly text: string;
    readonly intent: SupportIntent;
    readonly directoryIntent: boolean;
    readonly products: readonly VisibleProduct[] | null;
    readonly hasProfile: boolean;
  }): Promise<{
    readonly products: readonly VisibleProduct[];
    readonly directoryBusinessIds: readonly string[];
  }> {
    const empty = { products: [], directoryBusinessIds: [] };

    if (this.deps.catalog === undefined || this.deps.productCatalog === undefined) {
      return empty;
    }

    if (input.hasProfile || isPlanCatalogQuestion(input.text)) {
      return empty;
    }

    if ((input.products?.length ?? 0) > 0) {
      return empty;
    }

    const productMiss =
      (input.intent.product ||
        (input.intent.wantsDirectory && input.intent.directoryProductQuery !== null)) &&
      (input.products?.length ?? 0) === 0;

    const dining =
      input.directoryIntent &&
      input.intent.directoryProductQuery === null &&
      isDiningQuestion(input.text);

    if (!productMiss && !dining) {
      return empty;
    }

    if (
      productMiss &&
      input.intent.wantsDirectory &&
      (input.intent.directoryClassificationUnresolved ||
        !(await this.directoryProductQueryAllowed(input.intent.directoryProductQuery, input.text)))
    ) {
      return empty;
    }

    const matches = await this.semanticCatalogMatches(
      input.text,
      productMiss ? "product" : undefined,
    );

    if (matches.length === 0) {
      return empty;
    }

    if (productMiss) {
      return {
        products: await this.semanticProducts(matches),
        directoryBusinessIds: [],
      };
    }

    const products = await this.semanticProducts(
      matches.filter((match) => match.kind === "product"),
    );

    const byId = new Map(products.map((product) => [product.productId, product] as const));
    const businessIds: string[] = [];
    const seen = new Set<string>();

    for (const match of matches) {
      const businessId =
        match.kind === "business" ? match.businessId : byId.get(match.targetId)?.businessId;

      if (businessId !== undefined && businessId.length > 0 && !seen.has(businessId)) {
        seen.add(businessId);
        businessIds.push(businessId);
      }
    }

    return { products: [], directoryBusinessIds: businessIds };
  }

  private async directoryProductQueryAllowed(
    query: ProductQuery | null,
    text: string,
  ): Promise<boolean> {
    if (query === null) {
      return false;
    }

    if (query.categories.length > 0) {
      return true;
    }

    if (query.terms.length === 0) {
      return false;
    }

    const vocabulary = await this.loadProductVocabulary();

    if (vocabulary === null) {
      return isDiningQuestion(text);
    }

    return query.terms.every(
      (term) =>
        isKnownVocabularyTerm(term, vocabulary) ||
        correctTermWithVocabulary(term, vocabulary) !== null,
    );
  }

  private async semanticCatalogMatches(
    text: string,
    kind: SupportCatalogEntryKind | undefined,
  ): Promise<SupportCatalogRetrievalMatch[]> {
    if (this.deps.catalog === undefined) {
      return [];
    }

    try {
      return await this.deps.catalog.retrieve({
        text,
        ...(kind === undefined ? {} : { kind }),
      });
    } catch (error) {
      this.report("support-answer: semantic catalog retrieval failed", error);

      return [];
    }
  }

  private async semanticProducts(
    matches: readonly SupportCatalogRetrievalMatch[],
  ): Promise<VisibleProduct[]> {
    const productCatalog = this.deps.productCatalog;
    const listVisibleByIds = productCatalog?.listVisibleByIds;

    if (productCatalog === undefined || listVisibleByIds === undefined || matches.length === 0) {
      return [];
    }

    const ids = [...new Set(matches.map((match) => match.targetId))];

    try {
      const products = await listVisibleByIds.call(productCatalog, ids);
      const byId = new Map(products.map((product) => [product.productId, product] as const));
      const ordered: VisibleProduct[] = [];
      const seen = new Set<string>();

      for (const match of matches) {
        if (seen.has(match.targetId)) {
          continue;
        }

        seen.add(match.targetId);

        const product = byId.get(match.targetId);

        if (product !== undefined) {
          ordered.push(product);
        }
      }

      return ordered;
    } catch (error) {
      this.report("support-answer: semantic product lookup failed", error);

      return [];
    }
  }

  private async loadProductGroups(): Promise<readonly SupportProductCategoryGroup[]> {
    if (this.deps.productGroups === undefined) {
      return DEFAULT_PRODUCT_CATEGORY_GROUPS;
    }

    try {
      const groups = await this.deps.productGroups.load();

      return groups.length > 0 ? groups : DEFAULT_PRODUCT_CATEGORY_GROUPS;
    } catch (error) {
      this.report("support-answer: product groups failed", error);

      return DEFAULT_PRODUCT_CATEGORY_GROUPS;
    }
  }

  private async loadProductVocabulary(): Promise<SupportVocabulary | null> {
    if (this.deps.productVocabulary === undefined) {
      return null;
    }

    try {
      const vocabulary = await this.deps.productVocabulary.load();

      return vocabulary.terms.size === 0 ? null : vocabulary;
    } catch (error) {
      this.report("support-answer: product vocabulary failed", error);

      return null;
    }
  }

  private async rewriteSupportQuery(
    message: string,
    locale: SupportLocale,
    vocabulary: SupportVocabulary,
    now: Date,
  ): Promise<SupportQueryRewrite | null> {
    if (this.deps.rewriteQuery === undefined) {
      return null;
    }

    const prompt = buildSupportQueryRewritePrompt(message, locale, vocabulary);

    try {
      const result = await this.deps.rewriteQuery.answer({
        system: prompt.system,
        user: prompt.user,
      });

      return parseSupportQueryRewrite(result.text, {
        vocabulary,
        originalMessage: message,
        originalDay: requestedDirectoryDay(message, now, this.timeZone),
      });
    } catch (error) {
      this.report("support-answer: query rewrite failed", error);

      return null;
    }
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

  private lastAssistantMessage(history: AnswerSupportQuestionInput["history"]): string | undefined {
    if (history === undefined) {
      return undefined;
    }

    for (let index = history.length - 1; index >= 0; index -= 1) {
      const message = history[index];

      if (
        message !== undefined &&
        message.role === "assistant" &&
        message.content.trim().length > 0
      ) {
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

  private async categoryOfferings(
    category: SupportDirectoryClassification["category"],
  ): Promise<readonly string[]> {
    const search = this.deps.productCatalog?.listVisibleCategoryOfferings;

    if (search === undefined) {
      return [];
    }

    try {
      return await search.call(
        this.deps.productCatalog,
        category,
        SUPPORT_CATEGORY_GUIDE_OFFERING_LIMIT,
      );
    } catch (error) {
      this.report("support-answer: category offerings failed", error);

      return [];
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

  private async businessLinkTargets(
    businessIds: readonly string[],
  ): Promise<ReadonlyMap<string, SupportBusinessLinkTarget> | undefined> {
    if (this.deps.linkTargets === undefined || businessIds.length === 0) {
      return undefined;
    }

    try {
      return await this.deps.linkTargets.load(businessIds);
    } catch (error) {
      this.report("support-answer: business link targets failed", error);

      return undefined;
    }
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

  private async productSearch(
    query: ProductQuery | null,
    limit?: number,
  ): Promise<VisibleProduct[] | null> {
    if (
      query === null ||
      (query.terms.length === 0 && query.categories.length === 0) ||
      this.deps.productCatalog === undefined
    ) {
      return null;
    }

    try {
      return await this.deps.productCatalog.searchVisible(query, limit);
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
    businessOrder?: readonly string[],
    delivery = false,
    location?: string,
    classification: SupportDirectoryClassification | null = null,
    afterMinute: number | null = null,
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
        ...(delivery ? { delivery: true } : {}),
        ...(location === undefined ? {} : { location }),
        ...(classification === null ? {} : { classification }),
        ...(afterMinute === null ? {} : { afterMinute }),
        ...(businessOrder === undefined ? {} : { businessOrder }),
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

    if (productFilter === null) {
      const categories = new Set([
        ...evidence.entries.map((entry) => entry.businessCategory),
        ...(evidence.businessProfiles?.entries ?? []).map((entry) => entry.businessCategory),
        ...(evidence.productMatches?.entries ?? []).map((entry) => entry.businessCategory),
      ]);

      const selected = selectHighlightedMatches(matches, { categories, citedBusinessIds });

      return this.buildEvidence(selected, HIGHLIGHTED_EVIDENCE_LIMIT);
    }

    const candidateEvidence = await this.buildEvidence(matches, matches.length);

    const entryByMediaId = new Map(
      candidateEvidence.entries.map((entry) => [entry.mediaId, entry] as const),
    );

    const eligibleBusinessIds = new Set(productFilter.businessIds);

    for (const match of matches) {
      if (eligibleBusinessIds.has(match.businessId)) {
        continue;
      }

      const entry = entryByMediaId.get(match.mediaId);
      const structuredLabel = entry?.productName ?? entry?.workTitle ?? null;

      if (structuredLabel !== null && matchesProductQuery(structuredLabel, productFilter.query)) {
        eligibleBusinessIds.add(match.businessId);
      }
    }

    const categories = new Set([
      ...(evidence.productMatches?.entries ?? []).map((entry) => entry.businessCategory),
      ...matches
        .filter((match) => eligibleBusinessIds.has(match.businessId))
        .map((match) => entryByMediaId.get(match.mediaId)?.businessCategory ?? match.category),
    ]);
    const selected = selectHighlightedMatches(matches, {
      categories,
      citedBusinessIds,
      eligibleBusinessIds,
    });

    return {
      entries: selected
        .map((match) => entryByMediaId.get(match.mediaId))
        .filter((entry): entry is SupportEvidenceEntry => entry !== undefined)
        .slice(0, HIGHLIGHTED_EVIDENCE_LIMIT),
    };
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
