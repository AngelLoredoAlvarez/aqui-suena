"use client";

import { CANVAS_PHONE } from "@aqui-suena/config/breakpoints";
import { createMenuAuthActions, MenuScreen } from "@aqui-suena/ui/menu";
import { useRouter } from "next/navigation";
import { YStack } from "tamagui";

export default function MenuPage() {
  const router = useRouter();
  const menuAuth = createMenuAuthActions({ push: (path) => router.push(path) });

  return (
    <YStack flex={1} minH={0} bg="bg">
      <YStack width="100%" maxW={CANVAS_PHONE} flex={1} mx="auto">
        <MenuScreen
          onCreateAccount={menuAuth.onCreateAccount}
          onLogin={menuAuth.onLogin}
          onReport={() => router.push("/report")}
        />
      </YStack>
    </YStack>
  );
}
