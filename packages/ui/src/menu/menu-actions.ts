import { authRoutes } from "@aqui-suena/ui/auth/routes";
import { ownerRoutes } from "@aqui-suena/ui/owner/routes";

export type MenuAuthActions = {
  readonly onCreateAccount: () => void;
  readonly onLogin: () => void;
  readonly onMyBusinesses: () => void;
  readonly onSignOut: () => void;
};

export function createMenuAuthActions({
  push,
  close,
  signOut,
}: {
  push: (path: string) => void;
  close?: () => void;
  signOut?: () => void | Promise<void>;
}): MenuAuthActions {
  const navigate = (path: string): void => {
    close?.();
    push(path);
  };

  const signOutAndGoHome = async (): Promise<void> => {
    close?.();

    try {
      await signOut?.();
    } catch {
      // Navigation still proceeds when the provider sign-out fails.
    }

    push("/");
  };

  return {
    onCreateAccount: () => navigate(authRoutes.createAccount),
    onLogin: () => navigate(authRoutes.signIn),
    onMyBusinesses: () => navigate(ownerRoutes.home),
    onSignOut: () => {
      void signOutAndGoHome();
    },
  };
}
