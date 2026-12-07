"use client";

import { LandingHeader, LandingHeaderSkeleton } from "@aqui-suena/ui";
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
    return <>{children}</>;
  }

  let variant: "mobile" | "tablet" | "web" = "mobile";
  if (isWide) {
    variant = "web";
  } else if (isTablet) {
    variant = "tablet";
  }
  const hideHeader = !isTablet && (pathname === "/product" || pathname === "/business/products");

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
        <YStack className="app-shell-width" width="100%" mx="auto" bg="bg">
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
      <YStack flex={1} minH={0}>
        {children}
      </YStack>
    </YStack>
  );
}
