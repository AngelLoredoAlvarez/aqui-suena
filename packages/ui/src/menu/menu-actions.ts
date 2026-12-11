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
    onCreateAccount: () => navigate("/register"),
    onLogin: () => navigate("/login"),
  };
}
