"use client";

import { useAuthSession } from "@aqui-suena/ui/auth";
import { webOAuthCallbackDestination } from "@aqui-suena/web/app/auth-routes";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

export default function AuthCallbackPage() {
  const router = useRouter();
  const { status } = useAuthSession();
  const handled = useRef(false);

  useEffect(() => {
    if (handled.current || typeof window === "undefined") {
      return;
    }

    const destination = webOAuthCallbackDestination({
      callbackUrl: window.location.href,
      status,
    });

    if (destination === null) {
      return;
    }

    handled.current = true;
    router.replace(destination);
  }, [router, status]);

  return null;
}
