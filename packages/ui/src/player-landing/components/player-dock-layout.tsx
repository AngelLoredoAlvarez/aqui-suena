import { playerCardPositionAtom } from "@aqui-suena/ui/state";
import { useAtom } from "jotai";
import type { ReactNode } from "react";
import { YStack } from "tamagui";

export function PlayerDockLayout({
  children,
  player,
  spacing = 12,
  headerGap = 12,
  contentTopPadding = 0,
}: {
  children: ReactNode;
  player: ReactNode;
  spacing?: number;
  headerGap?: number;
  contentTopPadding?: number;
}) {
  const [position] = useAtom(playerCardPositionAtom);
  const isTop = position === "top";

  return (
    <YStack
      flex={1}
      minH={0}
      flexDirection={isTop ? "column-reverse" : "column"}
      pt={isTop ? headerGap : contentTopPadding}
    >
      {children}
      <YStack width="100%" mt={isTop ? 0 : spacing} mb={isTop ? spacing : 0}>
        {player}
      </YStack>
    </YStack>
  );
}
