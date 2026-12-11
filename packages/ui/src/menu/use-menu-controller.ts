import { useEffect, useState } from "react";

export type MenuController = {
  readonly open: boolean;
  readonly toggle: () => void;
  readonly close: () => void;
};

export type UseMenuControllerOptions = {
  readonly isOverlay: boolean;
  readonly pathname: string;
  readonly onNavigate: (path: string) => void;
};

export function useMenuController({
  isOverlay,
  pathname,
  onNavigate,
}: UseMenuControllerOptions): MenuController {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const toggle = (): void => {
    if (isOverlay) {
      setOpen((current) => !current);

      return;
    }

    onNavigate(pathname === "/menu" ? "/" : "/menu");
  };

  return {
    open,
    toggle,
    close: () => setOpen(false),
  };
}
