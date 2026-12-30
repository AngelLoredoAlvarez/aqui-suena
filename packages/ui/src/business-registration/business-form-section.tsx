import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import type { ReactNode } from "react";
import { YStack } from "tamagui";

export function BusinessFormSection({
  testID,
  title,
  contentGap = 10,
  children,
}: {
  testID: string;
  title: string;
  contentGap?: number;
  children: ReactNode;
}) {
  return (
    <YStack
      testID={testID}
      width="100%"
      gap={10}
      p={12}
      bg="surface"
      borderWidth={1}
      borderColor="borderColor"
      rounded={18}
    >
      <FittedText
        text={title}
        maxFontSize={15}
        minFontSize={11}
        color="text"
        fontWeight="700"
        fill={false}
      />
      <YStack width="100%" gap={contentGap}>
        {children}
      </YStack>
    </YStack>
  );
}
