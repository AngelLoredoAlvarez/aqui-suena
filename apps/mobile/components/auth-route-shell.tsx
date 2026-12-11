import { useResponsive } from "@aqui-suena/mobile/lib/use-responsive";
import { PersistentPlayer, PlayerDockLayout } from "@aqui-suena/ui";
import { AuthScrollView, type AuthVariant } from "@aqui-suena/ui/auth";
import type { ReactNode } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { YStack } from "tamagui";

export function AuthRouteShell({ children }: { children: (variant: AuthVariant) => ReactNode }) {
  const { variant } = useResponsive();
  const insets = useSafeAreaInsets();

  return (
    <YStack flex={1} minH={0} bg="bg" pb={insets.bottom + 16}>
      <PlayerDockLayout spacing={0} player={<PersistentPlayer />}>
        <AuthScrollView testID="auth-scroll">{children(variant)}</AuthScrollView>
      </PlayerDockLayout>
    </YStack>
  );
}
