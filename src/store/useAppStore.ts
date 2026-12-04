import { create } from 'zustand';
import { persist, createJSONStorage, StateStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CalculationMethod } from '../utils/falakMath';

export type AdhanSoundType =
  | 'auto'
  | 'biasa'
  | 'subuh'
  | 'default'
  | 'makkah'
  | 'madinah'
  | 'bip'
  | 'silent';
export type CalculationMethodType = CalculationMethod;

export interface UserLocationData {
  latitude: number;
  longitude: number;
  streetName?: string;
  cityName?: string;
  addressName?: string;
  addressVersion?: number;
  accuracy?: number | null;
  updatedAt?: number;
}

export type NotificationCategory = 'prayer' | 'astronomy';

export interface AppNotificationItem {
  id: string;
  title: string;
  body: string;
  category: NotificationCategory;
  createdAt: number;
  read: boolean;
  meta?: {
    prayerKey?: string;
    prayerName?: string;
    eventId?: string;
    targetScreen?: 'PrayerTime' | 'FalakAgenda' | 'Hisab';
  };
}

export type ActivityType = 'hisab' | 'qibla' | 'observation';

export interface ActivityRecord {
  id: string;
  type: ActivityType;
  title: string;
  summary: string;
  timestamp: number;
  locationLabel?: string;
  metrics?: string;
}

interface AppState {
  isDarkMode: boolean;
  toggleTheme: () => void;

  userLocation: UserLocationData | null;
  setUserLocation: (location: UserLocationData) => void;
  autoLocation: boolean;
  setAutoLocation: (enabled: boolean) => void;

  notificationsEnabled: boolean;
  setNotificationsEnabled: (enabled: boolean) => void;
  alarms: Record<string, boolean>;
  setAlarmToggle: (key: string, value: boolean) => void;
  adhanSound: AdhanSoundType;
  setAdhanSound: (sound: AdhanSoundType) => void;

  calculationMethod: CalculationMethod;
  setCalculationMethod: (method: CalculationMethod) => void;

  notifications: AppNotificationItem[];
  addNotification: (
    item: Omit<AppNotificationItem, 'createdAt' | 'read'> & {
      createdAt?: number;
      read?: boolean;
    }
  ) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;

  activityHistory: ActivityRecord[];
  addActivity: (
    item: Omit<ActivityRecord, 'id' | 'timestamp'> & {
      id?: string;
      timestamp?: number;
    }
  ) => void;
  clearActivities: () => void;
}

const safeAsyncStorage: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    try {
      return (await AsyncStorage.getItem(name)) ?? null;
    } catch {
      return null;
    }
  },
  setItem: async (name: string, value: string): Promise<void> => {
    try {
      await AsyncStorage.setItem(name, value);
    } catch {}
  },
  removeItem: async (name: string): Promise<void> => {
    try {
      await AsyncStorage.removeItem(name);
    } catch {}
  },
};

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      // Tampilan
      isDarkMode: false,
      toggleTheme: () => set((state) => ({ isDarkMode: !state.isDarkMode })),

      // Lokasi
      userLocation: null,
      setUserLocation: (location) => set({ userLocation: location }),
      autoLocation: true,
      setAutoLocation: (enabled) => set({ autoLocation: enabled }),

      // Notifikasi & Alarm
      notificationsEnabled: true,
      setNotificationsEnabled: (enabled) => set({ notificationsEnabled: enabled }),
      alarms: {
        subuh: true,
        dzuhur: true,
        ashar: true,
        maghrib: true,
        isya: true,
      },
      setAlarmToggle: (key, value) =>
        set((state) => ({
          alarms: { ...state.alarms, [key]: value },
        })),
      adhanSound: 'auto',
      setAdhanSound: (sound) => set({ adhanSound: sound }),

      // Metode Kalkulasi
      calculationMethod: 'Kemenag RI (Falak)',
      setCalculationMethod: (method) => set({ calculationMethod: method }),

      // Pusat Notifikasi Lokal (Event Aktual Aplikasi, Deduplikasi per Identifier)
      notifications: [],
      addNotification: (item) =>
        set((state) => {
          if (!item.id || state.notifications.some((n) => n.id === item.id)) {
            return state;
          }
          const nextItem: AppNotificationItem = {
            ...item,
            createdAt: item.createdAt ?? Date.now(),
            read: item.read ?? false,
          };
          return {
            notifications: [nextItem, ...state.notifications].slice(0, 100),
          };
        }),
      markNotificationRead: (id) =>
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === id ? { ...n, read: true } : n
          ),
        })),
      markAllNotificationsRead: () =>
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.read ? n : { ...n, read: true }
          ),
        })),
      clearNotifications: () => set({ notifications: [] }),

      // Riwayat Aktivitas Pengguna (Hisab, Kiblat, Observasi)
      activityHistory: [],
      addActivity: (item) =>
        set((state) => {
          const timestamp = item.timestamp ?? Date.now();
          const id =
            item.id ??
            `${item.type}-${timestamp}-${Math.random().toString(36).slice(2, 7)}`;
          if (state.activityHistory.some((a) => a.id === id)) {
            return state;
          }
          const nextRecord: ActivityRecord = {
            id,
            type: item.type,
            title: item.title,
            summary: item.summary,
            timestamp,
            locationLabel: item.locationLabel,
            metrics: item.metrics,
          };
          return {
            activityHistory: [nextRecord, ...state.activityHistory].slice(0, 50),
          };
        }),
      clearActivities: () => set({ activityHistory: [] }),
    }),
    {
      name: 'app-storage',
      storage: createJSONStorage(() => safeAsyncStorage),
    }
  )
);