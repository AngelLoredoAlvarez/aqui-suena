"use client";

import { ProductDetailScreen, useLocale } from "@aqui-suena/ui";
import { useViewportAtLeast } from "@aqui-suena/web/app/use-viewport-at-least";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Text, YStack } from "tamagui";

function ProductPageContent() {
  const router = useRouter();
  const params = useSearchParams();
  const { dictionary } = useLocale();
  const isDesktop = useViewportAtLeast(1150);
  const [mounted, setMounted] = useState(false);
  const productId = params.get("id") ?? "";

  useEffect(() => {
    setMounted(true);
  }, []);

  if (productId.length === 0) {
    return (
      <YStack flex={1} minH="100vh" bg="bg" items="center" justify="center" p={24}>
        <Text color="error" fontSize={14}>
          {dictionary.productNotFound}
        </Text>
      </YStack>
    );
  }

  if (!mounted || isDesktop === null) {
    return <YStack flex={1} minH="100vh" bg="bg" />;
  }

  return (
    <YStack flex={1} minH="100vh" bg="bg">
      <YStack width="100%" maxW={isDesktop ? 1440 : 390} flex={1} mx="auto">
        <ProductDetailScreen
          productId={productId}
          variant={isDesktop ? "web" : "mobile"}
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
