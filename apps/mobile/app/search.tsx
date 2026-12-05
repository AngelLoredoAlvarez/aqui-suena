import { MobileSearchScreen } from "@aqui-suena/ui";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";

export default function SearchScreen() {
  const router = useRouter();

  return (
    <MobileSearchScreen
      recentSearchStore={AsyncStorage}
      onBack={() => router.back()}
      onSelectBusiness={(item) => router.push(`/business/${encodeURIComponent(item.id)}`)}
    />
  );
}
