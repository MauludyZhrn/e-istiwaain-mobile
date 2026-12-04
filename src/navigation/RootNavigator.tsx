import React, { useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Home, Calculator, Compass, Clock, Settings } from 'lucide-react-native';

import { DashboardScreen } from '../features/dashboard/DashboardScreen';
import { HisabScreen } from '../features/hisab/HisabScreen';
import { CompassScreen } from '../features/compass/CompassScreen';
import { PrayerTimeScreen } from '../features/prayertime/PrayerTimeScreen';
import { SettingsScreen } from '../features/settings/SettingsScreen';
import { ModuleDetailScreen } from '../features/modules/ModuleDetailScreen';
import { IstiwaComponentScreen } from '../features/modules/IstiwaComponentScreen';
import { NotificationCenterScreen } from '../features/notifications/NotificationCenterScreen';
import { FalakAgendaScreen } from '../features/agenda/FalakAgendaScreen';
import { ActivityHistoryScreen } from '../features/activity/ActivityHistoryScreen';

import { useAppStore } from '../store/useAppStore';
import { colors } from '../constants/colors';
import {
  handleAppForegroundLocationSync,
  startAutoLocationTracking,
  stopAutoLocationTracking,
} from '../services/locationService';
import {
  stopAzanSound,
  syncAstronomyAgendaNotification,
  syncPrayerNotifications,
  syncPresentedAppNotifications,
} from '../services/soundService';
import {
  calculatePrayerTimes,
  calculateUpcomingRashdulQibla,
  getDefaultTimezone,
} from '../utils/falakMath';

// Tipe Param untuk Tab Bawah
export type RootTabParamList = {
  Home: undefined;
  Hisab: undefined;
  Compass: undefined;
  PrayerTime: undefined;
  Settings: undefined;
};

// Tipe Param Utama (Stack)
export type RootStackParamList = {
  MainTabs: undefined;
  Modules: { moduleId?: string } | undefined;
  Komponen: undefined;
  NotificationCenter: undefined;
  FalakAgenda: undefined;
  ActivityHistory: undefined;
};

const Tab = createBottomTabNavigator<RootTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

// 1. Komponen Khusus Menu Tab Bawah
const MainTabNavigator = () => {
  const insets = useSafeAreaInsets();
  const isDarkMode = useAppStore((state) => state.isDarkMode);
  const theme = isDarkMode ? colors.dark : colors.light;

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.iconi,
        tabBarInactiveTintColor: theme.iconiSecondary,
        tabBarStyle: {
          backgroundColor: theme.surface,
          borderTopColor: theme.border,
          height: 60 + insets.bottom,
          paddingBottom: insets.bottom,
          paddingTop: 4,
        },
      }}
    >
      <Tab.Screen
        name="Home"
        component={DashboardScreen}
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: ({ color, size }) => <Home color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Hisab"
        component={HisabScreen}
        options={{
          tabBarLabel: 'Hisab',
          tabBarIcon: ({ color, size }) => <Calculator color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Compass"
        component={CompassScreen}
        options={{
          tabBarLabel: 'Kompas',
          tabBarIcon: ({ color, size }) => <Compass color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="PrayerTime"
        component={PrayerTimeScreen}
        options={{
          tabBarLabel: 'Jadwal Sholat',
          tabBarIcon: ({ color, size }) => <Clock color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          tabBarLabel: 'Settings',
          tabBarIcon: ({ color, size }) => <Settings color={color} size={size} />,
        }}
      />
    </Tab.Navigator>
  );
};

// 2. Root Navigator Pembungkus Utama
export const RootNavigator = () => {
  const autoLocation = useAppStore((state) => state.autoLocation) ?? true;
  const userLocation = useAppStore((state) => state.userLocation);
  const alarms = useAppStore((state) => state.alarms);
  const notificationsEnabled =
    useAppStore((state) => state.notificationsEnabled) ?? true;
  const adhanSound = useAppStore((state) => state.adhanSound) ?? 'auto';
  const calculationMethod =
    useAppStore((state) => state.calculationMethod) ?? 'Kemenag RI (Falak)';
  const [hasHydrated, setHasHydrated] = useState(() =>
    useAppStore.persist.hasHydrated()
  );
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);

  useEffect(() => {
    if (useAppStore.persist.hasHydrated()) {
      setHasHydrated(true);
      return;
    }
    const unsub = useAppStore.persist.onFinishHydration(() => {
      setHasHydrated(true);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!hasHydrated) return;

    if (autoLocation) {
      void startAutoLocationTracking();
    } else {
      stopAutoLocationTracking();
    }

    return () => {
      stopAutoLocationTracking();
    };
  }, [hasHydrated, autoLocation]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      const prevState = appStateRef.current;
      appStateRef.current = nextState;

      if (
        (prevState === 'background' || prevState === 'inactive') &&
        nextState === 'active' &&
        hasHydrated
      ) {
        void syncPresentedAppNotifications();
        if (useAppStore.getState().autoLocation ?? true) {
          void handleAppForegroundLocationSync();
        }
      }
    });

    return () => {
      subscription.remove();
    };
  }, [hasHydrated]);

  useEffect(() => {
    if (!hasHydrated) return;

    void syncPresentedAppNotifications();

    const now = new Date();
    const tz = getDefaultTimezone(now);
    const agenda = calculateUpcomingRashdulQibla(
      now,
      userLocation?.latitude ?? null,
      userLocation?.longitude ?? null,
      tz
    );
    if (agenda.nextGlobal) {
      void syncAstronomyAgendaNotification(
        agenda.nextGlobal,
        notificationsEnabled
      );
    }
    if (agenda.nextLocal) {
      void syncAstronomyAgendaNotification(
        agenda.nextLocal,
        notificationsEnabled
      );
    }

    if (!notificationsEnabled) {
      void stopAzanSound();
      void syncPrayerNotifications({}, alarms, false, adhanSound, {
        requestPermission: false,
      });
      return;
    }

    const lat = userLocation?.latitude ?? -6.9982;
    const lng = userLocation?.longitude ?? 110.4079;
    const todayTimes = calculatePrayerTimes(
      now,
      lat,
      lng,
      tz,
      calculationMethod
    );

    void syncPrayerNotifications(todayTimes, alarms, true, adhanSound, {
      requestPermission: false,
    });
  }, [
    hasHydrated,
    notificationsEnabled,
    alarms,
    adhanSound,
    calculationMethod,
    userLocation?.latitude,
    userLocation?.longitude,
  ]);

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {/* Layar Utama dengan Bottom Tab */}
      <Stack.Screen name="MainTabs" component={MainTabNavigator} />

      {/* Layar Detail yang diakses via Dashboard (Tanpa Bottom Tab) */}
      <Stack.Screen name="Modules" component={ModuleDetailScreen} />
      <Stack.Screen name="Komponen" component={IstiwaComponentScreen} />
      <Stack.Screen
        name="NotificationCenter"
        component={NotificationCenterScreen}
      />
      <Stack.Screen name="FalakAgenda" component={FalakAgendaScreen} />
      <Stack.Screen name="ActivityHistory" component={ActivityHistoryScreen} />
    </Stack.Navigator>
  );
};