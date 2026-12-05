"use client";

import { fetchFlyer } from "@aqui-suena/api/client";
import { BusinessDetailScreen, FlyerLightbox, reportContentRoute, useLocale } from "@aqui-suena/ui";
import { useViewportAtLeast } from "@aqui-suena/web/app/use-viewport-at-least";
import { useQuery } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Text, YStack } from "tamagui";

function BusinessPageContent() {
  const router = useRouter();
  const params = useSearchParams();
  const { dictionary } = useLocale();
  const isBlocked = useViewportAtLeast(768);
  const [mounted, setMounted] = useState(false);
  const businessId = params.get("id") ?? "";
  const flyerId = params.get("flyer");

  const flyer = useQuery({
    queryKey: ["flyer", flyerId],
    queryFn: () => fetchFlyer(flyerId ?? ""),
    enabled: flyerId !== null && flyerId.length > 0,
    retry: false,
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && isBlocked === true) {
      router.replace("/");
    }
  }, [isBlocked, mounted, router]);

  if (businessId.length === 0) {
    return (
      <YStack flex={1} minH="100vh" bg="bg" items="center" justify="center" p={24}>
        <Text color="error" fontSize={14}>
          {dictionary.businessNotFound}
        </Text>
      </YStack>
    );
  }

  if (!mounted || isBlocked === null || isBlocked) {
    return <YStack flex={1} minH="100vh" bg="bg" />;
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
    <YStack flex={1} minH="100vh" bg="bg">
      <YStack width="100%" maxW={390} flex={1} mx="auto">
        <BusinessDetailScreen
          businessId={businessId}
          variant="mobile"
          onBack={() => router.back()}
          onOpenProduct={(productId) => router.push(`/product?id=${encodeURIComponent(productId)}`)}
          onOpenProducts={() =>
            router.push(`/business/products?id=${encodeURIComponent(businessId)}`)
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
