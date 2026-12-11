import { MenuScreen } from "@aqui-suena/ui/menu";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { YStack } from "tamagui";

export default function MenuRoute() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <YStack flex={1} bg="bg" pb={insets.bottom}>
      <MenuScreen onReport={() => router.push("/report")} />
    </YStack>
  );
}
