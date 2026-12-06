import { createAsyncSupportCredentialStore } from "@aqui-suena/ui";
import AsyncStorage from "@react-native-async-storage/async-storage";

export const supportCredentialStore = createAsyncSupportCredentialStore(AsyncStorage);
