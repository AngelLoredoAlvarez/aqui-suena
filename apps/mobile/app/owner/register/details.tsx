import { AuthRouteShell } from "@aqui-suena/mobile/components/auth-route-shell";
import { BusinessDetailsScreen } from "@aqui-suena/ui/business-registration";

export default function BusinessRegistrationDetailsRoute() {
  return (
    <AuthRouteShell>{(variant) => <BusinessDetailsScreen variant={variant} />}</AuthRouteShell>
  );
}
