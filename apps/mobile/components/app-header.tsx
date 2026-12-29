import { useResponsive } from "@aqui-suena/mobile/lib/use-responsive";
import { LandingHeader } from "@aqui-suena/ui";
import {
  businessRegistrationBackPath,
  parseBusinessClassificationParams,
} from "@aqui-suena/ui/business-registration/routes";
import { MenuDialog, useMenuAuthActions } from "@aqui-suena/ui/menu";
import { useLocalSearchParams, usePathname, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { YStack } from "tamagui";

export function MobileAppHeader() {
  const pathname = usePathname();
  const params = useLocalSearchParams<{
    category?: string;
    subcategory?: string;
    categoryOther?: string;
    subcategoryOther?: string;
  }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isCompact, variant } = useResponsive();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const menuAuth = useMenuAuthActions({
    push: (path) => router.push(path),
    close: () => setMenuOpen(false),
  });

  if (pathname === "/") {
    return null;
  }

  const isMenu = pathname === "/menu";
  const compactMenuHeader = isCompact && isMenu;
  const hideThemeToggle = isCompact && pathname === "/assistant";

  const goBack = (): void => {
    const backPath = businessRegistrationBackPath({
      pathname,
      classification: parseBusinessClassificationParams(params),
    });

    if (backPath !== null) {
      router.push(backPath);

      return;
    }

    if (router.canGoBack()) {
      router.back();

      return;
    }

    router.push("/");
  };

  const openMenu = (): void => {
    if (isCompact) {
      router.push(pathname === "/menu" ? "/" : "/menu");

      return;
    }

    setMenuOpen(true);
  };

  return (
    <>
      <YStack bg="bg" pt={insets.top + 8} pb={compactMenuHeader ? 12 : 0}>
        <LandingHeader
          variant={variant}
          onOpenSearch={() => router.push("/search")}
          onOpenAssistant={() => router.push("/assistant")}
          onOpenMenu={openMenu}
          onBack={goBack}
          onOpenHome={() => router.push("/")}
          showBack={businessRegistrationBackPath({ pathname }) !== null}
          showSearch={variant === "mobile" || pathname !== "/assistant"}
          showThemeToggle={!hideThemeToggle}
        />
      </YStack>
      {!isCompact && menuOpen ? (
        <MenuDialog
          authenticated={menuAuth.authenticated}
          onClose={() => setMenuOpen(false)}
          onCreateAccount={menuAuth.onCreateAccount}
          onLogin={menuAuth.onLogin}
          onMyBusinesses={menuAuth.onMyBusinesses}
          onSignOut={menuAuth.onSignOut}
          onReport={() => {
            setMenuOpen(false);
            router.push("/report");
          }}
        />
      ) : null}
    </>
  );
}
