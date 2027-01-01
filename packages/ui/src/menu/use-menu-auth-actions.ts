import { useAuthSession } from "@aqui-suena/ui/auth/auth-session";
import { createMenuAuthActions, type MenuAuthActions } from "@aqui-suena/ui/menu/menu-actions";

export type MenuSessionActions = MenuAuthActions & {
  readonly authenticated: boolean;
};

export function useMenuAuthActions({
  push,
  close,
}: {
  push: (path: string) => void;
  close?: () => void;
}): MenuSessionActions {
  const { status, signOut } = useAuthSession();

  return {
    authenticated: status === "authenticated",
    ...createMenuAuthActions({ push, close, signOut }),
  };
}
