"use client";

import { createMenuAuthActions, MenuDialog, useMenuController } from "@aqui-suena/ui/menu";
import {
  LandingHeader,
  LandingHeaderSkeleton,
} from "@aqui-suena/ui/player-landing/components/landing-header";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import { useMedia, YStack } from "tamagui";

export function AppChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const media = useMedia();
  const [mounted, setMounted] = useState(false);
  // useMedia tracks only keys read during render; read them before the landing early return.
  const atLeastTablet = media.md;
  const atLeastWide = media.xl;

  const menu = useMenuController({
    isOverlay: atLeastTablet,
    pathname,
    onNavigate: (path) => router.push(path),
  });

  const menuAuth = createMenuAuthActions({
    push: (path) => router.push(path),
    close: menu.close,
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  if (pathname === "/") {
    return <main style={{ display: "contents" }}>{children}</main>;
  }

  let variant: "mobile" | "tablet" | "web" = "mobile";
  if (atLeastWide) {
    variant = "web";
  } else if (atLeastTablet) {
    variant = "tablet";
  }

  const sharedHeaderVisible = atLeastTablet;
  const hideHeader = !sharedHeaderVisible && pathname === "/search";
  const hideThemeToggle = !sharedHeaderVisible && pathname === "/assistant";

  const compactMenuHeader = !sharedHeaderVisible && pathname === "/menu";
  const headerTopPadding = atLeastWide ? undefined : 8;

  const goBack = (): void => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();

      return;
    }

    router.push("/");
  };

  return (
    <YStack flex={1} minH="100vh" bg="bg">
      {hideHeader ? null : (
        <YStack
          className="app-shell-width"
          width="100%"
          mx="auto"
          bg="bg"
          pt={headerTopPadding}
          pb={compactMenuHeader ? 12 : undefined}
        >
          {mounted ? (
            <LandingHeader
              variant={variant}
              onOpenSearch={() => router.push("/search")}
              onOpenAssistant={() => router.push("/assistant")}
              onOpenMenu={menu.toggle}
              onBack={goBack}
              showThemeToggle={!hideThemeToggle}
            />
          ) : (
            <LandingHeaderSkeleton />
          )}
        </YStack>
      )}
      <main style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
        {children}
      </main>
      {atLeastTablet && menu.open ? (
        <MenuDialog
          onClose={menu.close}
          onCreateAccount={menuAuth.onCreateAccount}
          onLogin={menuAuth.onLogin}
          onReport={() => {
            menu.close();
            router.push("/report");
          }}
        />
      ) : null}
    </YStack>
  );
}
