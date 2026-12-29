import type { AccountRepository } from "@aqui-suena/api/domain/accounts/account-repository";
import type { SubscriptionRepository } from "@aqui-suena/api/domain/billing/subscriptions/model/subscription";
import type { BusinessRepository } from "@aqui-suena/api/domain/directory/model/business";
import type { BusinessDraftRepository } from "@aqui-suena/api/domain/directory/model/business-draft";
import type { FlyerRepository } from "@aqui-suena/api/domain/directory/model/flyer";
import type { HourRepository } from "@aqui-suena/api/domain/directory/model/hour";
import type { PhotoRepository } from "@aqui-suena/api/domain/directory/model/photo";
import type { ProductRepository } from "@aqui-suena/api/domain/directory/model/product";
import type { ServiceRepository } from "@aqui-suena/api/domain/directory/model/service";
import type { WorkEntryRepository } from "@aqui-suena/api/domain/directory/model/work-entry";
import type { MediaRepository } from "@aqui-suena/api/domain/media/media";
import { D1AccountRepository } from "@aqui-suena/api/infrastructure/accounts/d1-account-repository";
import { D1SubscriptionRepository } from "@aqui-suena/api/infrastructure/billing/subscriptions/d1-subscription-repository";
import { D1BusinessDraftRepository } from "@aqui-suena/api/infrastructure/directory/d1-business-draft-repository";
import { D1BusinessRepository } from "@aqui-suena/api/infrastructure/directory/d1-business-repository";
import { D1FlyerRepository } from "@aqui-suena/api/infrastructure/directory/d1-flyer-repository";
import { D1HourRepository } from "@aqui-suena/api/infrastructure/directory/d1-hour-repository";
import { D1PhotoRepository } from "@aqui-suena/api/infrastructure/directory/d1-photo-repository";
import { D1ProductRepository } from "@aqui-suena/api/infrastructure/directory/d1-product-repository";
import { D1ServiceRepository } from "@aqui-suena/api/infrastructure/directory/d1-service-repository";
import { D1WorkEntryRepository } from "@aqui-suena/api/infrastructure/directory/d1-work-entry-repository";
import { D1MediaRepository } from "@aqui-suena/api/infrastructure/media/d1-media-repository";
import { InMemoryAccountRepository } from "@aqui-suena/api/infrastructure/memory/accounts/in-memory-account-repository";
import { InMemorySubscriptionRepository } from "@aqui-suena/api/infrastructure/memory/billing/in-memory-subscription-repository";
import { InMemoryBusinessDraftRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-business-draft-repository";
import { InMemoryBusinessRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-business-repository";
import { InMemoryFlyerRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-flyer-repository";
import { InMemoryHourRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-hour-repository";
import { InMemoryPhotoRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-photo-repository";
import { InMemoryProductRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-product-repository";
import { InMemoryServiceRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-service-repository";
import { InMemoryWorkEntryRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-work-entry-repository";
import { InMemoryMediaRepository } from "@aqui-suena/api/infrastructure/memory/media/in-memory-media-repository";
import { D1SupportCatalogEmbeddings } from "@aqui-suena/api/infrastructure/support/d1/d1-support-catalog-embeddings";
import { D1SupportVocabularyIndex } from "@aqui-suena/api/infrastructure/support/d1/d1-support-vocabulary-index";
import {
  SyncedBusinessRepository,
  SyncedProductRepository,
  SyncedServiceRepository,
} from "@aqui-suena/api/infrastructure/support/d1/synced-directory-repositories";

export interface DirectoryRepositories {
  business: BusinessRepository;
  businessDraft: BusinessDraftRepository;
  service: ServiceRepository;
  product: ProductRepository;
  photo: PhotoRepository;
  workEntry: WorkEntryRepository;
  flyer: FlyerRepository;
  hour: HourRepository;
  subscription: SubscriptionRepository;
  media: MediaRepository;
  account: AccountRepository;
}

/**
 * In-memory composition used by tests and when no driver is injected. Called
 * per app so two apps never share mutable data.
 */
export function createInMemoryRepositories(): DirectoryRepositories {
  const business = new InMemoryBusinessRepository([]);

  return {
    business,
    businessDraft: new InMemoryBusinessDraftRepository(),
    service: new InMemoryServiceRepository([]),
    product: new InMemoryProductRepository([]),
    photo: new InMemoryPhotoRepository([]),
    workEntry: new InMemoryWorkEntryRepository([]),
    flyer: new InMemoryFlyerRepository([], business),
    hour: new InMemoryHourRepository([]),
    subscription: new InMemorySubscriptionRepository([]),
    media: new InMemoryMediaRepository([]),
    account: new InMemoryAccountRepository([]),
  };
}

/**
 * D1-backed composition used by the Cloudflare Worker.
 * Adding a repository means editing this file only: every entry point shares it.
 */
export function createD1Repositories(db: D1Database): DirectoryRepositories {
  const vocabulary = new D1SupportVocabularyIndex(db);
  const catalog = new D1SupportCatalogEmbeddings(db);

  return {
    business: new SyncedBusinessRepository(new D1BusinessRepository(db), vocabulary, catalog),
    businessDraft: new D1BusinessDraftRepository(db),
    service: new SyncedServiceRepository(new D1ServiceRepository(db), vocabulary, catalog),
    product: new SyncedProductRepository(new D1ProductRepository(db), vocabulary, catalog),
    photo: new D1PhotoRepository(db),
    workEntry: new D1WorkEntryRepository(db),
    flyer: new D1FlyerRepository(db),
    hour: new D1HourRepository(db),
    subscription: new D1SubscriptionRepository(db),
    media: new D1MediaRepository(db),
    account: new D1AccountRepository(db),
  };
}
