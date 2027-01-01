import { createAsyncSupportCredentialStore } from "@aqui-suena/ui/support-chat/credential-store";
import AsyncStorage from "@react-native-async-storage/async-storage";

export const supportCredentialStore = createAsyncSupportCredentialStore(AsyncStorage);
