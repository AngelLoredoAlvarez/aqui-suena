import { useLocale } from "@aqui-suena/ui/i18n";
import { LabsInfoCard } from "@aqui-suena/ui/menu/components/labs-info-card";
import { MenuContent, type MenuContentProps } from "@aqui-suena/ui/menu/components/menu-content";
import { useMenuScale } from "@aqui-suena/ui/menu/use-menu-scale";
import { PersistentPlayer } from "@aqui-suena/ui/player-landing/components/persistent-player";
import { PlayerDockLayout } from "@aqui-suena/ui/player-landing/components/player-dock-layout";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { useMedia, XStack, YStack } from "tamagui";

export type MenuScreenProps = MenuContentProps;

export function MenuScreen(props: MenuScreenProps) {
  const { dictionary } = useLocale();
  const media = useMedia();
  const scale = useMenuScale();

  return (
    <YStack flex={1} minH={0} bg="bg" pb={16}>
      <PlayerDockLayout headerGap={media.md ? 12 : 0} player={<PersistentPlayer />}>
        <YStack flex={1} minH={0} px={12} items="center" justify="center" gap={10}>
          <LabsInfoCard />
          <YStack
            testID="menu-screen"
            width="100%"
            maxW={366}
            gap={8}
            pt={10}
            px={16}
            pb={12}
            bg="surface"
            borderWidth={1}
            borderColor="borderColor"
            rounded={28}
            overflow="hidden"
          >
            <YStack width={40} height={5} shrink={0} self="center" bg="borderColor" rounded={9} />
            <XStack minW={0}>
              <FittedText
                testID="menu-screen-title"
                text={dictionary.menuTitle}
                maxFontSize={Math.round(18 * scale)}
                minFontSize={Math.round(14 * scale)}
                color="text"
                fontWeight="700"
              />
            </XStack>
            <MenuContent {...props} />
          </YStack>
        </YStack>
      </PlayerDockLayout>
    </YStack>
  );
}
