import { NativeBootSplash } from "@aqui-suena/mobile/components/native-boot-splash";
import { useResponsive } from "@aqui-suena/mobile/lib/use-responsive";
import { PlayerLanding } from "@aqui-suena/ui";
import { createMenuAuthActions, MenuDialog, useMenuController } from "@aqui-suena/ui/menu";
import type { PlayerCardPosition } from "@aqui-suena/ui/state";
import {
  loadPersistedPlayerCardPositionAsync,
  savePersistedPlayerCardPositionAsync,
} from "@aqui-suena/ui/state";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

const deviceStore = AsyncStorage;

export default function Index() {
  const router = useRouter();
  const { isWide } = useResponsive();
  const [booted, setBooted] = useState(false);
  const [initialPosition, setInitialPosition] = useState<PlayerCardPosition | undefined>(undefined);

  const menu = useMenuController({
    isOverlay: isWide,
    pathname: "/",
    onNavigate: (path) => router.push(path),
  });

  const menuAuth = createMenuAuthActions({
    push: (path) => router.push(path),
    close: menu.close,
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      setBooted(true);
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    let active = true;
    const restore = async () => {
      try {
        const persisted = await loadPersistedPlayerCardPositionAsync(deviceStore);
        if (active && persisted) {
          setInitialPosition(persisted);
        }
      } catch {
        // Keep the default: storage errors must never break boot.
      }
    };
    void restore();
    return () => {
      active = false;
    };
  }, []);

  const handlePositionChange = useCallback((next: PlayerCardPosition) => {
    void savePersistedPlayerCardPositionAsync(deviceStore, next);
  }, []);

  const handleSelectBusiness = useCallback(
    (businessId: string) => {
      router.push(`/business/${encodeURIComponent(businessId)}`);
    },
    [router],
  );

  return (
    <View style={styles.root}>
      <PlayerLanding
        onPositionChange={handlePositionChange}
        initialPosition={initialPosition}
        recentSearchStore={deviceStore}
        onOpenSearch={() => router.push("/search")}
        onOpenAssistant={() => router.push("/assistant")}
        onOpenMenu={menu.toggle}
        onSelectBusiness={handleSelectBusiness}
      />
      {isWide && menu.open ? (
        <MenuDialog
          onClose={menu.close}
          onCreateAccount={menuAuth.onCreateAccount}
          onLogin={menuAuth.onLogin}
          onReport={() => {
            menu.close();
            router.push("/report");
          }}
        />
      ) : null}
      {!booted ? (
        <View style={styles.splash}>
          <NativeBootSplash />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#0F1720",
  },
  splash: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 10,
  },
});
