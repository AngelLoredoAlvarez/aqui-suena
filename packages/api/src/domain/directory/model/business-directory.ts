import type { Business } from "@aqui-suena/api/domain/directory/model/business";
import type { Hour } from "@aqui-suena/api/domain/directory/model/hour";

export type BusinessDirectoryEntry = {
  readonly business: Business;
  readonly hours: readonly Hour[];
};

export interface BusinessDirectoryReader {
  listVisible(): Promise<BusinessDirectoryEntry[]>;
}
