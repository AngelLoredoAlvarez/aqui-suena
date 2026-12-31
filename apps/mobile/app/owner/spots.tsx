import { AuthRouteShell } from "@aqui-suena/mobile/components/auth-route-shell";
import { pickSpotAudio } from "@aqui-suena/mobile/lib/spot-media";
import { useAuthSession } from "@aqui-suena/ui/auth";
import { authRoutes } from "@aqui-suena/ui/auth/routes";
import type { AuthVariant } from "@aqui-suena/ui/auth/types";
import { businessRegistrationRoutes } from "@aqui-suena/ui/business-registration/routes";
import { ownerRoutes } from "@aqui-suena/ui/owner/routes";
import { SpotUploadScreen } from "@aqui-suena/ui/spots/spot-upload-screen";
import { useSpotStatus } from "@aqui-suena/ui/spots/use-spot-status";
import { useSpotUploadSession } from "@aqui-suena/ui/spots/use-spot-upload-session";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { useRouter } from "expo-router";
import { type ReactNode, useCallback, useEffect } from "react";

export default function OwnerSpotsRoute() {
  const router = useRouter();
  const { status } = useAuthSession();
  const authenticated = status === "authenticated";
  const statusQuery = useSpotStatus(authenticated);

  const session = useSpotUploadSession({
    pickAudio: pickSpotAudio,
    onSave: () => router.push(ownerRoutes.home),
  });

  const readySpot = session.state.kind === "ready" ? session.state.spot : null;
  const player = useAudioPlayer(null);
  const playerStatus = useAudioPlayerStatus(player);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace(authRoutes.signIn);
    }
  }, [router, status]);

  useEffect(() => {
    if (statusQuery.data !== undefined && !statusQuery.data.enabled) {
      router.replace(ownerRoutes.home);
    }
  }, [router, statusQuery.data]);

  useEffect(() => {
    if (readySpot === null) {
      player.pause();
      return;
    }

    player.replace({ uri: readySpot.uri });
  }, [player, readySpot]);

  const togglePreview = useCallback((): void => {
    if (readySpot === null) {
      return;
    }

    if (playerStatus.playing) {
      player.pause();
    } else {
      player.seekTo(0);
      player.play();
    }
  }, [player, playerStatus.playing, readySpot]);

  function screenFor(variant: AuthVariant): ReactNode {
    if (!authenticated) {
      return null;
    }

    if (statusQuery.isError) {
      return (
        <SpotUploadScreen
          variant={variant}
          mode="load-error"
          onRetry={() => void statusQuery.refetch()}
        />
      );
    }

    const spotStatus = statusQuery.data;

    if (spotStatus === undefined || !spotStatus.enabled) {
      return null;
    }

    if (!spotStatus.eligible) {
      return (
        <SpotUploadScreen
          variant={variant}
          mode="blocked"
          onSeePlans={() => router.push(businessRegistrationRoutes.plan)}
        />
      );
    }

    if (session.state.kind === "empty") {
      return (
        <SpotUploadScreen
          variant={variant}
          mode="empty"
          ownershipAccepted={session.ownershipAccepted}
          onToggleOwnership={session.toggleOwnership}
          ownershipError={session.ownershipError}
          onUpload={() => void session.requestUpload()}
        />
      );
    }

    if (session.state.kind === "ready") {
      return (
        <SpotUploadScreen
          variant={variant}
          mode="ready"
          ownershipAccepted={session.ownershipAccepted}
          onToggleOwnership={session.toggleOwnership}
          ownershipError={session.ownershipError}
          spot={{
            fileName: session.state.spot.fileName,
            durationSeconds: session.state.spot.durationSeconds,
          }}
          active={session.state.active}
          isPlaying={playerStatus.playing}
          onTogglePreview={togglePreview}
          onReplace={() => void session.replaceSpot()}
          onDelete={session.deleteSpot}
          onToggleActive={session.toggleActive}
          onSave={session.save}
        />
      );
    }

    if (session.state.kind === "uploading") {
      return (
        <SpotUploadScreen
          variant={variant}
          mode="uploading"
          fileName={session.state.fileName}
          progress={session.state.progress}
          onCancelUpload={session.cancelUpload}
        />
      );
    }

    return (
      <SpotUploadScreen
        variant={variant}
        mode="error"
        fileName={session.state.fileName}
        onRetry={() => void session.retry()}
      />
    );
  }

  return <AuthRouteShell>{screenFor}</AuthRouteShell>;
}
