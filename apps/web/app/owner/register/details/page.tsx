"use client";

import { BusinessDetailsScreen } from "@aqui-suena/ui/business-registration";
import { AuthPageShell } from "@aqui-suena/web/app/auth-page-shell";

export default function BusinessRegistrationDetailsPage() {
  return <AuthPageShell>{(variant) => <BusinessDetailsScreen variant={variant} />}</AuthPageShell>;
}
