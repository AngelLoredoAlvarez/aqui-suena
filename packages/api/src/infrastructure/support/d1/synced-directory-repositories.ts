import type {
  Business,
  BusinessRepository,
  CreateBusinessInput,
  ListBusinessesByAccountInput,
  ListBusinessesInput,
  UpdateBusinessInput,
} from "@aqui-suena/api/domain/directory/model/business";
import type {
  CreateProductInput,
  ListProductsByBusinessInput,
  Product,
  ProductRepository,
  UpdateProductInput,
} from "@aqui-suena/api/domain/directory/model/product";
import type {
  CreateServiceInput,
  ListServicesByBusinessInput,
  Service,
  ServiceRepository,
  UpdateServiceInput,
} from "@aqui-suena/api/domain/directory/model/service";
import type { D1SupportVocabularyIndex } from "@aqui-suena/api/infrastructure/support/d1/d1-support-vocabulary-index";

type VocabularySync = Pick<D1SupportVocabularyIndex, "syncBusiness">;

type CatalogInvalidation = {
  removeBusiness(businessId: string): Promise<void>;
};

export class SyncedProductRepository implements ProductRepository {
  constructor(
    private readonly inner: ProductRepository,
    private readonly vocabulary: VocabularySync,
    private readonly catalog?: CatalogInvalidation,
  ) {}

  getById(id: string): Promise<Product | null> {
    return this.inner.getById(id);
  }

  listByBusiness(input: ListProductsByBusinessInput) {
    return this.inner.listByBusiness(input);
  }

  listAllByBusiness(businessId: string): Promise<Product[]> {
    return this.inner.listAllByBusiness(businessId);
  }

  listAllByBusinesses(businessIds: readonly string[]): Promise<Product[]> {
    return this.inner.listAllByBusinesses(businessIds);
  }

  async create(input: CreateProductInput): Promise<Product> {
    const product = await this.inner.create(input);

    await this.vocabulary.syncBusiness(product.businessId);
    await this.invalidateCatalog(product.businessId);

    return product;
  }

  async update(id: string, input: UpdateProductInput): Promise<Product | null> {
    const updated = await this.inner.update(id, input);

    if (updated !== null) {
      await this.vocabulary.syncBusiness(updated.businessId);
      await this.invalidateCatalog(updated.businessId);
    }

    return updated;
  }

  async delete(id: string): Promise<boolean> {
    const current = await this.inner.getById(id);
    const deleted = await this.inner.delete(id);

    if (deleted && current !== null) {
      await this.vocabulary.syncBusiness(current.businessId);
      await this.invalidateCatalog(current.businessId);
    }

    return deleted;
  }

  private async invalidateCatalog(businessId: string): Promise<void> {
    if (this.catalog !== undefined) {
      await this.catalog.removeBusiness(businessId);
    }
  }
}

class SyncedServiceRepositoryBase {
  constructor(
    private readonly inner: ServiceRepository,
    private readonly vocabulary: VocabularySync,
    private readonly catalog?: CatalogInvalidation,
  ) {}

  getById(id: string): Promise<Service | null> {
    return this.inner.getById(id);
  }

  listByBusiness(input: ListServicesByBusinessInput) {
    return this.inner.listByBusiness(input);
  }

  listAllByBusiness(businessId: string): Promise<Service[]> {
    return this.inner.listAllByBusiness(businessId);
  }

  async create(input: CreateServiceInput): Promise<Service> {
    const service = await this.inner.create(input);

    await this.vocabulary.syncBusiness(service.businessId);
    await this.invalidateCatalog(service.businessId);

    return service;
  }

  async update(id: string, input: UpdateServiceInput): Promise<Service | null> {
    const updated = await this.inner.update(id, input);

    if (updated !== null) {
      await this.vocabulary.syncBusiness(updated.businessId);
      await this.invalidateCatalog(updated.businessId);
    }

    return updated;
  }

  async delete(id: string): Promise<boolean> {
    const current = await this.inner.getById(id);
    const deleted = await this.inner.delete(id);

    if (deleted && current !== null) {
      await this.vocabulary.syncBusiness(current.businessId);
      await this.invalidateCatalog(current.businessId);
    }

    return deleted;
  }

  private async invalidateCatalog(businessId: string): Promise<void> {
    if (this.catalog !== undefined) {
      await this.catalog.removeBusiness(businessId);
    }
  }
}

export class SyncedServiceRepository
  extends SyncedServiceRepositoryBase
  implements ServiceRepository {}

export class SyncedBusinessRepository implements BusinessRepository {
  constructor(
    private readonly inner: BusinessRepository,
    private readonly vocabulary: VocabularySync,
    private readonly catalog?: CatalogInvalidation,
  ) {}

  list(input: ListBusinessesInput) {
    return this.inner.list(input);
  }

  listAll(): Promise<Business[]> {
    return this.inner.listAll();
  }

  listByAccount(input: ListBusinessesByAccountInput) {
    return this.inner.listByAccount(input);
  }

  listAllByAccount(accountId: string): Promise<Business[]> {
    return this.inner.listAllByAccount(accountId);
  }

  getById(id: string): Promise<Business | null> {
    return this.inner.getById(id);
  }

  getByIdForOwner(id: string): Promise<Business | null> {
    return this.inner.getByIdForOwner(id);
  }

  async create(input: CreateBusinessInput): Promise<Business> {
    const business = await this.inner.create(input);

    await this.vocabulary.syncBusiness(business.id);
    await this.invalidateCatalog(business.id);

    return business;
  }

  async update(id: string, input: UpdateBusinessInput): Promise<Business | null> {
    const updated = await this.inner.update(id, input);

    if (updated !== null) {
      await this.vocabulary.syncBusiness(updated.id);
      await this.invalidateCatalog(updated.id);
    }

    return updated;
  }

  async delete(id: string): Promise<boolean | null> {
    const deleted = await this.inner.delete(id);

    if (deleted) {
      await this.vocabulary.syncBusiness(id);
      await this.invalidateCatalog(id);
    }

    return deleted;
  }

  async deleteByAccount(accountId: string): Promise<number> {
    const businesses = await this.inner.listAllByAccount(accountId);
    const deleted = await this.inner.deleteByAccount(accountId);

    for (const business of businesses) {
      await this.vocabulary.syncBusiness(business.id);
      await this.invalidateCatalog(business.id);
    }

    return deleted;
  }

  listExpired(now: Date, limit: number): Promise<Business[]> {
    return this.inner.listExpired(now, limit);
  }

  private async invalidateCatalog(businessId: string): Promise<void> {
    if (this.catalog !== undefined) {
      await this.catalog.removeBusiness(businessId);
    }
  }
}
