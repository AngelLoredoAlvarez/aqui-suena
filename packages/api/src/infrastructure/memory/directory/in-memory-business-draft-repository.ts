import type {
  BusinessDraft,
  BusinessDraftRepository,
  SaveBusinessDraftInput,
} from "@aqui-suena/api/domain/directory/model/business-draft";

export class InMemoryBusinessDraftRepository implements BusinessDraftRepository {
  private readonly drafts = new Map<string, BusinessDraft>();

  async getByAccount(accountId: string): Promise<BusinessDraft | null> {
    return this.drafts.get(accountId) ?? null;
  }

  async save(accountId: string, input: SaveBusinessDraftInput): Promise<BusinessDraft> {
    const draft: BusinessDraft = {
      classification: { ...input.classification },
      details: { ...input.details },
      plan: { ...input.plan },
      flyer: { ...input.flyer },
      catalog: structuredClone(input.catalog),
      updatedAt: new Date(),
    };

    this.drafts.set(accountId, draft);

    return draft;
  }

  async deleteByAccount(accountId: string): Promise<void> {
    this.drafts.delete(accountId);
  }
}
