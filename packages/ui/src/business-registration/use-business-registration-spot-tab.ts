import { useAuthSession } from "@aqui-suena/ui/auth";
import { useSpotStatus } from "@aqui-suena/ui/spots/use-spot-status";

export function useBusinessRegistrationSpotTab(): boolean {
  const { status } = useAuthSession();
  const spotStatus = useSpotStatus(status === "authenticated");

  return spotStatus.data?.enabled === true;
}
