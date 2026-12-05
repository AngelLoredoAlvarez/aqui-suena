"use client";

import { submitContentReport } from "@aqui-suena/api/client";
import { parseReportTarget, ReportContentScreen } from "@aqui-suena/ui";
import { useViewportAtLeast } from "@aqui-suena/web/app/use-viewport-at-least";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { YStack } from "tamagui";

function ReportPageContent() {
  const router = useRouter();
  const params = useSearchParams();
  const atLeastTablet = useViewportAtLeast(768);
  const [mounted, setMounted] = useState(false);
  const target = parseReportTarget(params.get("targetType"), params.get("targetId"));

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || atLeastTablet === null) {
    return <YStack flex={1} minH="100vh" bg="bg" />;
  }

  return (
    <YStack flex={1} minH="100vh" bg="bg">
      <ReportContentScreen
        variant={atLeastTablet ? "web" : "mobile"}
        target={target}
        onBack={() => router.back()}
        onSubmit={submitContentReport}
        onSubmitted={() => router.back()}
      />
    </YStack>
  );
}

export default function ReportPage() {
  return (
    <Suspense fallback={null}>
      <ReportPageContent />
    </Suspense>
  );
}
