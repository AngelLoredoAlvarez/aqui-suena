import { playerCardPositionAtom } from "@aqui-suena/ui/state";
import { useAtom } from "jotai";
import type { ReactNode } from "react";
import { YStack } from "tamagui";

export function PlayerDockLayout({ children, player }: { children: ReactNode; player: ReactNode }) {
  const [position] = useAtom(playerCardPositionAtom);

  return (
    <YStack flex={1} minH={0} flexDirection={position === "top" ? "column-reverse" : "column"}>
      {children}
      <YStack width="100%" mt={position === "bottom" ? 12 : 0} mb={position === "top" ? 12 : 0}>
        {player}
      </YStack>
    </YStack>
  );
}
