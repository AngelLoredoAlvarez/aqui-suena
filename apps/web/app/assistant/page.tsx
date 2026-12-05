"use client";

import { recordSupportLinkClick, sendSupportChat } from "@aqui-suena/api/client";
import {
  type ChatLink,
  LandingSidebar,
  PersistentPlayer,
  PlayerDockLayout,
  reportContentRoute,
  type SupportChatImage,
  SupportChatPanel,
  SupportChatScreen,
  useLocale,
  useSupportChat,
} from "@aqui-suena/ui";
import { useAdsCarousel } from "@aqui-suena/ui/ads-carousel";
import { prepareSupportImage } from "@aqui-suena/web/app/support-image";
import { supportLinkPath } from "@aqui-suena/web/app/support-routes";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useMedia, XStack, YStack } from "tamagui";

export default function AssistantPage() {
  const router = useRouter();
  const { dictionary, locale } = useLocale();
  const ads = useAdsCarousel();
  const media = useMedia();
  const isMobile = !media.md;
  const [mounted, setMounted] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const chat = useSupportChat({
    send: sendSupportChat,
    greeting: dictionary.assistantGreeting,
    locale,
  });

  useEffect(() => {
    setMounted(true);
  }, []);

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

    if (!isMobile && link.kind !== "product") {
      router.push("/");

      return;
    }

    router.push(supportLinkPath(link));
  };

  if (!mounted) {
    return <YStack flex={1} width="100%" minH="100vh" bg="bg" />;
  }

  return (
    <YStack flex={1} width="100%" minH="100vh" bg="bg">
      {isMobile ? (
        <YStack flex={1} width="100%" maxW={390} minH="100vh" mx="auto" pt={8} pb={16}>
          <SupportChatScreen
            onClose={() => router.push("/")}
            onOpenLink={openLink}
            pickImage={pickImage}
            chat={chat}
            onSelectBusiness={(businessId) =>
              router.push(`/business?id=${encodeURIComponent(businessId)}`)
            }
          />
        </YStack>
      ) : (
        <YStack flex={1} minH="100vh" bg="bg" pb={media.xl ? 12 : 16}>
          <PlayerDockLayout
            player={
              <YStack pt={12}>
                <PersistentPlayer />
              </YStack>
            }
          >
            <YStack
              width="100%"
              maxW={1440}
              flex={1}
              minH={0}
              mx="auto"
              px={media.xl ? 24 : 12}
              pt={media.xl ? 20 : 8}
            >
              <XStack flex={1} minH={0} gap={media.xl ? 20 : 16}>
                <LandingSidebar
                  items={ads.data ?? []}
                  width={380}
                  recentSearchStore={
                    typeof window === "undefined" ? undefined : window.localStorage
                  }
                  showLegalLinks={false}
                  onOpenReport={(businessId) =>
                    router.push(
                      businessId === null
                        ? "/report"
                        : reportContentRoute({ targetType: "business", targetId: businessId }),
                    )
                  }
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
