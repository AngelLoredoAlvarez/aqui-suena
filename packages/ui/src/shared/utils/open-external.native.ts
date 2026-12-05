import { Linking } from "react-native";

export function openExternal(url: string): void {
  void Linking.openURL(url);
}
