"use client";

import { MenuScreen } from "@aqui-suena/ui/menu";
import { useRouter } from "next/navigation";
import { YStack } from "tamagui";

export default function MenuPage() {
  const router = useRouter();

  return (
    <YStack flex={1} minH={0} bg="bg">
      <YStack width="100%" maxW={390} flex={1} mx="auto">
        <MenuScreen onReport={() => router.push("/report")} />
      </YStack>
    </YStack>
  );
}
