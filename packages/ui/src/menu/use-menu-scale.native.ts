import { menuScaleForWidth } from "@aqui-suena/ui/menu/menu-scale";
import { useWindowDimensions } from "react-native";

export function useMenuScale(): number {
  const { width } = useWindowDimensions();

  return menuScaleForWidth(width);
}
