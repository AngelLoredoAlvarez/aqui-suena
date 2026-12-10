import { LandingHeader } from "@aqui-suena/ui";
import { usePathname, useRouter } from "expo-router";
import { useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { YStack } from "tamagui";

export function MobileAppHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  if (pathname === "/") {
    return null;
  }

  const isCompact = width < 768;
  const isBusinessProducts = pathname.startsWith("/business/") && pathname.endsWith("/products");
  const isBusinessDetail = pathname.startsWith("/business/") && !isBusinessProducts;
  const isProductDetail = pathname.startsWith("/product/");
  const hideHeader = isCompact && (pathname === "/search" || pathname === "/assistant");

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

  return (
    <YStack
      bg="bg"
      pt={
        insets.top +
        (isCompact && (isBusinessDetail || isBusinessProducts || isProductDetail) ? 8 : 0)
      }
    >
      <LandingHeader
        variant={variant}
        onOpenSearch={() => router.push("/search")}
        onOpenAssistant={() => router.push("/assistant")}
        onBack={goBack}
      />
    </YStack>
  );
}
