import type { LayoutVariant } from "@aqui-suena/config/breakpoints";

export type AuthVariant = LayoutVariant;

export type AuthTab = "signIn" | "createAccount";

export type AuthSignInError = "invalid-credentials" | "too-many-attempts";

export type AuthSessionStatus = "loading" | "authenticated" | "unauthenticated";

export type AuthSessionUser = {
  readonly id: string;
  readonly email: string | null;
};

export type AuthSessionSnapshot = {
  readonly status: AuthSessionStatus;
  readonly accessToken: string | null;
  readonly user: AuthSessionUser | null;
};

export type AuthPasswordCredentials = {
  readonly email: string;
  readonly password: string;
};

export interface AuthSessionClient {
  getSession(): Promise<AuthSessionSnapshot>;
  onAuthStateChange(listener: (snapshot: AuthSessionSnapshot) => void): () => void;
  signInWithPassword(credentials: AuthPasswordCredentials): Promise<AuthSignInError | null>;
  signOut(): Promise<void>;
}
