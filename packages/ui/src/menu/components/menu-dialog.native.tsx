import { useLocale } from "@aqui-suena/ui/i18n";
import { LabsInfoCard } from "@aqui-suena/ui/menu/components/labs-info-card";
import { MenuContent, type MenuContentProps } from "@aqui-suena/ui/menu/components/menu-content";
import { useMenuScale } from "@aqui-suena/ui/menu/use-menu-scale";
import { Icon } from "@aqui-suena/ui/shared";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { Button, XStack, YStack } from "tamagui";

export type MenuDialogProps = MenuContentProps & {
  readonly onClose: () => void;
};

export function MenuDialog({ onClose, ...menuProps }: MenuDialogProps) {
  const { dictionary } = useLocale();
  const scale = useMenuScale();

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={{ flex: 1 }}>
        <Pressable
          testID="menu-dialog-backdrop"
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <YStack
          testID="menu-dialog-panel"
          role="dialog"
          aria-modal={true}
          aria-label={dictionary.menuTitle}
          position="absolute"
          t={12}
          r={12}
          width={400}
          gap={6}
          p={14}
          px={16}
          bg="surface"
          borderWidth={1}
          borderColor="borderColor"
          rounded={28}
          overflow="hidden"
        >
          <XStack justify="space-between" items="center" minH={44} gap={8}>
            <XStack flex={1} minW={0}>
              <FittedText
                testID="menu-dialog-title"
                text={dictionary.menuTitle}
                maxFontSize={Math.round(18 * scale)}
                minFontSize={Math.round(14 * scale)}
                color="text"
                fontWeight="700"
              />
            </XStack>
            <Button
              testID="menu-dialog-close"
              type="button"
              aria-label={dictionary.closeMenu}
              width={44}
              height={44}
              p={0}
              bg="transparent"
              items="center"
              justify="center"
              onPress={onClose}
            >
              <Icon name="x" size={22} tone="text" />
            </Button>
          </XStack>
          <LabsInfoCard variant="dialog" />
          <MenuContent {...menuProps} />
        </YStack>
      </View>
    </Modal>
  );
}
