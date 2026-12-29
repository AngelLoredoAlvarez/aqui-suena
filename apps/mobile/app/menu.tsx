import { MenuScreen, useMenuAuthActions } from "@aqui-suena/ui/menu";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { YStack } from "tamagui";

export default function MenuRoute() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const menuAuth = useMenuAuthActions({ push: (path) => router.push(path) });

  return (
    <YStack flex={1} bg="bg" pb={insets.bottom}>
      <MenuScreen
        authenticated={menuAuth.authenticated}
        onCreateAccount={menuAuth.onCreateAccount}
        onLogin={menuAuth.onLogin}
        onMyBusinesses={menuAuth.onMyBusinesses}
        onSignOut={menuAuth.onSignOut}
        onReport={() => router.push("/report")}
      />
    </YStack>
  );
}
