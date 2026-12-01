import { classificationProblem } from "@aqui-suena/api/domain/directory/contracts/categories";
import {
  parseBusinessCategory,
  parseBusinessSubcategory,
} from "@aqui-suena/api/domain/directory/contracts/listing";
import type {
  Business,
  BusinessRepository,
  CreateBusinessInput,
  ListBusinessesByAccountInput,
  ListBusinessesInput,
  UpdateBusinessInput,
} from "@aqui-suena/api/domain/directory/model/business";
import { fromEpoch, toEpoch } from "@aqui-suena/api/infrastructure/d1/d1-epoch";
import { DataIntegrityError } from "@aqui-suena/api/shared/domain-error";
import { decodeCursor } from "@aqui-suena/api/shared/pagination/cursor";
import type { CursorPage, OffsetPage } from "@aqui-suena/api/shared/pagination/page";
import { paginateCursor, paginateOffset } from "@aqui-suena/api/shared/pagination/page";

type BusinessRow = {
  id: string;
  account_id: string;
  name: string;
  category: string;
  subcategory: string | null;
  category_other: string | null;
  subcategory_other: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  timezone: string;
  delivery: number;
  hidden_at: number | null;
  retained_until: number | null;
  created_at: number;
  updated_at: number;
};

const BUSINESS_COLUMNS = [
  "id",
  "account_id",
  "name",
  "category",
  "subcategory",
  "category_other",
  "subcategory_other",
  "phone",
  "email",
  "address",
  "timezone",
  "delivery",
  "hidden_at",
  "retained_until",
  "created_at",
  "updated_at",
].join(", ");

export class D1BusinessRepository implements BusinessRepository {
  constructor(private readonly db: D1Database) {}

  async list(input: ListBusinessesInput): Promise<CursorPage<Business>> {
    const point = input.cursor === null ? null : decodeCursor(input.cursor);

    const base = `SELECT ${BUSINESS_COLUMNS} FROM businesses WHERE hidden_at IS NULL`;

    const sql =
      point === null
        ? `${base} ORDER BY created_at, id LIMIT ?`
        : `${base} AND (created_at, id) > (?, ?) ORDER BY created_at, id LIMIT ?`;

    const limitPlusOne = input.limit + 1;

    const statement = this.db.prepare(sql);

    const result =
      point === null
        ? await statement.bind(limitPlusOne).all()
        : await statement.bind(point.createdAt, point.id, limitPlusOne).all();

    const businesses = result.results.map((row) => this.mapRow(row as BusinessRow));

    return paginateCursor(businesses, input.limit, (business) => ({
      createdAt: toEpoch(business.createdAt),
      id: business.id,
    }));
  }

  async listAll(): Promise<Business[]> {
    const result = await this.db
      .prepare(`SELECT ${BUSINESS_COLUMNS} FROM businesses WHERE hidden_at IS NULL`)
      .all();

    return result.results.map((row) => this.mapRow(row as BusinessRow));
  }

  async listByAccount(input: ListBusinessesByAccountInput): Promise<OffsetPage<Business>> {
    const result = await this.db
      .prepare(
        `SELECT ${BUSINESS_COLUMNS}
        FROM businesses
        WHERE account_id = ?
        ORDER BY created_at, id
        LIMIT ? OFFSET ?`,
      )
      .bind(input.accountId, input.limit, input.offset)
      .all();

    return paginateOffset(
      result.results.map((row) => this.mapRow(row as BusinessRow)),
      input.limit,
      input.offset,
    );
  }

  async listAllByAccount(accountId: string): Promise<Business[]> {
    const result = await this.db
      .prepare(`SELECT ${BUSINESS_COLUMNS} FROM businesses WHERE account_id = ?`)
      .bind(accountId)
      .all();

    return result.results.map((row) => this.mapRow(row as BusinessRow));
  }

  async getById(id: string): Promise<Business | null> {
    const row = await this.db
      .prepare(`SELECT ${BUSINESS_COLUMNS} FROM businesses WHERE id = ? AND hidden_at IS NULL`)
      .bind(id)
      .first();

    return row ? this.mapRow(row as BusinessRow) : null;
  }

  async getByIdForOwner(id: string): Promise<Business | null> {
    const row = await this.db
      .prepare(`SELECT ${BUSINESS_COLUMNS} FROM businesses WHERE id = ?`)
      .bind(id)
      .first();

    return row ? this.mapRow(row as BusinessRow) : null;
  }

  async create(input: CreateBusinessInput): Promise<Business> {
    const id = crypto.randomUUID();
    const now = toEpoch(new Date());
    const result = await this.db
      .prepare(
        `INSERT INTO businesses (id, account_id, name, category, subcategory, category_other,
        subcategory_other, phone, email, address, timezone, delivery, hidden_at, retained_until,
        created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        id,
        input.accountId,
        input.name,
        input.category,
        input.subcategory,
        input.categoryOther,
        input.subcategoryOther,
        input.phone ?? null,
        input.email ?? null,
        input.address ?? null,
        input.timezone,
        input.delivery ? 1 : 0,
        null,
        null,
        now,
        now,
      )
      .run();

    if (!result.success) {
      throw new Error("Failed to create business");
    }

    return this.mapRow({
      id,
      account_id: input.accountId,
      name: input.name,
      category: input.category,
      subcategory: input.subcategory,
      category_other: input.categoryOther,
      subcategory_other: input.subcategoryOther,
      phone: input.phone,
      email: input.email,
      address: input.address,
      timezone: input.timezone,
      delivery: input.delivery ? 1 : 0,
      hidden_at: null,
      retained_until: null,
      created_at: now,
      updated_at: now,
    });
  }

  async update(id: string, input: UpdateBusinessInput): Promise<Business | null> {
    const current = await this.getById(id);

    if (!current) return null;

    const now = new Date();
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
      hiddenAt: input.hiddenAt ?? current.hiddenAt,
      retainedUntil: input.retainedUntil ?? current.retainedUntil,
      updatedAt: now,
    };

    const result = await this.db
      .prepare(
        `UPDATE businesses
        SET name = ?, category = ?, subcategory = ?, category_other = ?, subcategory_other = ?,
        phone = ?, email = ?, address = ?, timezone = ?, delivery = ?, updated_at = ?
        WHERE id = ?`,
      )
      .bind(
        updated.name,
        updated.category,
        updated.subcategory,
        updated.categoryOther,
        updated.subcategoryOther,
        updated.phone,
        updated.email,
        updated.address,
        updated.timezone,
        updated.delivery ? 1 : 0,
        toEpoch(now),
        id,
      )
      .run();

    if (!result.success) {
      throw new Error("Failed to update business");
    }

    return updated;
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.db.prepare("DELETE FROM businesses WHERE id = ?").bind(id).run();

    return result.success && (result.meta?.changes ?? 0) > 0;
  }

  async deleteByAccount(accountId: string): Promise<number> {
    const result = await this.db
      .prepare("DELETE FROM businesses WHERE account_id = ?")
      .bind(accountId)
      .run();

    return result.success ? (result.meta?.changes ?? 0) : 0;
  }

  async listExpired(now: Date): Promise<Business[]> {
    const result = await this.db
      .prepare(
        `SELECT ${BUSINESS_COLUMNS}
        FROM businesses
        WHERE retained_until IS NOT NULL AND retained_until <= ?`,
      )
      .bind(toEpoch(now))
      .all();

    return result.results.map((row) => this.mapRow(row as BusinessRow));
  }

  private mapRow(row: BusinessRow): Business {
    const category = parseBusinessCategory(row.category);
    const subcategory = row.subcategory === null ? null : parseBusinessSubcategory(row.subcategory);
    const categoryOther = row.category_other;
    const subcategoryOther = row.subcategory_other;

    const problem = classificationProblem({
      category,
      subcategory,
      categoryOther,
      subcategoryOther,
    });

    if (problem !== null) {
      throw new DataIntegrityError("classification", problem);
    }

    return {
      id: row.id,
      accountId: row.account_id,
      name: row.name,
      category,
      subcategory,
      categoryOther,
      subcategoryOther,
      phone: row.phone,
      email: row.email,
      address: row.address,
      timezone: row.timezone,
      delivery: row.delivery === 1,
      hiddenAt: fromEpoch(row.hidden_at),
      retainedUntil: fromEpoch(row.retained_until),
      createdAt: new Date(row.created_at * 1000),
      updatedAt: new Date(row.updated_at * 1000),
    };
  }
}
