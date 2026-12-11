import { LandingHeader } from "@aqui-suena/ui";
import { createMenuAuthActions, MenuDialog } from "@aqui-suena/ui/menu";
import { usePathname, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { YStack } from "tamagui";

export function MobileAppHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  if (pathname === "/") {
    return null;
  }

  const isCompact = width < 768;
  const isMenu = pathname === "/menu";
  const compactMenuHeader = isCompact && isMenu;
  const hideHeader = isCompact && pathname === "/search";
  const hideThemeToggle = isCompact && pathname === "/assistant";

  if (hideHeader) {
    return null;
  }

  let variant: "mobile" | "tablet" | "web" = "mobile";
  if (width >= 1280) {
    variant = "web";
  } else if (width >= 768) {
    variant = "tablet";
  }

  const goBack = (): void => {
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

  const menuAuth = createMenuAuthActions({
    push: (path) => router.push(path),
    close: () => setMenuOpen(false),
  });

  return (
    <>
      <YStack bg="bg" pt={insets.top + 8} pb={compactMenuHeader ? 12 : 0}>
        <LandingHeader
          variant={variant}
          onOpenSearch={() => router.push("/search")}
          onOpenAssistant={() => router.push("/assistant")}
          onOpenMenu={openMenu}
          onBack={goBack}
          showThemeToggle={!hideThemeToggle}
        />
      </YStack>
      {!isCompact && menuOpen ? (
        <MenuDialog
          onClose={() => setMenuOpen(false)}
          onCreateAccount={menuAuth.onCreateAccount}
          onLogin={menuAuth.onLogin}
          onReport={() => {
            setMenuOpen(false);
            router.push("/report");
          }}
        />
      ) : null}
    </>
  );
}
