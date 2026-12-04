import type { SupportEvidenceEntry } from "@aqui-suena/api/domain/support/answer/support-evidence";
import type { SupportLocale } from "@aqui-suena/api/domain/support/answer/support-locale";
import type { BuildSupportEvidence } from "@aqui-suena/api/domain/support/answer/use-cases/build-support-evidence";
import { AiBudgetExceededError } from "@aqui-suena/api/domain/support/budget/ai-budget";
import type { ListenerImageQuota } from "@aqui-suena/api/domain/support/budget/listener-image-quota";
import { cosineSimilarity } from "@aqui-suena/api/domain/support/media/cosine-similarity";
import {
  IMAGE_QUERY_REPLIES,
  imageCandidatesReply,
  imageMatchReply,
} from "@aqui-suena/api/domain/support/media/image-query-replies";
import type {
  MediaEmbeddingImage,
  MediaEmbeddingModel,
} from "@aqui-suena/api/domain/support/media/media-embedding";
import type {
  MediaInsightCandidate,
  MediaInsightCandidates,
} from "@aqui-suena/api/domain/support/media/media-insight-candidates";
import type {
  MediaInsightRetrievalMatch,
  MediaInsightRetriever,
} from "@aqui-suena/api/domain/support/media/media-insight-retriever";
import type { MediaVisionModel } from "@aqui-suena/api/domain/support/media/media-vision";
import type {
  ImageModeration,
  ModerationAbuseCounter,
} from "@aqui-suena/api/domain/support/moderation/support-moderation";

export const LISTENER_IMAGE_CANDIDATE_CAP = 200;
export const LISTENER_IMAGE_MATCH_THRESHOLD = 0.7;
export const LISTENER_IMAGE_TEXT_LIMIT = 3;

export type AnswerImageQueryInput = {
  readonly image: MediaEmbeddingImage;
  readonly locale: SupportLocale;
  readonly ipHash?: string;
};

export type AnswerImageQueryResult = {
  readonly reply: string;
  readonly fallback: boolean;
};

export type AnswerImageQueryDeps = {
  readonly quota: Pick<ListenerImageQuota, "reserve">;
  readonly candidates: Pick<MediaInsightCandidates, "list">;
  readonly embedding: Pick<MediaEmbeddingModel, "embedImage">;
  readonly vision: Pick<MediaVisionModel, "describe">;
  readonly retriever: Pick<MediaInsightRetriever, "retrieve">;
  readonly evidence: Pick<BuildSupportEvidence, "build">;
  readonly moderation?: Pick<ImageModeration, "check">;
  readonly moderationAbuse?: Pick<ModerationAbuseCounter, "isBlocked" | "record">;
  readonly onError?: (message: string, error: unknown) => void;
};

type VisualMatch = {
  readonly candidate: MediaInsightCandidate;
  readonly score: number;
};

function toRetrievalMatch({ candidate, score }: VisualMatch): MediaInsightRetrievalMatch {
  return {
    mediaId: candidate.mediaId,
    businessId: candidate.businessId,
    accountId: candidate.accountId,
    kind: candidate.kind,
    category: candidate.category,
    planId: candidate.planId,
    document: candidate.document,
    ocrText: candidate.ocrText,
    caption: candidate.caption,
    score,
  };
}

function uniqueBusinessNames(entries: readonly SupportEvidenceEntry[]): string[] {
  const seen = new Set<string>();
  const names: string[] = [];

  for (const entry of entries) {
    if (seen.has(entry.businessId)) {
      continue;
    }

    seen.add(entry.businessId);
    names.push(entry.businessName);

    if (names.length === LISTENER_IMAGE_TEXT_LIMIT) {
      break;
    }
  }

  return names;
}

export class AnswerImageQuery {
  constructor(private readonly deps: AnswerImageQueryDeps) {}

  async execute(input: AnswerImageQueryInput): Promise<AnswerImageQueryResult> {
    if (await this.isImageBlocked(input.image, input.ipHash)) {
      return { reply: IMAGE_QUERY_REPLIES.blocked[input.locale], fallback: true };
    }

    if (input.ipHash !== undefined && !(await this.allowed(input.ipHash))) {
      return { reply: IMAGE_QUERY_REPLIES.quota[input.locale], fallback: true };
    }

    const query = await this.queryEmbedding(input.image);

    if (query === null) {
      return this.unavailable(input.locale);
    }

    const candidates = await this.visualCandidates();

    if (candidates === null) {
      return this.unavailable(input.locale);
    }

    const best = this.bestVisual(candidates, query);

    if (best !== null) {
      const entry = await this.visualEvidence(best);

      if (entry !== null) {
        return { reply: imageMatchReply(input.locale, entry), fallback: false };
      }
    }

    const description = await this.description(input.image);

    if (description === null) {
      return this.unavailable(input.locale);
    }

    if (description.length === 0) {
      return this.ambiguous(input.locale);
    }

    const matches = await this.textMatches(description);

    if (matches === null || matches.length === 0) {
      return this.ambiguous(input.locale);
    }

    const entries = await this.textEvidence(matches);

    if (entries.length === 0) {
      return this.ambiguous(input.locale);
    }

    return {
      reply: imageCandidatesReply(input.locale, uniqueBusinessNames(entries)),
      fallback: false,
    };
  }

  private async isImageBlocked(
    image: MediaEmbeddingImage,
    ipHash: string | undefined,
  ): Promise<boolean> {
    const scopes = ipHash === undefined ? [] : [`ip:${ipHash}`];

    if (this.deps.moderationAbuse !== undefined && scopes.length > 0) {
      try {
        if (await this.deps.moderationAbuse.isBlocked(scopes)) {
          return true;
        }
      } catch (error) {
        this.report("image-query: moderation abuse check failed", error);
      }
    }

    if (this.deps.moderation === undefined) {
      return false;
    }

    try {
      const decision = await this.deps.moderation.check(image);

      if (decision.allowed) {
        return false;
      }

      await this.recordModerationAttempt(scopes);

      return true;
    } catch (error) {
      this.report("image-query: image moderation failed", error);
      await this.recordModerationAttempt(scopes);

      return true;
    }
  }

  private async recordModerationAttempt(scopes: readonly string[]): Promise<void> {
    if (this.deps.moderationAbuse === undefined || scopes.length === 0) {
      return;
    }

    try {
      await this.deps.moderationAbuse.record(scopes);
    } catch (error) {
      this.report("image-query: moderation counter failed", error);
    }
  }

  private async allowed(ipHash: string): Promise<boolean> {
    try {
      return await this.deps.quota.reserve(ipHash);
    } catch (error) {
      this.report("image-query: quota check failed", error);

      return false;
    }
  }

  private async queryEmbedding(image: MediaEmbeddingImage): Promise<number[] | null> {
    try {
      return await this.deps.embedding.embedImage(image);
    } catch (error) {
      if (!(error instanceof AiBudgetExceededError)) {
        this.report("image-query: visual embedding failed", error);
      }

      return null;
    }
  }

  private async visualCandidates(): Promise<MediaInsightCandidate[] | null> {
    try {
      return await this.deps.candidates.list({ limit: LISTENER_IMAGE_CANDIDATE_CAP });
    } catch (error) {
      this.report("image-query: visual candidates failed", error);

      return null;
    }
  }

  private bestVisual(
    candidates: readonly MediaInsightCandidate[],
    query: readonly number[],
  ): VisualMatch | null {
    let best: VisualMatch | null = null;

    for (const candidate of candidates) {
      const score = cosineSimilarity(query, candidate.embedding);

      if (best === null || score > best.score) {
        best = { candidate, score };
      }
    }

    return best !== null && best.score >= LISTENER_IMAGE_MATCH_THRESHOLD ? best : null;
  }

  private async visualEvidence(match: VisualMatch): Promise<SupportEvidenceEntry | null> {
    try {
      const pack = await this.deps.evidence.build([toRetrievalMatch(match)], 1);

      return pack.entries[0] ?? null;
    } catch (error) {
      this.report("image-query: evidence build failed", error);

      return null;
    }
  }

  private async description(image: MediaEmbeddingImage): Promise<string | null> {
    try {
      return (await this.deps.vision.describe(image)).trim();
    } catch (error) {
      if (!(error instanceof AiBudgetExceededError)) {
        this.report("image-query: vision description failed", error);
      }

      return null;
    }
  }

  private async textMatches(text: string): Promise<MediaInsightRetrievalMatch[] | null> {
    try {
      return await this.deps.retriever.retrieve({ text });
    } catch (error) {
      this.report("image-query: text retrieval failed", error);

      return null;
    }
  }

  private async textEvidence(
    matches: readonly MediaInsightRetrievalMatch[],
  ): Promise<SupportEvidenceEntry[]> {
    try {
      const pack = await this.deps.evidence.build(
        matches.slice(0, LISTENER_IMAGE_TEXT_LIMIT),
        LISTENER_IMAGE_TEXT_LIMIT,
      );

      return pack.entries.slice(0, LISTENER_IMAGE_TEXT_LIMIT);
    } catch (error) {
      this.report("image-query: evidence build failed", error);

      return [];
    }
  }

  private unavailable(locale: SupportLocale): AnswerImageQueryResult {
    return { reply: IMAGE_QUERY_REPLIES.unavailable[locale], fallback: true };
  }

  private ambiguous(locale: SupportLocale): AnswerImageQueryResult {
    return { reply: IMAGE_QUERY_REPLIES.ambiguous[locale], fallback: false };
  }

  private report(message: string, error: unknown): void {
    if (this.deps.onError !== undefined) {
      this.deps.onError(message, error);

      return;
    }

    console.error(message, error);
  }
}
