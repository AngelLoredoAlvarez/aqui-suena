import { recordSupportLinkClick } from "@aqui-suena/api/client";
import { pickSupportImage } from "@aqui-suena/mobile/lib/support-image";
import { supportLinkRoute } from "@aqui-suena/mobile/lib/support-routes";
import { type ChatLink, SupportChatScreen } from "@aqui-suena/ui";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { YStack } from "tamagui";

export default function AssistantScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const openLink = (link: ChatLink): void => {
    void recordSupportLinkClick({
      businessId: link.businessId,
      channel: link.channel,
      ...(link.mediaId === undefined ? {} : { mediaId: link.mediaId }),
    }).catch(() => {});

    router.push(supportLinkRoute(link));
  };

  return (
    <YStack flex={1} bg="bg" px={12} pt={insets.top + 8} pb={insets.bottom + 16}>
      <SupportChatScreen
        onClose={() => router.back()}
        onOpenLink={openLink}
        pickImage={pickSupportImage}
        onSelectBusiness={(businessId) =>
          router.push(`/business/${encodeURIComponent(businessId)}`)
        }
      />
    </YStack>
  );
}
