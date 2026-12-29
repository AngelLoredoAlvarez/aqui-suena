"use client";

import {
  businessRegistrationBackPath,
  parseBusinessClassificationParams,
} from "@aqui-suena/ui/business-registration/routes";
import { useMenuAuthActions } from "@aqui-suena/ui/menu/use-menu-auth-actions";
import { useMenuController } from "@aqui-suena/ui/menu/use-menu-controller";
import {
  LandingHeader,
  LandingHeaderSkeleton,
} from "@aqui-suena/ui/player-landing/components/landing-header";
import { LazyMenuDialog } from "@aqui-suena/web/app/lazy-menu-dialog";
import { useResponsive } from "@aqui-suena/web/app/use-responsive";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import { YStack } from "tamagui";

export function AppChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isWide: atLeastTablet, isDesktop: atLeastWide, variant } = useResponsive();
  const [mounted, setMounted] = useState(false);

  const menu = useMenuController({
    isOverlay: atLeastTablet,
    pathname,
    onNavigate: (path) => router.push(path),
  });

  const menuAuth = useMenuAuthActions({
    push: (path) => router.push(path),
    close: menu.close,
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  if (pathname === "/") {
    return <main style={{ display: "contents" }}>{children}</main>;
  }

  const sharedHeaderVisible = atLeastTablet;
  const hideThemeToggle = !sharedHeaderVisible && pathname === "/assistant";

  const compactMenuHeader = !sharedHeaderVisible && pathname === "/menu";
  const headerTopPadding = atLeastWide ? undefined : 8;

  const registrationBack = businessRegistrationBackPath({ pathname });

  const goBack = (): void => {
    if (typeof window !== "undefined") {
      const classification = parseBusinessClassificationParams(
        Object.fromEntries(new URLSearchParams(window.location.search)),
      );

      const backPath = businessRegistrationBackPath({ pathname, classification });

      if (backPath !== null) {
        router.push(backPath);

        return;
      }

      if (window.history.length > 1) {
        router.back();

        return;
      }
    }

    router.push("/");
  };

  return (
    <YStack flex={1} minH="100vh" bg="bg">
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
            onOpenHome={() => router.push("/")}
            showBack={registrationBack !== null}
            showSearch={variant === "mobile" || pathname !== "/assistant"}
            showThemeToggle={!hideThemeToggle}
          />
        ) : (
          <LandingHeaderSkeleton />
        )}
      </YStack>
      <main style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
        {children}
      </main>
      {atLeastTablet && menu.open ? (
        <LazyMenuDialog
          authenticated={menuAuth.authenticated}
          onClose={menu.close}
          onCreateAccount={menuAuth.onCreateAccount}
          onLogin={menuAuth.onLogin}
          onMyBusinesses={menuAuth.onMyBusinesses}
          onSignOut={menuAuth.onSignOut}
          onReport={() => {
            menu.close();
            router.push("/report");
          }}
        />
      ) : null}
    </YStack>
  );
}
