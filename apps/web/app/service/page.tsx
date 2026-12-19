"use client";

import { pageCanvasWidth } from "@aqui-suena/config/breakpoints";
import { ServiceDetailLoading, ServiceDetailScreen, useLocale } from "@aqui-suena/ui";
import { useResponsive } from "@aqui-suena/web/app/use-responsive";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Text, YStack } from "tamagui";

function ServicePageContent() {
  const router = useRouter();
  const params = useSearchParams();
  const { dictionary } = useLocale();
  const { isWide, ready } = useResponsive();
  const serviceId = params.get("id") ?? "";

  if (serviceId.length === 0) {
    return (
      <YStack flex={1} minH={0} bg="bg" items="center" justify="center" p={24}>
        <Text color="error" fontSize={14}>
          {dictionary.serviceNotFound}
        </Text>
      </YStack>
    );
  }

  if (!ready) {
    const loadingVariant = isWide ? "web" : "mobile";

    return (
      <YStack flex={1} minH={0} bg="bg">
        <YStack width="100%" maxW={pageCanvasWidth(isWide)} flex={1} mx="auto">
          <ServiceDetailLoading variant={loadingVariant} />
        </YStack>
      </YStack>
    );
  }

  return (
    <YStack flex={1} minH={0} bg="bg">
      <YStack width="100%" maxW={pageCanvasWidth(isWide)} flex={1} mx="auto">
        <ServiceDetailScreen
          serviceId={serviceId}
          variant={isWide ? "web" : "mobile"}
          onBack={() => router.back()}
        />
      </YStack>
    </YStack>
  );
}

export default function ServicePage() {
  return (
    <Suspense fallback={null}>
      <ServicePageContent />
    </Suspense>
  );
}
