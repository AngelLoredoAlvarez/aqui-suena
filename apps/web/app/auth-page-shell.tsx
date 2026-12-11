"use client";

import { pageCanvasWidth } from "@aqui-suena/config/breakpoints";
import { PersistentPlayer, PlayerDockLayout } from "@aqui-suena/ui";
import { AuthScrollView, type AuthVariant } from "@aqui-suena/ui/auth";
import { useResponsive } from "@aqui-suena/web/app/use-responsive";
import type { ReactNode } from "react";
import { YStack } from "tamagui";

export function AuthPageShell({ children }: { children: (variant: AuthVariant) => ReactNode }) {
  const { isWide, isDesktop, variant } = useResponsive();
  const maxWidth = pageCanvasWidth(isWide);

  return (
    <YStack flex={1} width="100%" minH={0} bg="bg" pb={isDesktop ? 12 : 16}>
      <YStack flex={1} width="100%" minH={0} maxW={maxWidth} mx="auto">
        <PlayerDockLayout spacing={0} player={<PersistentPlayer />}>
          <AuthScrollView testID="auth-scroll">{children(variant)}</AuthScrollView>
        </PlayerDockLayout>
      </YStack>
    </YStack>
  );
}
