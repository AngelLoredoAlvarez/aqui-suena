import {
  parseBusinessCategory,
  parseBusinessSubcategory,
} from "@aqui-suena/api/domain/directory/contracts/listing";
import type {
  BusinessDraft,
  BusinessDraftRepository,
  SaveBusinessDraftInput,
} from "@aqui-suena/api/domain/directory/model/business-draft";
import { fromEpoch, toEpoch } from "@aqui-suena/api/infrastructure/d1/d1-epoch";

type DraftRow = {
  readonly category: string | null;
  readonly subcategory: string | null;
  readonly category_other: string | null;
  readonly subcategory_other: string | null;
  readonly name: string | null;
  readonly phone: string | null;
  readonly whatsapp: string | null;
  readonly address: string | null;
  readonly hours: string | null;
  readonly delivery: number;
  readonly owns_media: number;
  readonly updated_at: number;
};

const DRAFT_COLUMNS =
  "category, subcategory, category_other, subcategory_other, name, phone, whatsapp, address, hours, delivery, owns_media, updated_at";

export class D1BusinessDraftRepository implements BusinessDraftRepository {
  constructor(private readonly db: D1Database) {}

  async getByAccount(accountId: string): Promise<BusinessDraft | null> {
    const row = await this.db
      .prepare(`SELECT ${DRAFT_COLUMNS} FROM business_drafts WHERE account_id = ?`)
      .bind(accountId)
      .first();

    return row === null ? null : this.mapRow(row as DraftRow);
  }

  async save(accountId: string, input: SaveBusinessDraftInput): Promise<BusinessDraft> {
    const now = new Date();
    const timestamp = toEpoch(now);

    await this.db
      .prepare(
        `INSERT INTO business_drafts (account_id, category, subcategory, category_other,
        subcategory_other, name, phone, whatsapp, address, hours, delivery, owns_media, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(account_id) DO UPDATE SET
          category = excluded.category,
          subcategory = excluded.subcategory,
          category_other = excluded.category_other,
          subcategory_other = excluded.subcategory_other,
          name = excluded.name,
          phone = excluded.phone,
          whatsapp = excluded.whatsapp,
          address = excluded.address,
          hours = excluded.hours,
          delivery = excluded.delivery,
          owns_media = excluded.owns_media,
          updated_at = excluded.updated_at`,
      )
      .bind(
        accountId,
        input.classification.category,
        input.classification.subcategory,
        input.classification.categoryOther,
        input.classification.subcategoryOther,
        input.details.name,
        input.details.phone,
        input.details.whatsapp,
        input.details.address,
        input.details.hours,
        input.details.delivery ? 1 : 0,
        input.details.ownsMedia ? 1 : 0,
        timestamp,
      )
      .run();

    return {
      classification: { ...input.classification },
      details: { ...input.details },
      updatedAt: fromEpoch(timestamp) ?? now,
    };
  }

  async deleteByAccount(accountId: string): Promise<void> {
    await this.db.prepare("DELETE FROM business_drafts WHERE account_id = ?").bind(accountId).run();
  }

  private mapRow(row: DraftRow): BusinessDraft {
    return {
      classification: {
        category: row.category === null ? null : parseBusinessCategory(row.category),
        subcategory: row.subcategory === null ? null : parseBusinessSubcategory(row.subcategory),
        categoryOther: row.category_other,
        subcategoryOther: row.subcategory_other,
      },
      details: {
        name: row.name ?? "",
        phone: row.phone ?? "",
        whatsapp: row.whatsapp ?? "",
        address: row.address ?? "",
        hours: row.hours ?? "",
        delivery: row.delivery === 1,
        ownsMedia: row.owns_media === 1,
      },
      updatedAt: fromEpoch(row.updated_at) ?? new Date(0),
    };
  }
}
