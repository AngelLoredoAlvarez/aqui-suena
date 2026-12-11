import { playerCardPositionAtom } from "@aqui-suena/ui/state";
import { useAtom } from "jotai";
import type { ReactNode } from "react";
import { YStack } from "tamagui";

export function PlayerDockLayout({
  children,
  player,
  spacing = 12,
}: {
  children: ReactNode;
  player: ReactNode;
  spacing?: number;
}) {
  const [position] = useAtom(playerCardPositionAtom);

  return (
    <YStack flex={1} minH={0} flexDirection={position === "top" ? "column-reverse" : "column"}>
      {children}
      <YStack
        width="100%"
        mt={position === "bottom" ? spacing : 0}
        mb={position === "top" ? spacing : 0}
      >
        {player}
      </YStack>
    </YStack>
  );
}
