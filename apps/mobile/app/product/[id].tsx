import { ProductDetailScreen } from "@aqui-suena/ui";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { YStack } from "tamagui";

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default function ProductScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const params = useLocalSearchParams<{ id: string | string[] }>();
  const productId = first(params.id);
  const isWide = width >= 768;

  return (
    <YStack flex={1} bg="bg" pt={isWide ? 0 : insets.top} pb={insets.bottom}>
      <ProductDetailScreen
        productId={productId}
        variant={isWide ? "web" : "mobile"}
        onBack={() => router.back()}
      />
    </YStack>
  );
}
