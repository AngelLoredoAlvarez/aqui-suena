import { useResponsive } from "@aqui-suena/mobile/lib/use-responsive";
import { ServiceDetailScreen } from "@aqui-suena/ui";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { YStack } from "tamagui";

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default function ServiceScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isWide } = useResponsive();
  const params = useLocalSearchParams<{ id: string | string[] }>();
  const serviceId = first(params.id);

  return (
    <YStack flex={1} bg="bg" pb={insets.bottom}>
      <ServiceDetailScreen
        serviceId={serviceId}
        variant={isWide ? "web" : "mobile"}
        onBack={() => router.back()}
      />
    </YStack>
  );
}
