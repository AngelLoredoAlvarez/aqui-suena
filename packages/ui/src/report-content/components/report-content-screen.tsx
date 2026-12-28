import type { ContentReportInput } from "@aqui-suena/api/client/reports";
import { useLocale } from "@aqui-suena/ui/i18n";
import { PersistentPlayer } from "@aqui-suena/ui/player-landing/components/persistent-player";
import { PlayerDockLayout } from "@aqui-suena/ui/player-landing/components/player-dock-layout";
import { BackButton } from "@aqui-suena/ui/shared/back-button";
import { ScrollbarThumb } from "@aqui-suena/ui/shared/scrollbar/scrollbar-thumb";
import { useHoverScrollbar } from "@aqui-suena/ui/shared/scrollbar/use-hover-scrollbar";
import { useNativeScrollbar } from "@aqui-suena/ui/shared/scrollbar/use-native-scrollbar";
import { useRef, useState } from "react";
import {
  Button,
  type GetRef,
  isWeb,
  ScrollView,
  type TamaguiElement,
  Text,
  useMedia,
  XStack,
  YStack,
} from "tamagui";

export type ReportContentVariant = "web" | "mobile";

export type ReportContentTarget = Pick<ContentReportInput, "targetType" | "targetId">;

export type ReportContentScreenProps = {
  variant: ReportContentVariant;
  target: ReportContentTarget | null;
  onBack: () => void;
  onSubmit: (input: ContentReportInput) => Promise<{ recorded: boolean }>;
  onSubmitted?: () => void;
};

export function ReportContentScreen({
  variant,
  target,
  onBack,
  onSubmit,
  onSubmitted,
}: ReportContentScreenProps) {
  const { dictionary } = useLocale();
  const media = useMedia();
  const isCompact = variant === "mobile";
  const bottomPadding = media.xl ? 12 : 16;
  const [reason, setReason] = useState<ContentReportInput["reason"]>("illegal");
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);

  const scrollRef = useRef<GetRef<typeof ScrollView>>(null);

  const scrollHoverRef = useRef<TamaguiElement>(null);

  const webScrollbar = useHoverScrollbar({
    scrollRef,
    hoverRef: scrollHoverRef,
    orientation: "vertical",
    enabled: isWeb,
  });

  const nativeScrollbar = useNativeScrollbar({ enabled: !isWeb });

  const scrollbar = isWeb ? webScrollbar : nativeScrollbar;

  const reasons: { value: ContentReportInput["reason"]; label: string }[] = [
    { value: "illegal", label: dictionary.reportReasonIllegal },
    { value: "unauthorized", label: dictionary.reportReasonUnauthorized },
    { value: "sexual_violence", label: dictionary.reportReasonSexualViolence },
    { value: "impersonation", label: dictionary.reportReasonImpersonation },
    { value: "other", label: dictionary.reportReasonOther },
  ];

  const canSubmit = target !== null && !sending;

  const submit = async (): Promise<void> => {
    if (target === null || sending) {
      return;
    }

    setSending(true);
    setFailed(false);

    try {
      await onSubmit({ ...target, reason });
      onSubmitted?.();
    } catch {
      setFailed(true);
    } finally {
      setSending(false);
    }
  };

  return (
    <YStack flex={1} minH={0} bg="bg" pb={bottomPadding}>
      <PlayerDockLayout contentTopPadding={8} player={<PersistentPlayer />}>
        <YStack testID="report-content" flex={1} minH={0}>
          {isCompact ? null : (
            <XStack height={56} px={12} gap={10} items="center" shrink={0}>
              <BackButton testID="report-content-back" label={dictionary.back} onPress={onBack} />
              <Text flex={1} color="text" fontWeight="700" fontSize={18} numberOfLines={1}>
                {dictionary.reportContent}
              </Text>
            </XStack>
          )}

          <YStack ref={scrollHoverRef} position="relative" flex={1} minH={0} mb={12}>
            <ScrollView
              ref={scrollRef}
              testID="report-content-scroll"
              flex={1}
              minH={0}
              showsVerticalScrollIndicator={false}
              {...(isWeb ? {} : nativeScrollbar.handlers)}
            >
              <YStack
                testID="report-content-body"
                gap={10}
                px={isCompact ? 16 : 24}
                width="100%"
                maxW={isCompact ? undefined : 640}
                mx={isCompact ? undefined : "auto"}
              >
                {isCompact ? (
                  <Text
                    testID="report-content-title"
                    color="text"
                    fontWeight="700"
                    fontSize={18}
                    style={{ textAlign: "left" }}
                  >
                    {dictionary.reportContent}
                  </Text>
                ) : null}

                <YStack
                  gap={6}
                  py={14}
                  px={16}
                  bg="surface"
                  borderWidth={1}
                  borderColor="borderColor"
                  rounded={24}
                >
                  <Text color="text" fontWeight="700" fontSize={14}>
                    {dictionary.reportQuestion}
                  </Text>
                  <Text color="muted" fontSize={13}>
                    {dictionary.reportIntro}
                  </Text>
                </YStack>

                {reasons.map((entry) => {
                  const selected = entry.value === reason;

                  return (
                    <Button
                      key={entry.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onPress={() => setReason(entry.value)}
                      minH={52}
                      px={14}
                      py={12}
                      gap={12}
                      justify="flex-start"
                      bg="surface"
                      borderWidth={1}
                      borderColor={selected ? "accent" : "borderColor"}
                      rounded={18}
                    >
                      <YStack
                        width={22}
                        height={22}
                        shrink={0}
                        rounded={999}
                        borderWidth={2}
                        borderColor={selected ? "accent" : "borderColor"}
                        items="center"
                        justify="center"
                      >
                        {selected ? (
                          <YStack width={10} height={10} rounded={999} bg="accent" />
                        ) : null}
                      </YStack>
                      <Text flex={1} color="text" fontSize={14} style={{ textAlign: "left" }}>
                        {entry.label}
                      </Text>
                    </Button>
                  );
                })}

                {failed ? (
                  <Text role="alert" color="error" fontSize={13}>
                    {dictionary.reportError}
                  </Text>
                ) : null}
              </YStack>
            </ScrollView>
            <ScrollbarThumb
              testID="report-content-scroll-thumb"
              orientation="vertical"
              geometry={scrollbar.geometry}
              visible={scrollbar.visible}
              dragging={scrollbar.dragging}
              thumbRef={scrollbar.thumbRef}
            />
          </YStack>

          <YStack
            testID="report-content-actions"
            gap={8}
            px={isCompact ? 16 : 24}
            width="100%"
            maxW={isCompact ? undefined : 640}
            mx={isCompact ? undefined : "auto"}
            shrink={0}
          >
            <Button
              testID="report-content-submit"
              type="button"
              disabled={!canSubmit}
              onPress={() => void submit()}
              minH={48}
              bg="accent"
              rounded={999}
              opacity={canSubmit ? 1 : 0.5}
            >
              <Text color="onAccent" fontWeight="700" fontSize={14}>
                {sending ? dictionary.reportSending : dictionary.reportSubmit}
              </Text>
            </Button>
            <Button
              testID="report-content-cancel"
              type="button"
              onPress={onBack}
              minH={48}
              bg="surface2"
              rounded={999}
            >
              <Text color="text" fontWeight="700" fontSize={14}>
                {dictionary.reportCancel}
              </Text>
            </Button>
          </YStack>
        </YStack>
      </PlayerDockLayout>
    </YStack>
  );
}
