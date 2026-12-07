import { recordSupportLinkClick } from "@aqui-suena/api/client";
import { supportCredentialStore } from "@aqui-suena/mobile/lib/support-credentials";
import { pickSupportImage } from "@aqui-suena/mobile/lib/support-image";
import { supportLinkRoute } from "@aqui-suena/mobile/lib/support-routes";
import { useKeyboardVisible } from "@aqui-suena/mobile/lib/use-keyboard-visible";
import { type ChatLink, SupportChatScreen } from "@aqui-suena/ui";
import { mobileScreenTopPadding } from "@aqui-suena/ui/shared/utils/mobile-screen-top-padding";
import { useRouter } from "expo-router";
import { KeyboardAvoidingView, Platform, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { YStack } from "tamagui";

export default function AssistantScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const keyboardVisible = useKeyboardVisible();

  const openLink = (link: ChatLink): void => {
    void recordSupportLinkClick({
      businessId: link.businessId,
      channel: link.channel,
      ...(link.mediaId === undefined ? {} : { mediaId: link.mediaId }),
    }).catch(() => {});

    router.push(supportLinkRoute(link));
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
        pt={mobileScreenTopPadding(insets.top, isMobile)}
        pb={keyboardVisible ? 0 : insets.bottom + 16}
      >
        <SupportChatScreen
          onClose={() => router.back()}
          onOpenLink={openLink}
          pickImage={pickSupportImage}
          credentials={supportCredentialStore}
          onSelectBusiness={(businessId) =>
            router.push(`/business/${encodeURIComponent(businessId)}`)
          }
        />
      </YStack>
    </KeyboardAvoidingView>
  );
}
