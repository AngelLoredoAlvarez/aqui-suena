import { BusinessProductsScreen } from "@aqui-suena/ui";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { YStack } from "tamagui";

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default function BusinessProductsRoute() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id: string | string[] }>();
  const businessId = first(params.id);

  return (
    <YStack flex={1} bg="bg" pt={insets.top} pb={insets.bottom}>
      <BusinessProductsScreen
        businessId={businessId}
        onBack={() => router.back()}
        onOpenProduct={(productId) => router.push(`/product/${encodeURIComponent(productId)}`)}
      />
    </YStack>
  );
}
