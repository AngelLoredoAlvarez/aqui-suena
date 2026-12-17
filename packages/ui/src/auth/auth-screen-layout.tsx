import type { AuthVariant } from "@aqui-suena/ui/auth/types";
import { FittedLabel } from "@aqui-suena/ui/shared/fitted-label";
import type { ReactNode } from "react";
import { YStack } from "tamagui";

function titleFontSize(variant: AuthVariant): number {
  if (variant === "mobile") {
    return 22;
  }

  return variant === "web" ? 26 : 24;
}

function defaultCardWidth(variant: AuthVariant): number {
  return variant === "web" ? 480 : 460;
}

function pageHorizontalPadding(variant: AuthVariant): number {
  if (variant === "mobile") {
    return 16;
  }

  return variant === "web" ? 24 : 12;
}

function cardPadding(variant: AuthVariant): number {
  return variant === "web" ? 28 : 20;
}

export function AuthScreenLayout({
  variant,
  title,
  titleAlign = "left",
  cardWidth,
  children,
  testID,
}: {
  variant: AuthVariant;
  title?: string;
  titleAlign?: "left" | "center" | "right";
  cardWidth?: number;
  children: ReactNode;
  testID?: string;
}) {
  const isMobile = variant === "mobile";

  return (
    <YStack
      testID={testID}
      data-variant={variant}
      width="100%"
      grow={1}
      items="center"
      px={pageHorizontalPadding(variant)}
      pt={isMobile ? 8 : 16}
      pb={isMobile ? 8 : 16}
    >
      <YStack
        width={isMobile ? "100%" : (cardWidth ?? defaultCardWidth(variant))}
        maxW="100%"
        my="auto"
        gap={isMobile ? 10 : 12}
        bg={isMobile ? undefined : "surface"}
        borderWidth={isMobile ? 0 : 1}
        borderColor="borderColor"
        rounded={isMobile ? 0 : 28}
        p={isMobile ? 0 : cardPadding(variant)}
      >
        {title === undefined ? null : (
          <FittedLabel
            text={title}
            color="text"
            fontWeight="700"
            maxFontSize={titleFontSize(variant)}
            minFontSize={16}
            textAlign={titleAlign}
          />
        )}
        {children}
      </YStack>
    </YStack>
  );
}
