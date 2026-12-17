import { DomainError } from "@aqui-suena/api/shared/domain-error";

/**
 * Port for the identity provider. The system of record for "can this person
 * sign in" lives outside our database, so account provisioning and deletion
 * have to reach it.
 */
export interface UserDirectory {
  /** Resolves when the user is gone, including when it was already missing. */
  deleteUser(userId: string): Promise<void>;
  /** Reports whether the login still exists in the identity provider. */
  userExists(userId: string): Promise<boolean>;
  /** Associates a login with an existing account id for later sessions. */
  bindAccount(userId: string, accountId: string): Promise<void>;
}

export class UserDeletionError extends DomainError {
  constructor(
    readonly userId: string,
    message: string,
  ) {
    super(`Could not delete the login for ${userId}: ${message}`);

    this.name = "UserDeletionError";
  }
}

export class UserLookupError extends DomainError {
  constructor(
    readonly userId: string,
    message: string,
  ) {
    super(`Could not look up the login for ${userId}: ${message}`);

    this.name = "UserLookupError";
  }
}

export class UserAccountBindingError extends DomainError {
  constructor(
    readonly userId: string,
    readonly accountId: string,
    message: string,
  ) {
    super(`Could not bind account ${accountId} to the login for ${userId}: ${message}`);

    this.name = "UserAccountBindingError";
  }
}
