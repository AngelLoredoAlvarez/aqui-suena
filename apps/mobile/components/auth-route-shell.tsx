import { PersistentPlayer, PlayerDockLayout } from "@aqui-suena/ui";
import { AuthScrollView, type AuthVariant } from "@aqui-suena/ui/auth";
import type { ReactNode } from "react";
import { useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { YStack } from "tamagui";

function variantForWidth(width: number): AuthVariant {
  if (width >= 1280) {
    return "web";
  }

  return width >= 768 ? "tablet" : "mobile";
}

export function AuthRouteShell({ children }: { children: (variant: AuthVariant) => ReactNode }) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const variant = variantForWidth(width);

  return (
    <YStack flex={1} minH={0} bg="bg" pb={insets.bottom + 16}>
      <PlayerDockLayout spacing={0} player={<PersistentPlayer />}>
        <AuthScrollView testID="auth-scroll">{children(variant)}</AuthScrollView>
      </PlayerDockLayout>
    </YStack>
  );
}
