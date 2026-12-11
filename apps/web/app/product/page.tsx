"use client";

import { pageCanvasWidth } from "@aqui-suena/config/breakpoints";
import { ProductDetailLoading, ProductDetailScreen, useLocale } from "@aqui-suena/ui";
import { useResponsive } from "@aqui-suena/web/app/use-responsive";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Text, YStack } from "tamagui";

function ProductPageContent() {
  const router = useRouter();
  const params = useSearchParams();
  const { dictionary } = useLocale();
  const { isWide, ready } = useResponsive();
  const productId = params.get("id") ?? "";

  if (productId.length === 0) {
    return (
      <YStack flex={1} minH={0} bg="bg" items="center" justify="center" p={24}>
        <Text color="error" fontSize={14}>
          {dictionary.productNotFound}
        </Text>
      </YStack>
    );
  }

  if (!ready) {
    const loadingVariant = isWide ? "web" : "mobile";

    return (
      <YStack flex={1} minH={0} bg="bg">
        <YStack width="100%" maxW={pageCanvasWidth(isWide)} flex={1} mx="auto">
          <ProductDetailLoading variant={loadingVariant} />
        </YStack>
      </YStack>
    );
  }

  return (
    <YStack flex={1} minH={0} bg="bg">
      <YStack width="100%" maxW={pageCanvasWidth(isWide)} flex={1} mx="auto">
        <ProductDetailScreen
          productId={productId}
          variant={isWide ? "web" : "mobile"}
          onBack={() => router.back()}
        />
      </YStack>
    </YStack>
  );
}

export default function ProductPage() {
  return (
    <Suspense fallback={null}>
      <ProductPageContent />
    </Suspense>
  );
}
