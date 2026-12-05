import { defaultStationId } from "@aqui-suena/config";
import { noopTrayBridge, type TrayBridge } from "@aqui-suena/player";
import { useOptionalPlayback } from "@aqui-suena/ui/playback";
import { StationPlayer } from "@aqui-suena/ui/player-landing/components/station-player";
import { useListenerStatus } from "@aqui-suena/ui/player-landing/hooks/use-listener-status";
import { selectListenerStatus } from "@aqui-suena/ui/player-landing/utils/select-listener-status";
import { channelById } from "@aqui-suena/ui/player-landing/utils/test-channels";
import { selectedStationIdAtom } from "@aqui-suena/ui/state";
import { useAtom } from "jotai";

export function PersistentPlayer({
  trayBridge = noopTrayBridge,
}: {
  trayBridge?: TrayBridge;
} = {}) {
  const playback = useOptionalPlayback();

  if (playback === null) {
    return null;
  }

  return <PersistentPlayerContent trayBridge={trayBridge} />;
}

function PersistentPlayerContent({ trayBridge }: { trayBridge: TrayBridge }) {
  const [selectedStationId, setSelectedStationId] = useAtom(selectedStationIdAtom);
  const listenerQuery = useListenerStatus(defaultStationId);
  const listenerState = selectListenerStatus(listenerQuery);
  const channel = channelById(selectedStationId);

  return (
    <StationPlayer
      channel={channel}
      stationName={channel.name}
      listeners={listenerState.status === "success" ? listenerState.data.listeners : null}
      onSelectStation={setSelectedStationId}
      trayBridge={trayBridge}
    />
  );
}
