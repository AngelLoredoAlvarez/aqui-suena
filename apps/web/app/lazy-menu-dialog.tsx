"use client";

import type { MenuDialogProps } from "@aqui-suena/ui/menu/components/menu-dialog";
import { lazy, Suspense } from "react";

const MenuDialog = lazy(() =>
  import("@aqui-suena/ui/menu/components/menu-dialog").then((module) => ({
    default: module.MenuDialog,
  })),
);

export function LazyMenuDialog(props: MenuDialogProps) {
  return (
    <Suspense fallback={null}>
      <MenuDialog {...props} />
    </Suspense>
  );
}
