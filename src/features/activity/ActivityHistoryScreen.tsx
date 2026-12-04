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
  Calculator,
  Clock,
  Compass,
  Eye,
  History,
  MapPin,
  Trash2,
} from 'lucide-react-native';

import {
  ActivityRecord,
  ActivityType,
  useAppStore,
} from '../../store/useAppStore';
import { colors } from '../../constants/colors';
import { showAppDialog } from '../../components/ui/AppDialog';

type ActivityFilter = 'all' | ActivityType;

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

export function formatActivityTimestamp(timestamp: number): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  const hm = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  const now = new Date();
  const isToday =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  if (isToday) return `Hari ini, ${hm}`;
  return `${date.getDate()} ${MONTHS_SHORT[date.getMonth()]} ${date.getFullYear()}, ${hm}`;
}

export function getActivityTypeMeta(type: ActivityType): {
  label: string;
  accent: string;
} {
  switch (type) {
    case 'hisab':
      return { label: 'Hisab', accent: '#10B981' };
    case 'qibla':
      return { label: 'Kiblat', accent: '#F59E0B' };
    case 'observation':
      return { label: 'Observasi', accent: '#0EA5E9' };
  }
}

export const ActivityHistoryScreen = () => {
  const navigation = useNavigation<any>();
  const isDarkMode = useAppStore((state) => state.isDarkMode);
  const theme = isDarkMode ? colors.dark : colors.light;

  const activityHistory = useAppStore((state) => state.activityHistory);
  const clearActivities = useAppStore((state) => state.clearActivities);

  const [filter, setFilter] = useState<ActivityFilter>('all');

  const filtered = useMemo(() => {
    if (filter === 'all') return activityHistory;
    return activityHistory.filter((item) => item.type === filter);
  }, [activityHistory, filter]);

  const handleConfirmClear = () => {
    showAppDialog({
      variant: 'warning',
      title: 'Hapus Riwayat Aktivitas?',
      message:
        'Seluruh riwayat perhitungan hisab, pengukuran kiblat, dan observasi yang tersimpan lokal akan dihapus.',
      actions: [
        { label: 'Batal', style: 'secondary' },
        {
          label: 'Hapus Semua',
          style: 'destructive',
          onPress: () => clearActivities(),
        },
      ],
    });
  };

  const renderIcon = (type: ActivityType, color: string) => {
    switch (type) {
      case 'hisab':
        return <Calculator color={color} size={18} />;
      case 'qibla':
        return <Compass color={color} size={18} />;
      case 'observation':
        return <Eye color={color} size={18} />;
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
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
            Riwayat Aktivitas
          </Text>
          <Text style={[styles.headerSub, { color: theme.textSecondary }]}>
            {activityHistory.length > 0
              ? `${activityHistory.length} aktivitas tercatat di perangkat`
              : 'Belum ada catatan aktivitas'}
          </Text>
        </View>
        {activityHistory.length > 0 && (
          <TouchableOpacity
            style={[styles.clearBtn, { borderColor: theme.border }]}
            onPress={handleConfirmClear}
            accessibilityLabel="Hapus Riwayat"
          >
            <Trash2 color={theme.textSecondary} size={16} />
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.filterWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {[
            { key: 'all' as ActivityFilter, label: 'Semua' },
            { key: 'hisab' as ActivityFilter, label: 'Hisab' },
            { key: 'qibla' as ActivityFilter, label: 'Kiblat' },
            { key: 'observation' as ActivityFilter, label: 'Observasi' },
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
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
      >
        {filtered.length === 0 ? (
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
              <History color={theme.iconi} size={28} />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
              Belum Ada Aktivitas
            </Text>
            <Text style={[styles.emptyDesc, { color: theme.textSecondary }]}>
              Lakukan perhitungan di menu Hisab Istiwa'ani atau simpan pengukuran arah Kiblat di Kompas untuk mencatat riwayat aktivitas Anda.
            </Text>
            <View style={styles.emptyActions}>
              <TouchableOpacity
                style={[styles.emptyCta, { backgroundColor: theme.primary }]}
                onPress={() => navigation.navigate('MainTabs', { screen: 'Hisab' })}
              >
                <Calculator color="#FFFFFF" size={14} />
                <Text style={styles.emptyCtaText}>Buka Hisab</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.emptyCta,
                  {
                    backgroundColor: 'transparent',
                    borderWidth: 1,
                    borderColor: theme.border,
                  },
                ]}
                onPress={() => navigation.navigate('MainTabs', { screen: 'Compass' })}
              >
                <Compass color={theme.iconi} size={14} />
                <Text style={[styles.emptyCtaText, { color: theme.textPrimary }]}>
                  Buka Kompas
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          filtered.map((item: ActivityRecord) => {
            const meta = getActivityTypeMeta(item.type);
            return (
              <View
                key={item.id}
                style={[
                  styles.card,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <View
                  style={[
                    styles.iconBadge,
                    { backgroundColor: `${meta.accent}1A` },
                  ]}
                >
                  {renderIcon(item.type, meta.accent)}
                </View>

                <View style={{ flex: 1 }}>
                  <View style={styles.cardTopRow}>
                    <View
                      style={[
                        styles.typeTag,
                        { backgroundColor: `${meta.accent}1A` },
                      ]}
                    >
                      <Text style={[styles.typeTagText, { color: meta.accent }]}>
                        {meta.label}
                      </Text>
                    </View>
                    <View style={styles.timeWrap}>
                      <Clock color={theme.textSecondary} size={11} />
                      <Text
                        style={[styles.timeText, { color: theme.textSecondary }]}
                      >
                        {formatActivityTimestamp(item.timestamp)}
                      </Text>
                    </View>
                  </View>

                  <Text style={[styles.itemTitle, { color: theme.textPrimary }]}>
                    {item.title}
                  </Text>
                  <Text
                    style={[styles.itemSummary, { color: theme.textSecondary }]}
                  >
                    {item.summary}
                  </Text>

                  {item.metrics ? (
                    <Text style={[styles.metricsText, { color: theme.accent }]}>
                      {item.metrics}
                    </Text>
                  ) : null}

                  {item.locationLabel ? (
                    <View style={styles.locRow}>
                      <MapPin color={theme.textSecondary} size={11} />
                      <Text
                        style={[styles.locText, { color: theme.textSecondary }]}
                        numberOfLines={1}
                      >
                        {item.locationLabel}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>
            );
          })
        )}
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
  headerTitle: { fontSize: 18, fontWeight: '700' },
  headerSub: { fontSize: 12, marginTop: 2 },
  clearBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterWrap: { paddingVertical: 12 },
  filterRow: { paddingHorizontal: 16, gap: 8 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterChipText: { fontSize: 12, fontWeight: '600' },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 32,
    gap: 12,
  },
  emptyCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 26,
    alignItems: 'center',
    marginTop: 8,
  },
  emptyIconWrap: {
    width: 58,
    height: 58,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', marginBottom: 6 },
  emptyDesc: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginBottom: 18,
  },
  emptyActions: { flexDirection: 'row', gap: 10 },
  emptyCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  emptyCtaText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
    gap: 8,
  },
  typeTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  typeTagText: { fontSize: 10, fontWeight: '700' },
  timeWrap: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  timeText: { fontSize: 11 },
  itemTitle: { fontSize: 14, fontWeight: '700', marginBottom: 2 },
  itemSummary: { fontSize: 12, lineHeight: 18 },
  metricsText: { fontSize: 11, fontWeight: '700', marginTop: 4 },
  locRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  locText: { fontSize: 11, flex: 1 },
});
