import { LabsMark } from "@aqui-suena/ui/shared/labs-mark";
import { Platform, StyleSheet, Text, View } from "react-native";

const MONOSPACE = Platform.select({ ios: "Menlo", default: "monospace" });

export function FooterMark({
  footerBottom,
  footerSize,
  markSize,
}: {
  footerBottom: number;
  footerSize: number;
  markSize: number;
}) {
  return (
    <View style={[styles.by, { bottom: footerBottom }]}>
      <Text style={[styles.mono, styles.muted, { fontSize: footerSize }]}>by</Text>
      <LabsMark markSize={markSize} wordmarkSize={footerSize} />
    </View>
  );
}

const styles = StyleSheet.create({
  by: {
    position: "absolute",
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "center",
    gap: 8,
  },
  mono: {
    fontFamily: MONOSPACE,
  },
  muted: {
    color: "#A3B3C2",
    fontWeight: "500",
  },
});
