"use client";

import { MobileSearchScreen } from "@aqui-suena/ui";
import { useRouter } from "next/navigation";
import { useMedia, YStack } from "tamagui";

export default function SearchPage() {
  const router = useRouter();
  const media = useMedia();
  const maxW = media.md ? 1440 : 390;

  return (
    <YStack flex={1} width="100%" maxW={maxW} minH="100vh" mx="auto" bg="bg">
      <MobileSearchScreen
        recentSearchStore={typeof window === "undefined" ? undefined : window.localStorage}
        onBack={() => router.back()}
        onSelectBusiness={
          media.md
            ? undefined
            : (item) => router.push(`/business?id=${encodeURIComponent(item.id)}`)
        }
      />
    </YStack>
  );
}
