"use client";

import { fetchFlyer } from "@aqui-suena/api/client";
import { pageCanvasWidth } from "@aqui-suena/config/breakpoints";
import {
  BusinessDetailLoading,
  BusinessDetailScreen,
  FlyerLightbox,
  reportContentRoute,
  useLocale,
} from "@aqui-suena/ui";
import { useResponsive } from "@aqui-suena/web/app/use-responsive";
import { useQuery } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Text, YStack } from "tamagui";

function BusinessPageContent() {
  const router = useRouter();
  const params = useSearchParams();
  const { dictionary } = useLocale();
  const { isWide, ready } = useResponsive();
  const businessId = params.get("id") ?? "";
  const flyerId = params.get("flyer");

  const flyer = useQuery({
    queryKey: ["flyer", flyerId],
    queryFn: () => fetchFlyer(flyerId ?? ""),
    enabled: flyerId !== null && flyerId.length > 0,
    retry: false,
  });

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
    const loadingVariant = isWide ? "web" : "mobile";

    return (
      <YStack flex={1} minH={0} bg="bg">
        <YStack width="100%" maxW={pageCanvasWidth(isWide)} flex={1} mx="auto">
          <BusinessDetailLoading variant={loadingVariant} />
        </YStack>
      </YStack>
    );
  }

  const flyerItem =
    flyer.data?.url != null
      ? {
          id: flyer.data.id,
          imageUrl: flyer.data.url,
          alt: dictionary.linkKindFlyer,
          name: dictionary.linkKindFlyer,
        }
      : null;

  return (
    <YStack flex={1} minH={0} bg="bg">
      <YStack width="100%" maxW={pageCanvasWidth(isWide)} flex={1} mx="auto">
        <BusinessDetailScreen
          businessId={businessId}
          variant={isWide ? "web" : "mobile"}
          onBack={() => router.back()}
          onOpenProduct={(productId) => router.push(`/product?id=${encodeURIComponent(productId)}`)}
          onOpenService={(serviceId) => router.push(`/service?id=${encodeURIComponent(serviceId)}`)}
          onOpenProducts={() =>
            router.push(`/business/products?id=${encodeURIComponent(businessId)}`)
          }
          onOpenServices={() =>
            router.push(`/business/services?id=${encodeURIComponent(businessId)}`)
          }
          onReport={() =>
            router.push(reportContentRoute({ targetType: "business", targetId: businessId }))
          }
        />
      </YStack>
      <FlyerLightbox
        item={flyerItem}
        onClose={() => router.replace(`/business?id=${encodeURIComponent(businessId)}`)}
      />
    </YStack>
  );
}

export default function BusinessPage() {
  return (
    <Suspense fallback={null}>
      <BusinessPageContent />
    </Suspense>
  );
}
