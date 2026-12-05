import { submitContentReport } from "@aqui-suena/api/client";
import { parseReportTarget, ReportContentScreen } from "@aqui-suena/ui";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { YStack } from "tamagui";

export default function ReportScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const params = useLocalSearchParams<{
    targetType?: string | string[];
    targetId?: string | string[];
  }>();

  const target = parseReportTarget(params.targetType, params.targetId);

  return (
    <YStack flex={1} bg="bg" pt={insets.top} pb={insets.bottom}>
      <ReportContentScreen
        variant="mobile"
        target={target}
        onBack={() => router.back()}
        onSubmit={submitContentReport}
        onSubmitted={() => router.back()}
      />
    </YStack>
  );
}
