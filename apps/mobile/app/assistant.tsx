import { recordSupportLinkClick } from "@aqui-suena/api/client";
import { supportCredentialStore } from "@aqui-suena/mobile/lib/support-credentials";
import { pickSupportImage } from "@aqui-suena/mobile/lib/support-image";
import { supportLinkRoute } from "@aqui-suena/mobile/lib/support-routes";
import { type ChatLink, SupportChatScreen } from "@aqui-suena/ui";
import { mobileScreenTopPadding } from "@aqui-suena/ui/shared/utils/mobile-screen-top-padding";
import { useRouter } from "expo-router";
import { useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { YStack } from "tamagui";

export default function AssistantScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isMobile = width < 768;

  const openLink = (link: ChatLink): void => {
    void recordSupportLinkClick({
      businessId: link.businessId,
      channel: link.channel,
      ...(link.mediaId === undefined ? {} : { mediaId: link.mediaId }),
    }).catch(() => {});

    router.push(supportLinkRoute(link));
  };

  return (
    <YStack
      flex={1}
      bg="bg"
      pt={mobileScreenTopPadding(insets.top, isMobile)}
      pb={insets.bottom + 16}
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
  );
}
