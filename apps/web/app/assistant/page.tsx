"use client";

import {
  fetchSupportHistory,
  recordSupportLinkClick,
  sendSupportChat,
} from "@aqui-suena/api/client/support-chat";
import { CANVAS_PHONE, CANVAS_WIDE } from "@aqui-suena/config/breakpoints";
import {
  type ChatLink,
  createSyncSupportCredentialStore,
  LandingSidebar,
  PersistentPlayer,
  PlayerDockLayout,
  type SupportChatImage,
  SupportChatPanel,
  SupportChatScreen,
  useLocale,
  useSupportChat,
} from "@aqui-suena/ui";
import { useAdsCarousel } from "@aqui-suena/ui/ads-carousel";
import { AssistantRouteSkeleton } from "@aqui-suena/web/app/route-skeletons";
import { prepareSupportImage } from "@aqui-suena/web/app/support-image";
import { supportLinkPath } from "@aqui-suena/web/app/support-routes";
import { useResponsive } from "@aqui-suena/web/app/use-responsive";
import { useRouter } from "next/navigation";
import { useCallback, useRef } from "react";
import { XStack, YStack } from "tamagui";

export default function AssistantPage() {
  const router = useRouter();
  const { dictionary, locale } = useLocale();
  const ads = useAdsCarousel();
  const { ready, isCompact, isDesktop } = useResponsive();
  const fileInput = useRef<HTMLInputElement>(null);

  // Recreated per render on purpose: during the static prerender `window` is
  // absent, and the client render must hand the hook a store backed by
  // localStorage. The hook keeps it in a ref and restores once.
  const credentials = createSyncSupportCredentialStore(
    typeof window === "undefined" ? undefined : window.localStorage,
  );

  const chat = useSupportChat({
    send: sendSupportChat,
    greeting: dictionary.assistantGreeting,
    locale,
    credentials,
    loadHistory: fetchSupportHistory,
  });

  const pickImage = useCallback((): Promise<SupportChatImage | null> => {
    return new Promise((resolve, reject) => {
      const input = fileInput.current;

      if (input === null) {
        resolve(null);
        return;
      }

      const handleChange = (): void => {
        input.removeEventListener("change", handleChange);
        const file = input.files?.[0] ?? null;
        input.value = "";

        if (file === null) {
          resolve(null);
          return;
        }

        prepareSupportImage(file).then(resolve).catch(reject);
      };

      input.addEventListener("change", handleChange);
      input.click();
    });
  }, []);

  const openLink = (link: ChatLink): void => {
    void recordSupportLinkClick({
      businessId: link.businessId,
      channel: link.channel,
      ...(link.mediaId === undefined ? {} : { mediaId: link.mediaId }),
    }).catch(() => {});

    router.push(supportLinkPath(link));
  };

  if (!ready) {
    return <AssistantRouteSkeleton />;
  }

  return (
    <YStack flex={1} width="100%" minH={0} bg="bg">
      {isCompact ? (
        <YStack flex={1} width="100%" maxW={CANVAS_PHONE} minH={0} mx="auto" pb={16}>
          <SupportChatScreen
            onClose={() => router.push("/")}
            onOpenLink={openLink}
            pickImage={pickImage}
            chat={chat}
            contentTopPadding={8}
            onSelectBusiness={(businessId) =>
              router.push(`/business?id=${encodeURIComponent(businessId)}`)
            }
          />
        </YStack>
      ) : (
        <YStack flex={1} minH={0} bg="bg" pb={isDesktop ? 12 : 16}>
          <PlayerDockLayout contentTopPadding={isDesktop ? 20 : 8} player={<PersistentPlayer />}>
            <YStack
              width="100%"
              maxW={CANVAS_WIDE}
              flex={1}
              minH={0}
              mx="auto"
              px={isDesktop ? 24 : 12}
            >
              <XStack flex={1} minH={0} gap={isDesktop ? 20 : 16}>
                <LandingSidebar
                  items={ads.data ?? []}
                  width={isDesktop ? 380 : 300}
                  recentSearchStore={
                    typeof window === "undefined" ? undefined : window.localStorage
                  }
                  onSelectBusiness={(businessId) =>
                    router.push(`/business?id=${encodeURIComponent(businessId)}`)
                  }
                  loading={ads.isPending}
                />
                <YStack flex={1} minW={0} minH={0}>
                  <SupportChatPanel
                    onClose={() => router.push("/")}
                    onOpenLink={openLink}
                    pickImage={pickImage}
                    chat={chat}
                  />
                </YStack>
              </XStack>
            </YStack>
          </PlayerDockLayout>
        </YStack>
      )}
      <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" hidden />
    </YStack>
  );
}
