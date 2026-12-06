import type {
  BusinessDirectoryEntry,
  BusinessDirectoryReader,
} from "@aqui-suena/api/domain/directory/model/business-directory";
import type { Hour } from "@aqui-suena/api/domain/directory/model/hour";
import { D1BusinessRepository } from "@aqui-suena/api/infrastructure/directory/d1-business-repository";
import { D1HourRepository } from "@aqui-suena/api/infrastructure/directory/d1-hour-repository";

export class D1BusinessDirectoryReader implements BusinessDirectoryReader {
  private readonly businesses: D1BusinessRepository;
  private readonly hours: D1HourRepository;

  constructor(db: D1Database) {
    this.businesses = new D1BusinessRepository(db);
    this.hours = new D1HourRepository(db);
  }

  async listVisible(): Promise<BusinessDirectoryEntry[]> {
    const businesses = await this.businesses.listAll();

    if (businesses.length === 0) return [];

    const hours = await this.hours.listByBusinesses(businesses.map((business) => business.id));
    const hoursByBusiness = new Map<string, Hour[]>();

    for (const hour of hours) {
      const current = hoursByBusiness.get(hour.businessId);

      if (current === undefined) {
        hoursByBusiness.set(hour.businessId, [hour]);
      } else {
        current.push(hour);
      }
    }

    return businesses.map((business) => ({
      business,
      hours: hoursByBusiness.get(business.id) ?? [],
    }));
  }
}
