import { authRoutes } from "@aqui-suena/ui/auth/routes";

export type MenuAuthActions = {
  readonly onCreateAccount: () => void;
  readonly onLogin: () => void;
};

export function createMenuAuthActions({
  push,
  close,
}: {
  push: (path: string) => void;
  close?: () => void;
}): MenuAuthActions {
  const navigate = (path: string): void => {
    close?.();
    push(path);
  };

  return {
    onCreateAccount: () => navigate(authRoutes.createAccount),
    onLogin: () => navigate(authRoutes.signIn),
  };
}
