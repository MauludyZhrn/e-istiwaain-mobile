import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import {
  ArrowLeft,
  Bell,
  BellOff,
  Check,
  CheckCheck,
  Clock,
  Info,
  Sun,
  Trash2,
} from 'lucide-react-native';

import {
  AppNotificationItem,
  NotificationCategory,
  useAppStore,
} from '../../store/useAppStore';
import { colors } from '../../constants/colors';
import { showAppDialog } from '../../components/ui/AppDialog';

type FilterTab = 'all' | NotificationCategory;

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

function formatNotificationTime(timestamp: number): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  const hm = `${pad(date.getHours())}:${pad(date.getMinutes())}`;

  const isSameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  if (isSameDay) return `Hari ini • ${hm}`;

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    date.getFullYear() === yesterday.getFullYear() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getDate() === yesterday.getDate();
  if (isYesterday) return `Kemarin • ${hm}`;

  return `${date.getDate()} ${MONTHS_SHORT[date.getMonth()]} ${date.getFullYear()} • ${hm}`;
}

export const NotificationCenterScreen = () => {
  const navigation = useNavigation<any>();
  const isDarkMode = useAppStore((state) => state.isDarkMode);
  const theme = isDarkMode ? colors.dark : colors.light;

  const notifications = useAppStore((state) => state.notifications);
  const markNotificationRead = useAppStore((state) => state.markNotificationRead);
  const markAllNotificationsRead = useAppStore(
    (state) => state.markAllNotificationsRead
  );
  const clearNotifications = useAppStore((state) => state.clearNotifications);

  const [filter, setFilter] = useState<FilterTab>('all');

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const prayerCount = useMemo(
    () => notifications.filter((n) => n.category === 'prayer').length,
    [notifications]
  );

  const astronomyCount = useMemo(
    () => notifications.filter((n) => n.category === 'astronomy').length,
    [notifications]
  );

  const filteredList = useMemo(() => {
    if (filter === 'all') return notifications;
    return notifications.filter((n) => n.category === filter);
  }, [notifications, filter]);

  const handleOpenItem = (item: AppNotificationItem) => {
    if (!item.read) {
      markNotificationRead(item.id);
    }
    if (item.meta?.targetScreen === 'FalakAgenda') {
      navigation.navigate('FalakAgenda');
    } else if (item.meta?.targetScreen === 'PrayerTime') {
      navigation.navigate('MainTabs', { screen: 'PrayerTime' });
    } else if (item.meta?.targetScreen === 'Hisab') {
      navigation.navigate('MainTabs', { screen: 'Hisab' });
    }
  };

  const handleConfirmClear = () => {
    showAppDialog({
      variant: 'warning',
      title: 'Hapus Riwayat Notifikasi?',
      message:
        'Seluruh daftar notifikasi yang tersimpan secara lokal di aplikasi e-Istiwaain akan dihapus.',
      actions: [
        { label: 'Batal', style: 'secondary' },
        {
          label: 'Hapus Semua',
          style: 'destructive',
          onPress: () => clearNotifications(),
        },
      ],
    });
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Top Header */}
      <View
        style={[
          styles.header,
          { backgroundColor: theme.surface, borderBottomColor: theme.border },
        ]}
      >
        <TouchableOpacity
          style={[styles.backBtn, { backgroundColor: `${theme.primary}15` }]}
          onPress={() => navigation.goBack()}
          accessibilityLabel="Kembali"
        >
          <ArrowLeft color={theme.iconi} size={20} />
        </TouchableOpacity>

        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>
            Pusat Notifikasi
          </Text>
          <Text style={[styles.headerSub, { color: theme.textSecondary }]}>
            {unreadCount > 0
              ? `${unreadCount} notifikasi belum dibaca`
              : 'Semua notifikasi telah dibaca'}
          </Text>
        </View>

        {notifications.length > 0 && (
          <TouchableOpacity
            style={[styles.iconActionBtn, { borderColor: theme.border }]}
            onPress={handleConfirmClear}
            accessibilityLabel="Bersihkan Notifikasi"
          >
            <Trash2 color={theme.textSecondary} size={16} />
          </TouchableOpacity>
        )}
      </View>

      {/* Toolbar: Category Filter & Mark All Read */}
      <View style={styles.toolbar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {[
            { key: 'all' as FilterTab, label: `Semua (${notifications.length})` },
            { key: 'prayer' as FilterTab, label: `Waktu Shalat (${prayerCount})` },
            { key: 'astronomy' as FilterTab, label: `Astronomi (${astronomyCount})` },
          ].map((tab) => {
            const active = filter === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                activeOpacity={0.8}
                onPress={() => setFilter(tab.key)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active ? theme.primary : theme.surface,
                    borderColor: active ? theme.primary : theme.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    { color: active ? '#FFFFFF' : theme.textSecondary },
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {unreadCount > 0 && (
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={markAllNotificationsRead}
            style={[
              styles.markAllBtn,
              {
                backgroundColor: isDarkMode
                  ? 'rgba(245, 158, 11, 0.16)'
                  : 'rgba(11, 79, 55, 0.08)',
                borderColor: isDarkMode
                  ? 'rgba(245, 158, 11, 0.35)'
                  : 'rgba(11, 79, 55, 0.25)',
              },
            ]}
          >
            <CheckCheck
              color={isDarkMode ? theme.accent : theme.primary}
              size={15}
            />
            <Text
              style={[
                styles.markAllText,
                { color: isDarkMode ? theme.accent : theme.primary },
              ]}
            >
              Tandai Semua Dibaca
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
      >
        {filteredList.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <View
              style={[
                styles.emptyIconWrap,
                { backgroundColor: `${theme.primary}15` },
              ]}
            >
              <BellOff color={theme.iconi} size={30} />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
              Belum Ada Notifikasi
            </Text>
            <Text style={[styles.emptyDesc, { color: theme.textSecondary }]}>
              {filter === 'prayer'
                ? 'Notifikasi pengingat waktu shalat yang diterima aplikasi akan tercatat otomatis di sini.'
                : filter === 'astronomy'
                ? 'Pemberitahuan peristiwa astronomi seperti Rashdul Qibla akan muncul saat waktunya mendekat.'
                : 'Notifikasi pengingat waktu shalat dan agenda astronomi aktual dari e-Istiwaain akan tersimpan otomatis di sini.'}
            </Text>
          </View>
        ) : (
          filteredList.map((item) => {
            const isPrayer = item.category === 'prayer';
            const unreadBg = isDarkMode
              ? 'rgba(27, 44, 193, 0.18)'
              : 'rgba(11, 79, 55, 0.05)';
            const badgeColor = isPrayer ? theme.primary : '#D97706';

            return (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.82}
                onPress={() => handleOpenItem(item)}
                style={[
                  styles.itemCard,
                  {
                    backgroundColor: item.read ? theme.surface : unreadBg,
                    borderColor: item.read
                      ? theme.border
                      : isDarkMode
                      ? theme.accent
                      : theme.primary,
                  },
                ]}
              >
                <View
                  style={[
                    styles.itemIconBadge,
                    {
                      backgroundColor: isPrayer
                        ? `${theme.primary}1A`
                        : 'rgba(245, 158, 11, 0.16)',
                    },
                  ]}
                >
                  {isPrayer ? (
                    <Bell color={isDarkMode ? theme.accent : theme.primary} size={20} />
                  ) : (
                    <Sun color={theme.accent} size={20} />
                  )}
                </View>

                <View style={{ flex: 1 }}>
                  <View style={styles.itemHeaderRow}>
                    <View
                      style={[
                        styles.categoryPill,
                        { backgroundColor: `${badgeColor}18` },
                      ]}
                    >
                      <Text
                        style={[
                          styles.categoryPillText,
                          { color: isPrayer ? (isDarkMode ? '#93C5FD' : theme.primary) : '#D97706' },
                        ]}
                      >
                        {isPrayer ? 'Waktu Shalat' : 'Astronomi'}
                      </Text>
                    </View>

                    {!item.read && <View style={styles.unreadDot} />}
                  </View>

                  <Text
                    style={[
                      styles.itemTitle,
                      {
                        color: theme.textPrimary,
                        fontWeight: item.read ? '600' : '700',
                      },
                    ]}
                  >
                    {item.title}
                  </Text>

                  <Text
                    style={[styles.itemBody, { color: theme.textSecondary }]}
                  >
                    {item.body}
                  </Text>

                  <View style={styles.itemFooterRow}>
                    <View style={styles.timeRow}>
                      <Clock color={theme.textSecondary} size={12} />
                      <Text
                        style={[styles.timeText, { color: theme.textSecondary }]}
                      >
                        {formatNotificationTime(item.createdAt)}
                      </Text>
                    </View>

                    {!item.read && (
                      <TouchableOpacity
                        activeOpacity={0.75}
                        onPress={(e) => {
                          e.stopPropagation();
                          markNotificationRead(item.id);
                        }}
                        style={styles.markReadBtn}
                      >
                        <Check color={isDarkMode ? theme.accent : theme.primary} size={13} />
                        <Text
                          style={[
                            styles.markReadText,
                            { color: isDarkMode ? theme.accent : theme.primary },
                          ]}
                        >
                          Tandai dibaca
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        )}

        {/* Scope Transparency Note */}
        <View
          style={[
            styles.infoNote,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Info color={theme.textSecondary} size={15} />
          <Text style={[styles.infoNoteText, { color: theme.textSecondary }]}>
            Daftar ini hanya mencatat notifikasi aktual dari aktivitas aplikasi e-Istiwaain secara lokal dan tidak membaca riwayat notifikasi sistem Android lainnya.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  headerSub: {
    fontSize: 12,
    marginTop: 2,
  },
  iconActionBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  toolbar: {
    paddingTop: 12,
    paddingBottom: 6,
  },
  filterRow: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  markAllBtn: {
    marginTop: 10,
    marginHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  markAllText: {
    fontSize: 12,
    fontWeight: '700',
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
    gap: 12,
  },
  emptyCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    marginTop: 12,
  },
  emptyIconWrap: {
    width: 60,
    height: 60,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 6,
  },
  emptyDesc: {
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  itemIconBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  itemHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  categoryPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  categoryPillText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  unreadDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#F59E0B',
  },
  itemTitle: {
    fontSize: 14,
    marginBottom: 3,
  },
  itemBody: {
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 8,
  },
  itemFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  timeText: {
    fontSize: 11,
  },
  markReadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 2,
  },
  markReadText: {
    fontSize: 11,
    fontWeight: '700',
  },
  infoNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    marginTop: 8,
  },
  infoNoteText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 16,
  },
});
