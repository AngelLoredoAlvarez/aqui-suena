import type {
  Business,
  BusinessRepository,
  CreateBusinessInput,
  ListBusinessesByAccountInput,
  ListBusinessesInput,
  UpdateBusinessInput,
} from "@aqui-suena/api/domain/directory/model/business";
import { isRetentionExpired } from "@aqui-suena/api/domain/directory/rules/retention";
import { type CursorPoint, toEpochSeconds } from "@aqui-suena/api/shared/pagination/cursor";
import { paginateKeyset } from "@aqui-suena/api/shared/pagination/keyset";
import { paginateOffsetRows } from "@aqui-suena/api/shared/pagination/offset";
import type { CursorPage, OffsetPage } from "@aqui-suena/api/shared/pagination/page";

function toBusinessPoint(business: Business): CursorPoint {
  return { createdAt: toEpochSeconds(business.createdAt), id: business.id };
}

export class InMemoryBusinessRepository implements BusinessRepository {
  constructor(private readonly businesses: Business[]) {}

  async list(input: ListBusinessesInput): Promise<CursorPage<Business>> {
    const visible = this.businesses.filter((business) => business.hiddenAt === null);

    return paginateKeyset(visible, input, toBusinessPoint);
  }

  async listAll(): Promise<Business[]> {
    return this.businesses.filter((business) => business.hiddenAt === null);
  }

  async listByAccount(input: ListBusinessesByAccountInput): Promise<OffsetPage<Business>> {
    const owned = this.businesses.filter((business) => business.accountId === input.accountId);

    return paginateOffsetRows(owned, input, toBusinessPoint);
  }

  async listAllByAccount(accountId: string): Promise<Business[]> {
    return this.businesses.filter((business) => business.accountId === accountId);
  }

  async getById(id: string): Promise<Business | null> {
    const business = this.businesses.find((item) => item.id === id) ?? null;

    return business?.hiddenAt === null ? business : null;
  }

  async getByIdForOwner(id: string): Promise<Business | null> {
    return this.businesses.find((business) => business.id === id) ?? null;
  }

  async create(input: CreateBusinessInput): Promise<Business> {
    const business: Business = {
      id: crypto.randomUUID(),
      accountId: input.accountId,
      name: input.name,
      category: input.category,
      subcategory: input.subcategory,
      categoryOther: input.categoryOther,
      subcategoryOther: input.subcategoryOther,
      phone: input.phone,
      email: input.email,
      address: input.address,
      timezone: input.timezone,
      delivery: input.delivery,
      hiddenAt: null,
      retainedUntil: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.businesses.push(business);

    return business;
  }

  async update(id: string, input: UpdateBusinessInput): Promise<Business | null> {
    const index = this.businesses.findIndex((business) => business.id === id);

    if (index === -1) return null;

    const current = this.businesses[index] as Business;
    const updated: Business = {
      ...current,
      name: input.name ?? current.name,
      category: input.category ?? current.category,
      subcategory: input.subcategory !== undefined ? input.subcategory : current.subcategory,
      categoryOther:
        input.categoryOther !== undefined ? input.categoryOther : current.categoryOther,
      subcategoryOther:
        input.subcategoryOther !== undefined ? input.subcategoryOther : current.subcategoryOther,
      phone: input.phone !== undefined ? input.phone : current.phone,
      email: input.email !== undefined ? input.email : current.email,
      address: input.address !== undefined ? input.address : current.address,
      timezone: input.timezone ?? current.timezone,
      delivery: input.delivery ?? current.delivery,
      hiddenAt: input.hiddenAt !== undefined ? input.hiddenAt : current.hiddenAt,
      retainedUntil:
        input.retainedUntil !== undefined ? input.retainedUntil : current.retainedUntil,
      updatedAt: new Date(),
    };

    this.businesses[index] = updated;

    return updated;
  }

  async delete(id: string): Promise<boolean> {
    const index = this.businesses.findIndex((business) => business.id === id);

    if (index === -1) return false;

    this.businesses.splice(index, 1);

    return true;
  }

  async deleteByAccount(accountId: string): Promise<number> {
    const remaining = this.businesses.filter((business) => business.accountId !== accountId);

    const deleted = this.businesses.length - remaining.length;

    this.businesses.length = 0;

    this.businesses.push(...remaining);

    return deleted;
  }

  async listExpired(now: Date, limit: number): Promise<Business[]> {
    return this.businesses
      .filter(
        (business) =>
          business.retainedUntil !== null && isRetentionExpired(business.retainedUntil, now),
      )
      .sort(
        (left, right) =>
          (left.retainedUntil?.getTime() ?? 0) - (right.retainedUntil?.getTime() ?? 0),
      )
      .slice(0, limit);
  }
}
