import {
  UserAccountBindingError,
  UserDeletionError,
  UserLookupError,
} from "@aqui-suena/api/domain/accounts/user-directory";
import { SupabaseUserDirectory } from "@aqui-suena/api/infrastructure/accounts/supabase-user-directory";
import { describe, expect, it, vi } from "vitest";

type AdminResult = { data?: unknown; error: unknown };

function directoryWith(admin: {
  deleteUser?: unknown;
  getUserById?: unknown;
  updateUserById?: unknown;
}) {
  const client = {
    auth: {
      admin: {
        deleteUser: admin.deleteUser ?? vi.fn(),
        getUserById: admin.getUserById ?? vi.fn(),
        updateUserById: admin.updateUserById ?? vi.fn(),
      },
    },
  } as unknown as import("@supabase/supabase-js").SupabaseClient;

  return { client, directory: new SupabaseUserDirectory(client) };
}

function adminResult(result: AdminResult): Promise<AdminResult> {
  return Promise.resolve({ data: {}, ...result });
}

describe("SupabaseUserDirectory", () => {
  it("deletes the user through the admin API", async () => {
    const deleteUser = vi.fn().mockImplementation(() => adminResult({ error: null }));
    const { directory } = directoryWith({ deleteUser });

    await directory.deleteUser("user-1");

    expect(deleteUser).toHaveBeenCalledWith("user-1");
  });

  it("treats an already-missing user as deleted", async () => {
    const { directory } = directoryWith({
      deleteUser: vi
        .fn()
        .mockImplementation(() =>
          adminResult({ error: { status: 404, message: "User not found" } }),
        ),
    });

    await expect(directory.deleteUser("user-1")).resolves.toBeUndefined();
  });

  it("raises a typed error for any other delete failure", async () => {
    const { directory } = directoryWith({
      deleteUser: vi
        .fn()
        .mockImplementation(() => adminResult({ error: { status: 500, message: "boom" } })),
    });

    await expect(directory.deleteUser("user-1")).rejects.toBeInstanceOf(UserDeletionError);
  });

  it("reports a user that exists", async () => {
    const getUserById = vi
      .fn()
      .mockImplementation(() => adminResult({ data: { user: { id: "user-1" } }, error: null }));

    const { directory } = directoryWith({ getUserById });

    await expect(directory.userExists("user-1")).resolves.toBe(true);
    expect(getUserById).toHaveBeenCalledWith("user-1");
  });

  it("reports a missing user as absent", async () => {
    const getUserById = vi
      .fn()
      .mockImplementation(() =>
        adminResult({ error: { status: 404, code: "user_not_found", message: "User not found" } }),
      );

    const { directory } = directoryWith({ getUserById });

    await expect(directory.userExists("user-1")).resolves.toBe(false);
  });

  it("raises a typed error for any other lookup failure", async () => {
    const { directory } = directoryWith({
      getUserById: vi
        .fn()
        .mockImplementation(() => adminResult({ error: { status: 500, message: "boom" } })),
    });

    await expect(directory.userExists("user-1")).rejects.toBeInstanceOf(UserLookupError);
  });

  it("binds the account id into app metadata", async () => {
    const updateUserById = vi
      .fn()
      .mockImplementation(() => adminResult({ data: { user: { id: "user-1" } }, error: null }));

    const { directory } = directoryWith({ updateUserById });

    await directory.bindAccount("user-1", "acc-1");

    expect(updateUserById).toHaveBeenCalledWith("user-1", {
      app_metadata: { account_id: "acc-1" },
    });
  });

  it("raises a typed error when the account binding fails", async () => {
    const { directory } = directoryWith({
      updateUserById: vi
        .fn()
        .mockImplementation(() => adminResult({ error: { status: 500, message: "boom" } })),
    });

    await expect(directory.bindAccount("user-1", "acc-1")).rejects.toBeInstanceOf(
      UserAccountBindingError,
    );
  });
});
