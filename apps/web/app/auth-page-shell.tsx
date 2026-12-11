"use client";

import { PersistentPlayer, PlayerDockLayout } from "@aqui-suena/ui";
import { AuthScrollView, type AuthVariant } from "@aqui-suena/ui/auth";
import { authVariantFor } from "@aqui-suena/web/app/auth-routes";
import type { ReactNode } from "react";
import { useMedia, YStack } from "tamagui";

export function AuthPageShell({ children }: { children: (variant: AuthVariant) => ReactNode }) {
  const media = useMedia();
  const variant = authVariantFor({ md: media.md, xl: media.xl });
  const maxWidth = media.md ? 1440 : 390;

  return (
    <YStack flex={1} width="100%" minH={0} bg="bg" pb={media.xl ? 12 : 16}>
      <YStack flex={1} width="100%" minH={0} maxW={maxWidth} mx="auto">
        <PlayerDockLayout spacing={0} player={<PersistentPlayer />}>
          <AuthScrollView testID="auth-scroll">{children(variant)}</AuthScrollView>
        </PlayerDockLayout>
      </YStack>
    </YStack>
  );
}
