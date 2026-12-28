"use client";

import { submitContentReport } from "@aqui-suena/api/client/reports";
import { pageCanvasWidth } from "@aqui-suena/config/breakpoints";
import { parseReportTarget, ReportContentScreen } from "@aqui-suena/ui";
import { useResponsive } from "@aqui-suena/web/app/use-responsive";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { YStack } from "tamagui";

function ReportPageContent() {
  const router = useRouter();
  const params = useSearchParams();
  const { isWide, ready } = useResponsive();
  const target = parseReportTarget(params.get("targetType"), params.get("targetId"));

  if (!ready) {
    return <YStack flex={1} minH={0} bg="bg" />;
  }

  return (
    <YStack flex={1} minH={0} bg="bg">
      <YStack width="100%" maxW={pageCanvasWidth(isWide)} flex={1} minH={0} mx="auto">
        <ReportContentScreen
          variant={isWide ? "web" : "mobile"}
          target={target}
          onBack={() => router.back()}
          onSubmit={submitContentReport}
          onSubmitted={() => router.back()}
        />
      </YStack>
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
