import {
  UserAccountBindingError,
  UserDeletionError,
  type UserDirectory,
  UserLookupError,
} from "@aqui-suena/api/domain/accounts/user-directory";
import type { AuthError, SupabaseClient } from "@supabase/supabase-js";

function messageFrom(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function isMissingUser(error: AuthError): boolean {
  return error.status === 404 || error.code === "user_not_found";
}

/**
 * Identity-provider adapter. The client arrives from the composition root, so
 * credentials stay in one place and tests never touch the network.
 */
export class SupabaseUserDirectory implements UserDirectory {
  constructor(private readonly client: SupabaseClient) {}

  async deleteUser(userId: string): Promise<void> {
    let result: Awaited<ReturnType<SupabaseClient["auth"]["admin"]["deleteUser"]>>;

    try {
      result = await this.client.auth.admin.deleteUser(userId);
    } catch (error) {
      throw new UserDeletionError(userId, messageFrom(error));
    }

    const { error } = result;

    if (error === null) {
      return;
    }

    // Already missing is the end state we want: a retried purge has to finish.
    if (error.status === 404) {
      return;
    }

    throw new UserDeletionError(userId, error.message);
  }

  async userExists(userId: string): Promise<boolean> {
    let result: Awaited<ReturnType<SupabaseClient["auth"]["admin"]["getUserById"]>>;

    try {
      result = await this.client.auth.admin.getUserById(userId);
    } catch (error) {
      throw new UserLookupError(userId, messageFrom(error));
    }

    const { data, error } = result;

    if (error === null) {
      return data.user !== null;
    }

    if (isMissingUser(error)) {
      return false;
    }

    throw new UserLookupError(userId, error.message);
  }

  async bindAccount(userId: string, accountId: string): Promise<void> {
    let result: Awaited<ReturnType<SupabaseClient["auth"]["admin"]["updateUserById"]>>;

    try {
      result = await this.client.auth.admin.updateUserById(userId, {
        app_metadata: { account_id: accountId },
      });
    } catch (error) {
      throw new UserAccountBindingError(userId, accountId, messageFrom(error));
    }

    const { error } = result;

    if (error === null) {
      return;
    }

    throw new UserAccountBindingError(userId, accountId, error.message);
  }
}
