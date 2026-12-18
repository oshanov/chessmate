import AsyncStorage from '@react-native-async-storage/async-storage';
import { createJSONStorage } from 'zustand/middleware';

/** JSON storage for persisted zustand stores (AsyncStorage works in Expo Go). */
export const persistStorage = createJSONStorage(() => AsyncStorage);
