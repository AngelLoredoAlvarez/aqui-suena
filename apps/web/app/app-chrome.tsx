"use client";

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
  const isTablet = media.md;
  const isWide = media.xl;

  useEffect(() => {
    setMounted(true);
  }, []);

  if (pathname === "/") {
    return <main style={{ display: "contents" }}>{children}</main>;
  }

  let variant: "mobile" | "tablet" | "web" = "mobile";
  if (isWide) {
    variant = "web";
  } else if (isTablet) {
    variant = "tablet";
  }
  const hideHeader =
    !isTablet &&
    (pathname === "/product" ||
      pathname === "/business/products" ||
      pathname === "/search" ||
      pathname === "/assistant");
  const headerTopPadding = !isTablet && pathname === "/business" ? 8 : undefined;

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
        <YStack className="app-shell-width" width="100%" mx="auto" bg="bg" pt={headerTopPadding}>
          {mounted ? (
            <LandingHeader
              variant={variant}
              onOpenSearch={() => router.push("/search")}
              onOpenAssistant={() => router.push("/assistant")}
              onBack={goBack}
            />
          ) : (
            <LandingHeaderSkeleton />
          )}
        </YStack>
      )}
      <main style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
        {children}
      </main>
    </YStack>
  );
}
