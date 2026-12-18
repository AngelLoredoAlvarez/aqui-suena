import { useEffect, useState } from "react";
import type { DimensionValue } from "react-native";
import { YStack } from "tamagui";

const PULSE_MS = 1200;

export function Skeleton({
  width = "100%",
  height,
  rounded = 8,
  testID = "skeleton",
}: {
  width?: DimensionValue;
  height: DimensionValue;
  rounded?: number;
  testID?: string;
}) {
  const [bright, setBright] = useState(true);

  useEffect(() => {
    const id = setInterval(() => setBright((current) => !current), PULSE_MS);

    return () => clearInterval(id);
  }, []);

  return (
    <YStack
      testID={testID}
      maxW="100%"
      style={{ width, height, borderRadius: rounded }}
      bg="surface2"
      opacity={bright ? 0.9 : 0.55}
      aria-hidden
    />
  );
}
