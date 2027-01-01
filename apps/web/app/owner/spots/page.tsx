"use client";

import { useAuthSession } from "@aqui-suena/ui/auth";
import { authRoutes } from "@aqui-suena/ui/auth/routes";
import type { AuthVariant } from "@aqui-suena/ui/auth/types";
import { businessRegistrationRoutes } from "@aqui-suena/ui/business-registration/routes";
import { ownerRoutes } from "@aqui-suena/ui/owner/routes";
import type { SpotAudioSelection } from "@aqui-suena/ui/spots/spot-audio";
import { SpotUploadScreen } from "@aqui-suena/ui/spots/spot-upload-screen";
import { useSpotStatus } from "@aqui-suena/ui/spots/use-spot-status";
import { useSpotUploadSession } from "@aqui-suena/ui/spots/use-spot-upload-session";
import { AuthPageShell } from "@aqui-suena/web/app/auth-page-shell";
import { pickSpotAudio } from "@aqui-suena/web/app/spot-media";
import { useRouter } from "next/navigation";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";

export default function OwnerSpotsPage() {
  const router = useRouter();
  const { status } = useAuthSession();
  const authenticated = status === "authenticated";
  const statusQuery = useSpotStatus(authenticated);
  const fileInput = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const pickAudio = useCallback(() => pickSpotAudio(fileInput.current), []);

  const session = useSpotUploadSession({
    pickAudio,
    onSave: () => router.push(ownerRoutes.home),
  });

  const readySpot = session.state.kind === "ready" ? session.state.spot : null;
  const readyUri = readySpot?.uri ?? null;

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
    if (readyUri !== null) {
      audioRef.current?.pause();
    }

    audioRef.current = null;
    setIsPlaying(false);
  }, [readyUri]);

  const togglePreview = useCallback(
    (spot: SpotAudioSelection): void => {
      let audio = audioRef.current;

      if (audio === null) {
        audio = new Audio(spot.uri);
        audio.addEventListener("ended", () => setIsPlaying(false));
        audioRef.current = audio;
      }

      if (isPlaying) {
        audio.pause();
        setIsPlaying(false);
        return;
      }

      void audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    },
    [isPlaying],
  );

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
      const spot = session.state.spot;

      return (
        <SpotUploadScreen
          variant={variant}
          mode="ready"
          ownershipAccepted={session.ownershipAccepted}
          onToggleOwnership={session.toggleOwnership}
          ownershipError={session.ownershipError}
          spot={{
            fileName: spot.fileName,
            durationSeconds: spot.durationSeconds,
          }}
          active={session.state.active}
          isPlaying={isPlaying}
          onTogglePreview={() => togglePreview(spot)}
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

  return (
    <>
      <AuthPageShell>{screenFor}</AuthPageShell>
      <input ref={fileInput} type="file" accept="audio/mpeg,.mp3" hidden />
    </>
  );
}
