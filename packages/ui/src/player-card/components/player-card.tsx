import { CardDock } from "@aqui-suena/ui/player-card/components/card-dock";
import type { PlayerCardProps } from "@aqui-suena/ui/player-card/player-card.types";

export function PlayerCard(props: PlayerCardProps) {
  return <CardDock {...props} />;
}
