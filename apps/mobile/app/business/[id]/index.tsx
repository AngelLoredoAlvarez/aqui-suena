import { fetchFlyer } from "@aqui-suena/api/client/directory";
import { useResponsive } from "@aqui-suena/mobile/lib/use-responsive";
import { BusinessDetailScreen, FlyerLightbox, reportContentRoute, useLocale } from "@aqui-suena/ui";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { YStack } from "tamagui";

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default function BusinessScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { dictionary } = useLocale();
  const { isWide } = useResponsive();
  const params = useLocalSearchParams<{ id: string | string[]; flyer?: string | string[] }>();
  const businessId = first(params.id);
  const flyerId = first(params.flyer);
  const variant = isWide ? "web" : "mobile";

  const flyer = useQuery({
    queryKey: ["flyer", flyerId],
    queryFn: () => fetchFlyer(flyerId),
    enabled: flyerId.length > 0,
    retry: false,
  });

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
    <YStack flex={1} bg="bg" pb={insets.bottom}>
      <BusinessDetailScreen
        businessId={businessId}
        variant={variant}
        onBack={() => router.back()}
        onOpenProduct={(productId) => router.push(`/product/${encodeURIComponent(productId)}`)}
        onOpenService={(serviceId) => router.push(`/service/${encodeURIComponent(serviceId)}`)}
        onOpenProducts={() => router.push(`/business/${encodeURIComponent(businessId)}/products`)}
        onOpenServices={() => router.push(`/business/${encodeURIComponent(businessId)}/services`)}
        onReport={() =>
          router.push(reportContentRoute({ targetType: "business", targetId: businessId }))
        }
      />
      <FlyerLightbox
        item={flyerItem}
        onClose={() => router.replace(`/business/${encodeURIComponent(businessId)}`)}
      />
    </YStack>
  );
}
