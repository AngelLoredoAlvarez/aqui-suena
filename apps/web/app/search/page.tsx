"use client";

import { pageCanvasWidth } from "@aqui-suena/config/breakpoints";
import { MobileSearchScreen } from "@aqui-suena/ui";
import { useResponsive } from "@aqui-suena/web/app/use-responsive";
import { useRouter } from "next/navigation";
import { YStack } from "tamagui";

export default function SearchPage() {
  const router = useRouter();
  const { isWide } = useResponsive();
  const maxW = pageCanvasWidth(isWide);

  return (
    <YStack flex={1} width="100%" maxW={maxW} minH={0} mx="auto" bg="bg">
      <MobileSearchScreen
        recentSearchStore={typeof window === "undefined" ? undefined : window.localStorage}
        onBack={() => router.back()}
        onSelectBusiness={(item) => router.push(`/business?id=${encodeURIComponent(item.id)}`)}
      />
    </YStack>
  );
}
