"use client";

import { CANVAS_PHONE } from "@aqui-suena/config/breakpoints";
import { BusinessServicesLoading, BusinessServicesScreen, useLocale } from "@aqui-suena/ui";
import { useResponsive } from "@aqui-suena/web/app/use-responsive";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { Text, YStack } from "tamagui";

function BusinessServicesPageSkeleton() {
  return (
    <YStack flex={1} minH={0} bg="bg">
      <YStack width="100%" maxW={CANVAS_PHONE} flex={1} mx="auto">
        <BusinessServicesLoading />
      </YStack>
    </YStack>
  );
}

function BusinessServicesPageContent() {
  const router = useRouter();
  const params = useSearchParams();
  const { dictionary } = useLocale();
  const { isWide, ready } = useResponsive();
  const businessId = params.get("id") ?? "";

  useEffect(() => {
    if (isWide && businessId.length > 0) {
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

  if (!ready) {
    return <BusinessServicesPageSkeleton />;
  }

  if (isWide) {
    return <YStack flex={1} minH={0} bg="bg" />;
  }

  return (
    <YStack flex={1} minH={0} bg="bg">
      <YStack width="100%" maxW={CANVAS_PHONE} flex={1} mx="auto">
        <BusinessServicesScreen
          businessId={businessId}
          onOpenService={(serviceId) => router.push(`/service?id=${encodeURIComponent(serviceId)}`)}
        />
      </YStack>
    </YStack>
  );
}

export default function BusinessServicesPage() {
  return (
    <Suspense fallback={<BusinessServicesPageSkeleton />}>
      <BusinessServicesPageContent />
    </Suspense>
  );
}
