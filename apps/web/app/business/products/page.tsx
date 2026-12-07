"use client";

import { BusinessProductsLoading, BusinessProductsScreen, useLocale } from "@aqui-suena/ui";
import { useViewportAtLeast } from "@aqui-suena/web/app/use-viewport-at-least";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { Text, YStack } from "tamagui";

function BusinessProductsPageContent() {
  const router = useRouter();
  const params = useSearchParams();
  const { dictionary } = useLocale();
  const isWide = useViewportAtLeast(768);
  const businessId = params.get("id") ?? "";

  useEffect(() => {
    if (isWide === true && businessId.length > 0) {
      router.replace(`/business?id=${encodeURIComponent(businessId)}`);
    }
  }, [businessId, isWide, router]);

  if (businessId.length === 0) {
    return (
      <YStack flex={1} minH={0} bg="bg" items="center" justify="center" p={24}>
        <Text color="error" fontSize={14}>
          {dictionary.businessNotFound}
        </Text>
      </YStack>
    );
  }

  if (isWide === null) {
    return (
      <YStack flex={1} minH={0} bg="bg" pt={8}>
        <YStack width="100%" maxW={390} flex={1} mx="auto">
          <BusinessProductsLoading />
        </YStack>
      </YStack>
    );
  }

  if (isWide) {
    return <YStack flex={1} minH={0} bg="bg" />;
  }

  return (
    <YStack flex={1} minH={0} bg="bg" pt={8}>
      <YStack width="100%" maxW={390} flex={1} mx="auto">
        <BusinessProductsScreen
          businessId={businessId}
          onBack={() => router.back()}
          onOpenProduct={(productId) => router.push(`/product?id=${encodeURIComponent(productId)}`)}
        />
      </YStack>
    </YStack>
  );
}

export default function BusinessProductsPage() {
  return (
    <Suspense fallback={null}>
      <BusinessProductsPageContent />
    </Suspense>
  );
}
