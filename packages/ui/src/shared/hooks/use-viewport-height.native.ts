import { useWindowDimensions } from "react-native";

export function useViewportHeight(): number {
  return useWindowDimensions().height;
}
