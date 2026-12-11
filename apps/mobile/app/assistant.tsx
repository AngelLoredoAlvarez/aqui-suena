import {
  fetchSupportHistory,
  recordSupportLinkClick,
  sendSupportChat,
} from "@aqui-suena/api/client";
import { CANVAS_WIDE } from "@aqui-suena/config/breakpoints";
import { supportCredentialStore } from "@aqui-suena/mobile/lib/support-credentials";
import { pickSupportImage } from "@aqui-suena/mobile/lib/support-image";
import { supportLinkRoute } from "@aqui-suena/mobile/lib/support-routes";
import { useKeyboardVisible } from "@aqui-suena/mobile/lib/use-keyboard-visible";
import { useResponsive } from "@aqui-suena/mobile/lib/use-responsive";
import {
  type ChatLink,
  LandingSidebar,
  PersistentPlayer,
  PlayerDockLayout,
  SupportChatPanel,
  SupportChatScreen,
  useLocale,
  useSupportChat,
} from "@aqui-suena/ui";
import { useAdsCarousel } from "@aqui-suena/ui/ads-carousel";
import { mobileScreenTopPadding } from "@aqui-suena/ui/shared/utils/mobile-screen-top-padding";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { KeyboardAvoidingView, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { XStack, YStack } from "tamagui";

const deviceStore = AsyncStorage;

type SupportChatController = ReturnType<typeof useSupportChat>;

export default function AssistantScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isCompact, isDesktop } = useResponsive();
  const keyboardVisible = useKeyboardVisible();
  const { dictionary, locale } = useLocale();
  const chat = useSupportChat({
    send: sendSupportChat,
    greeting: dictionary.assistantGreeting,
    locale,
    credentials: supportCredentialStore,
    loadHistory: fetchSupportHistory,
  });

  const openLink = (link: ChatLink): void => {
    void recordSupportLinkClick({
      businessId: link.businessId,
      channel: link.channel,
      ...(link.mediaId === undefined ? {} : { mediaId: link.mediaId }),
    }).catch(() => {});

    router.push(supportLinkRoute(link));
  };

  const selectBusiness = (businessId: string): void => {
    router.push(`/business/${encodeURIComponent(businessId)}`);
  };

  return (
    <KeyboardAvoidingView
      behavior="padding"
      enabled={Platform.OS !== "web"}
      keyboardVerticalOffset={0}
      style={{ flex: 1 }}
      testID="assistant-keyboard-avoiding"
    >
      <YStack
        flex={1}
        minH={0}
        bg="bg"
        pt={mobileScreenTopPadding(insets.top, false)}
        pb={keyboardVisible ? 0 : insets.bottom + 16}
      >
        {isCompact ? (
          <SupportChatScreen
            onClose={() => router.back()}
            onOpenLink={openLink}
            pickImage={pickSupportImage}
            chat={chat}
            onSelectBusiness={selectBusiness}
          />
        ) : (
          <TabletAssistant
            chat={chat}
            isDesktop={isDesktop}
            onClose={() => router.back()}
            onOpenLink={openLink}
            onSelectBusiness={selectBusiness}
          />
        )}
      </YStack>
    </KeyboardAvoidingView>
  );
}

function TabletAssistant({
  chat,
  isDesktop,
  onClose,
  onOpenLink,
  onSelectBusiness,
}: {
  readonly chat: SupportChatController;
  readonly isDesktop: boolean;
  readonly onClose: () => void;
  readonly onOpenLink: (link: ChatLink) => void;
  readonly onSelectBusiness: (businessId: string) => void;
}) {
  const ads = useAdsCarousel();

  return (
    <PlayerDockLayout player={<PersistentPlayer />}>
      <YStack width="100%" maxW={CANVAS_WIDE} flex={1} minH={0} mx="auto" px={16} pt={8}>
        <XStack flex={1} minH={0} gap={16}>
          <LandingSidebar
            items={ads.data ?? []}
            width={isDesktop ? 380 : 300}
            recentSearchStore={deviceStore}
            onSelectBusiness={onSelectBusiness}
            loading={ads.isPending}
          />
          <YStack flex={1} minW={0} minH={0}>
            <SupportChatPanel
              onClose={onClose}
              onOpenLink={onOpenLink}
              pickImage={pickSupportImage}
              chat={chat}
            />
          </YStack>
        </XStack>
      </YStack>
    </PlayerDockLayout>
  );
}
