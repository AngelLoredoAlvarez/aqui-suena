import {
  type LabsMarkPalette,
  splashLabsMarkPalette,
} from "@aqui-suena/ui/shared/labs-mark-palette";
import { type ReactNode, useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Svg, { Ellipse, G, Path } from "react-native-svg";

const AnimatedG = Animated.createAnimatedComponent(G);

const MONOSPACE = Platform.select({ ios: "Menlo", default: "monospace" });

type BitProps = {
  delay: number;
  reduceMotion: boolean;
  children: ReactNode;
};

function Bit({ delay, reduceMotion, children }: BitProps) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      progress.setValue(0.4);

      return;
    }

    const sequence = Animated.sequence([
      Animated.delay(delay),
      Animated.loop(
        Animated.timing(progress, {
          toValue: 1,
          duration: 1600,
          easing: Easing.in(Easing.ease),
          useNativeDriver: false,
        }),
      ),
    ]);

    sequence.start();

    return () => sequence.stop();
  }, [delay, progress, reduceMotion]);

  const opacity = progress.interpolate({
    inputRange: [0, 0.4, 0.99, 1],
    outputRange: [0, 1, 0, 0],
  });

  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-6, 8],
  });

  return (
    <AnimatedG opacity={opacity} translateY={translateY}>
      {children}
    </AnimatedG>
  );
}

export type LabsMarkProps = {
  readonly markSize?: number;
  readonly wordmarkSize?: number;
  readonly label?: string;
  readonly palette?: LabsMarkPalette;
};

export function LabsMark({
  markSize = 42,
  wordmarkSize = 17,
  label,
  palette = splashLabsMarkPalette,
}: LabsMarkProps) {
  const [reduceMotion, setReduceMotion] = useState(false);
  const [cursorVisible, setCursorVisible] = useState(true);
  const code = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let active = true;

    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (active) {
          setReduceMotion(enabled);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (reduceMotion) {
      code.setValue(0.4);

      return;
    }

    const loop = Animated.loop(
      Animated.timing(code, {
        toValue: 1,
        duration: 2000,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: false,
      }),
    );

    loop.start();

    return () => loop.stop();
  }, [code, reduceMotion]);

  useEffect(() => {
    if (reduceMotion) {
      setCursorVisible(true);

      return;
    }

    const timer = setInterval(() => {
      setCursorVisible((visible) => !visible);
    }, 500);

    return () => clearInterval(timer);
  }, [reduceMotion]);

  const codeOpacity = code.interpolate({
    inputRange: [0, 0.4, 1],
    outputRange: [0.25, 1, 0.25],
  });

  return (
    <View style={styles.markColumn} accessible={label !== undefined} accessibilityLabel={label}>
      <Svg width={markSize} height={markSize} viewBox="-4 -10 72 72">
        <AnimatedG opacity={codeOpacity}>
          <Path
            d="M24 6h16M26 6v20L10 54q-2 5 3 5h38q5 0 3-5L38 26V6"
            fill="none"
            stroke={palette.ink}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="4"
          />
          <Path
            d="M27 40l-8 8 8 8M37 40l8 8-8 8M34 39l-4 18"
            fill="none"
            stroke={palette.accent}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="3.5"
          />
        </AnimatedG>
        <G
          fill="none"
          stroke={palette.accent}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.6"
        >
          <Bit delay={0} reduceMotion={reduceMotion}>
            <Path d="M32.2 -8.5l1.6-1.1v5.2" />
          </Bit>
          <Bit delay={200} reduceMotion={reduceMotion}>
            <Ellipse cx="30.5" cy="-1" rx="1.5" ry="2.2" />
          </Bit>
          <Bit delay={400} reduceMotion={reduceMotion}>
            <Ellipse cx="33.5" cy="12.2" rx="1.5" ry="2.2" />
          </Bit>
          <Bit delay={600} reduceMotion={reduceMotion}>
            <Path d="M29.2 16.3l1.6-1.1v5.2" />
          </Bit>
          <Bit delay={800} reduceMotion={reduceMotion}>
            <Ellipse cx="33.5" cy="23.4" rx="1.5" ry="2.2" />
          </Bit>
          <Bit delay={1000} reduceMotion={reduceMotion}>
            <Path d="M29.2 27.5l1.6-1.1v5.2" />
          </Bit>
          <Bit delay={1200} reduceMotion={reduceMotion}>
            <Ellipse cx="33.5" cy="34.6" rx="1.5" ry="2.2" />
          </Bit>
        </G>
      </Svg>
      <View style={styles.wordmark}>
        <Text style={[styles.mono, styles.strong, { color: palette.ink, fontSize: wordmarkSize }]}>
          17
        </Text>
        <Text
          style={[styles.mono, styles.labs, { color: palette.wordmark, fontSize: wordmarkSize }]}
        >
          Labs
        </Text>
        <View
          style={[
            styles.cursor,
            { backgroundColor: palette.cursor, opacity: cursorVisible ? 1 : 0 },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  markColumn: {
    alignItems: "center",
    gap: 6,
  },
  wordmark: {
    flexDirection: "row",
    alignItems: "flex-end",
  },
  mono: {
    fontFamily: MONOSPACE,
  },
  strong: {
    color: "#F2F5F7",
    fontWeight: "800",
  },
  labs: {
    color: "#5EEAD4",
    fontWeight: "500",
  },
  cursor: {
    width: 8,
    height: 2,
    marginLeft: 2,
    marginBottom: 1,
    backgroundColor: "#5EEAD4",
  },
});
