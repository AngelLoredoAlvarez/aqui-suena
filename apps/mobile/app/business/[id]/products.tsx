import { BusinessProductsScreen } from "@aqui-suena/ui";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect } from "react";
import { useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { YStack } from "tamagui";

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default function BusinessProductsRoute() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const params = useLocalSearchParams<{ id: string | string[] }>();
  const businessId = first(params.id);
  const isWide = width >= 768;

  useEffect(() => {
    if (isWide && businessId.length > 0) {
      router.replace(`/business/${encodeURIComponent(businessId)}`);
    }
  }, [businessId, isWide, router]);

  return (
    <YStack flex={1} bg="bg" pt={isWide ? 0 : insets.top} pb={insets.bottom}>
      <BusinessProductsScreen
        businessId={businessId}
        onBack={() => router.back()}
        onOpenProduct={(productId) => router.push(`/product/${encodeURIComponent(productId)}`)}
      />
    </YStack>
  );
}
