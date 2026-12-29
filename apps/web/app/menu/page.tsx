"use client";

import { CANVAS_PHONE } from "@aqui-suena/config/breakpoints";
import { MenuScreen } from "@aqui-suena/ui/menu/components/menu-screen";
import { useMenuAuthActions } from "@aqui-suena/ui/menu/use-menu-auth-actions";
import { useRouter } from "next/navigation";
import { YStack } from "tamagui";

export default function MenuPage() {
  const router = useRouter();
  const menuAuth = useMenuAuthActions({ push: (path) => router.push(path) });

  return (
    <YStack flex={1} minH={0} bg="bg">
      <YStack width="100%" maxW={CANVAS_PHONE} flex={1} mx="auto">
        <MenuScreen
          authenticated={menuAuth.authenticated}
          onCreateAccount={menuAuth.onCreateAccount}
          onLogin={menuAuth.onLogin}
          onMyBusinesses={menuAuth.onMyBusinesses}
          onSignOut={menuAuth.onSignOut}
          onReport={() => router.push("/report")}
        />
      </YStack>
    </YStack>
  );
}
