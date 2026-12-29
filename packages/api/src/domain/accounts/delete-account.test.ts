import type { Account } from "@aqui-suena/api/domain/accounts/account";
import { DeleteAccount } from "@aqui-suena/api/domain/accounts/delete-account";
import type { PaymentCustomerDeleter } from "@aqui-suena/api/domain/accounts/payment-customer-deleter";
import type { UserDirectory } from "@aqui-suena/api/domain/accounts/user-directory";
import type { Business } from "@aqui-suena/api/domain/directory/model/business";
import type { Media } from "@aqui-suena/api/domain/media/media";
import type { ObjectStorage } from "@aqui-suena/api/domain/media/storage";
import { InMemoryAccountRepository } from "@aqui-suena/api/infrastructure/memory/accounts/in-memory-account-repository";
import { InMemoryBusinessRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-business-repository";
import { InMemoryMediaRepository } from "@aqui-suena/api/infrastructure/memory/media/in-memory-media-repository";
import { InMemoryObjectStorage } from "@aqui-suena/api/infrastructure/memory/media/in-memory-object-storage";
import { NotFoundError } from "@aqui-suena/api/shared/domain-error";
import { describe, expect, it } from "vitest";

const account: Account = {
  id: "acc-1",
  email: "owner@example.com",
  planId: "community",
  locale: "es-MX",
  savedCard: {
    customerId: "cus-1",
    sourceId: "src-1",
    brand: "visa",
    last4: "4242",
    expMonth: 12,
    expYear: 30,
  },
};

function makeMedia(id: string): Media {
  return {
    id,
    ownerId: "acc-1",
    businessId: "b1",
    kind: "flyer",
    r2Key: `flyer/acc-1/${id}`,
    mime: "image/png",
    size: 70,
    createdAt: new Date("2026-01-01"),
  };
}

function makeBusiness(id: string, accountId = "acc-1"): Business {
  return {
    id,
    accountId,
    name: `Business ${id}`,
    category: "food",
    subcategory: null,
    categoryOther: null,
    subcategoryOther: null,
    phone: null,
    email: null,
    address: null,
    timezone: "UTC",
    delivery: false,
    hiddenAt: null,
    retainedUntil: null,
    createdAt: new Date("2026-01-01"),
    updatedAt: new Date("2026-01-01"),
  };
}

function failingStorage(): ObjectStorage {
  return {
    presignUpload: async () => ({ key: "k", uploadUrl: "https://example.test/k" }),
    signedUrl: async () => "https://example.test/signed",
    head: async () => null,
    readObject: async () => null,
    list: async () => [],
    delete: async () => {
      throw new Error("R2 down");
    },
  };
}

function failingListStorage(): ObjectStorage {
  return {
    presignUpload: async () => ({ key: "k", uploadUrl: "https://example.test/k" }),
    signedUrl: async () => "https://example.test/signed",
    head: async () => null,
    readObject: async () => null,
    list: async () => {
      throw new Error("R2 list down");
    },
    delete: async () => undefined,
  };
}

function usersThatDelete(): UserDirectory & { calls: number } {
  const directory = {
    calls: 0,
    deleteUser: async () => {
      directory.calls += 1;
    },
    userExists: async () => false,
    bindAccount: async () => undefined,
  };

  return directory;
}

function setup(
  overrides: {
    users?: UserDirectory;
    storage?: ObjectStorage;
    paymentCustomers?: PaymentCustomerDeleter;
    supportConversations?: {
      deleteForAccount(accountId: string): Promise<number>;
    };
    businessDrafts?: {
      deleteByAccount(accountId: string): Promise<void>;
    };
    onPaymentCustomerError?: (error: unknown, customerId: string) => void;
    onMediaPurgeError?: (error: unknown) => void;
  } = {},
) {
  const accounts = new InMemoryAccountRepository([{ ...account }]);
  const businesses = new InMemoryBusinessRepository([
    makeBusiness("b1"),
    makeBusiness("b2"),
    makeBusiness("foreign", "acc-2"),
  ]);
  const media = new InMemoryMediaRepository([makeMedia("m1"), makeMedia("m2")]);
  const users = overrides.users ?? usersThatDelete();
  const storage = overrides.storage ?? new InMemoryObjectStorage();

  const deleteAccount = new DeleteAccount({
    accounts,
    businesses,
    businessDrafts: overrides.businessDrafts,
    media,
    storage,
    users,
    supportConversations: overrides.supportConversations,
    paymentCustomers: overrides.paymentCustomers,
    onPaymentCustomerError: overrides.onPaymentCustomerError,
    onMediaPurgeError: overrides.onMediaPurgeError,
  });

  return { accounts, businesses, media, users, deleteAccount };
}

describe("DeleteAccount", () => {
  it("purges media and businesses and anonymizes the account", async () => {
    const { accounts, businesses, media, deleteAccount } = setup();

    await deleteAccount.execute("acc-1", "acc-1");

    expect(await media.listByOwner({ ownerId: "acc-1", limit: 10, offset: 0 })).toMatchObject({
      items: [],
    });
    expect(await businesses.getById("b1")).toBeNull();
    expect(await businesses.getById("b2")).toBeNull();
    expect(await businesses.getById("foreign")).not.toBeNull();

    const anonymized = await accounts.getById("acc-1");

    expect(anonymized?.email).toBe("deleted-acc-1@deleted.invalid");
    expect(anonymized?.deletedAt).toBeInstanceOf(Date);
  });

  it("deletes the saved registration draft", async () => {
    const calls: string[] = [];

    const { deleteAccount } = setup({
      businessDrafts: {
        async deleteByAccount(accountId) {
          calls.push(accountId);
        },
      },
    });

    await deleteAccount.execute("acc-1", "acc-1");

    expect(calls).toEqual(["acc-1"]);
  });

  it("deletes the account conversations", async () => {
    const calls: string[] = [];

    const { deleteAccount } = setup({
      supportConversations: {
        async deleteForAccount(accountId) {
          calls.push(accountId);

          return 1;
        },
      },
    });

    await deleteAccount.execute("acc-1", "acc-1");

    expect(calls).toEqual(["acc-1"]);
  });

  it("purges objects left under the account prefixes without a row", async () => {
    const storage = new InMemoryObjectStorage();
    storage.confirm("media/v1/acc-1/businesses/b1/flyer/orphan.png", 1, "image/png");
    storage.confirm("flyer/acc-1/orphan.jpg", 1, "image/jpeg");
    storage.confirm("media/v1/acc-2/keep.png", 1, "image/png");

    const { deleteAccount } = setup({ storage });

    await deleteAccount.execute("acc-1", "acc-1");

    expect(await storage.list("media/v1/acc-1/")).toEqual([]);
    expect(await storage.list("flyer/acc-1/")).toEqual([]);
    expect(await storage.list("media/v1/acc-2/")).toHaveLength(1);
  });

  it("finishes the deletion when the account prefix fail-safe fails", async () => {
    const errors: unknown[] = [];

    const { accounts, deleteAccount } = setup({
      storage: failingListStorage(),
      onMediaPurgeError: (error) => errors.push(error),
    });

    await deleteAccount.execute("acc-1", "acc-1");

    expect(errors).toHaveLength(1);
    expect((await accounts.getById("acc-1"))?.deletedAt).toBeInstanceOf(Date);
  });

  it("deletes the Conekta customer before anonymizing", async () => {
    const calls: string[] = [];
    const paymentCustomers: PaymentCustomerDeleter = {
      deleteCustomer: async (id) => {
        calls.push(id);
      },
    };

    const { accounts, deleteAccount } = setup({ paymentCustomers });

    await deleteAccount.execute("acc-1", "acc-1");

    expect(calls).toEqual(["cus-1"]);
    expect((await accounts.getById("acc-1"))?.savedCard).toBeUndefined();
  });

  it("anonymizes even when the Conekta customer deletion fails", async () => {
    const errors: string[] = [];
    const paymentCustomers: PaymentCustomerDeleter = {
      deleteCustomer: async () => {
        throw new Error("conekta down");
      },
    };

    const { accounts, deleteAccount } = setup({
      paymentCustomers,
      onPaymentCustomerError: (_error, customerId) => errors.push(customerId),
    });

    await deleteAccount.execute("acc-1", "acc-1");

    expect(errors).toEqual(["cus-1"]);
    expect((await accounts.getById("acc-1"))?.deletedAt).toBeInstanceOf(Date);
  });

  it("fails closed when the login cannot be deleted", async () => {
    const users: UserDirectory = {
      deleteUser: async () => {
        throw new Error("supabase down");
      },
      userExists: async () => false,
      bindAccount: async () => undefined,
    };

    const { accounts, businesses, media, deleteAccount } = setup({ users });

    await expect(deleteAccount.execute("acc-1", "acc-1")).rejects.toThrow("supabase down");

    expect((await accounts.getById("acc-1"))?.email).toBe("owner@example.com");
    expect((await accounts.getById("acc-1"))?.deletedAt).toBeUndefined();
    expect(await businesses.getById("b1")).not.toBeNull();
    expect(
      (await media.listByOwner({ ownerId: "acc-1", limit: 10, offset: 0 })).items,
    ).toHaveLength(2);
  });

  it("keeps the media row when its object cannot be deleted", async () => {
    const { accounts, media, deleteAccount } = setup({ storage: failingStorage() });

    await expect(deleteAccount.execute("acc-1", "acc-1")).rejects.toThrow("R2 down");

    expect(
      (await media.listByOwner({ ownerId: "acc-1", limit: 10, offset: 0 })).items,
    ).toHaveLength(2);
    expect((await accounts.getById("acc-1"))?.deletedAt).toBeUndefined();
  });

  it("is a no-op for an account that is already deleted", async () => {
    const users = usersThatDelete();

    const { accounts, deleteAccount } = setup({ users });

    await deleteAccount.execute("acc-1", "acc-1");

    const firstDeletion = (await accounts.getById("acc-1"))?.deletedAt;

    await deleteAccount.execute("acc-1", "acc-1");

    expect((await accounts.getById("acc-1"))?.deletedAt).toEqual(firstDeletion);
    expect(users.calls).toBe(1);
  });

  it("throws NotFoundError for an unknown account", async () => {
    const { deleteAccount } = setup();

    await expect(deleteAccount.execute("missing", "missing")).rejects.toBeInstanceOf(NotFoundError);
  });

  it("deletes the login by its user id, not the resolved account id", async () => {
    const deleted: string[] = [];

    const users: UserDirectory = {
      deleteUser: async (userId) => {
        deleted.push(userId);
      },
      userExists: async () => false,
      bindAccount: async () => undefined,
    };

    const { deleteAccount } = setup({ users });

    await deleteAccount.execute("acc-1", "login-1");

    expect(deleted).toEqual(["login-1"]);
  });
});
