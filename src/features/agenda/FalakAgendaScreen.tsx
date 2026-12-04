import React, { useEffect, useMemo, useState } from 'react';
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
  BookOpen,
  Calculator,
  Calendar,
  Clock,
  Compass,
  Info,
  MapPin,
  Sun,
} from 'lucide-react-native';

import { useAppStore } from '../../store/useAppStore';
import { colors } from '../../constants/colors';
import { useLocation } from '../../hooks/useLocation';
import {
  calculateUpcomingRashdulQibla,
  formatPositiveDuration,
  getDefaultTimezone,
} from '../../utils/falakMath';

export const FalakAgendaScreen = () => {
  const navigation = useNavigation<any>();
  const isDarkMode = useAppStore((state) => state.isDarkMode);
  const theme = isDarkMode ? colors.dark : colors.light;
  const { location } = useLocation();

  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const dayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${now.getHours()}`;
  const agenda = useMemo(() => {
    const tz = getDefaultTimezone(now);
    return calculateUpcomingRashdulQibla(
      now,
      location?.latitude ?? null,
      location?.longitude ?? null,
      tz
    );
    // Recompute agenda schedule hourly or when location changes; countdown updates every second
  }, [dayKey, location?.latitude, location?.longitude]);

  const primary = agenda.primaryEvent;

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
            Agenda Falak
          </Text>
          <Text style={[styles.headerSub, { color: theme.textSecondary }]}>
            Jadwal Pengamatan Rashdul Qibla Tervalidasi
          </Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Active Location Chip */}
        <View
          style={[
            styles.locationBanner,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <MapPin color={theme.accent} size={16} />
          <Text
            style={[styles.locationText, { color: theme.textSecondary }]}
            numberOfLines={2}
          >
            {location
              ? `${location.addressName || location.cityName || 'Lokasi GPS'} (${location.latitude.toFixed(4)}°, ${location.longitude.toFixed(4)}°)`
              : 'Koordinat GPS belum tersedia — menampilkan jadwal Rashdul Qibla Global (Istiwa\' A\'zham) berdasarkan zona waktu perangkat.'}
          </Text>
        </View>

        {/* Primary Highlight Card */}
        {primary ? (
          <View
            style={[
              styles.heroCard,
              { backgroundColor: theme.cardPrimary },
            ]}
          >
            <View style={styles.heroBadgeRow}>
              <View style={styles.heroBadge}>
                <Sun color="#F59E0B" size={14} />
                <Text style={styles.heroBadgeText}>
                  {primary.type === 'global'
                    ? 'ISTIWA\' A\'ZHAM (GLOBAL)'
                    : 'RASHDUL QIBLA LOKAL'}
                </Text>
              </View>
            </View>

            <Text style={styles.heroTitle}>{primary.title}</Text>
            <Text style={styles.heroSubtitle}>{primary.subtitle}</Text>

            <View style={styles.heroMetaGrid}>
              <View style={styles.heroMetaBox}>
                <View style={styles.metaLabelRow}>
                  <Calendar color="rgba(255,255,255,0.75)" size={13} />
                  <Text style={styles.heroMetaLabel}>Tanggal</Text>
                </View>
                <Text style={styles.heroMetaVal}>{primary.dateFormatted}</Text>
              </View>

              <View style={styles.heroMetaBox}>
                <View style={styles.metaLabelRow}>
                  <Clock color="rgba(255,255,255,0.75)" size={13} />
                  <Text style={styles.heroMetaLabel}>Waktu Pengamatan</Text>
                </View>
                <Text style={[styles.heroMetaVal, { color: '#F59E0B' }]}>
                  {primary.timeFullFormatted}
                </Text>
              </View>
            </View>

            <View style={styles.heroCountdownBox}>
              <Text style={styles.heroCountdownLabel}>
                Hitung Mundur Menuju Peristiwa
              </Text>
              <Text style={styles.heroCountdownValue}>
                {formatPositiveDuration(primary.timestamp, now.getTime(), true)}
              </Text>
            </View>

            <Text style={styles.heroGuidance}>{primary.shadowGuidance}</Text>
            <Text style={styles.heroValidation}>{primary.validationNote}</Text>
          </View>
        ) : (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <Sun color={theme.accent} size={32} />
            <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
              Belum Ada Agenda Tervalidasi
            </Text>
            <Text style={[styles.emptyDesc, { color: theme.textSecondary }]}>
              Aktifkan GPS perangkat agar perhitungan Rashdul Qibla lokal dan global dapat divalidasi secara astronomis.
            </Text>
          </View>
        )}

        {/* Quick Action Buttons */}
        <View style={styles.actionRow}>
          <TouchableOpacity
            activeOpacity={0.82}
            onPress={() =>
              navigation.navigate('Modules', { moduleId: 'rashdul-qibla' })
            }
            style={[
              styles.actionBtn,
              { backgroundColor: theme.primary },
            ]}
          >
            <BookOpen color="#FFFFFF" size={16} />
            <Text style={styles.actionBtnText}>Modul Rashdul Qibla</Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.82}
            onPress={() => navigation.navigate('MainTabs', { screen: 'Hisab' })}
            style={[
              styles.actionBtn,
              {
                backgroundColor: theme.surface,
                borderWidth: 1,
                borderColor: theme.border,
              },
            ]}
          >
            <Calculator color={theme.iconi} size={16} />
            <Text
              style={[styles.actionBtnText, { color: theme.textPrimary }]}
            >
              Hisab Istiwa'ani
            </Text>
          </TouchableOpacity>
        </View>

        {/* All Upcoming Validated Events */}
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
          Jadwal Pengamatan Mendatang
        </Text>

        {agenda.upcomingEvents.map((ev) => {
          const isGlobal = ev.type === 'global';
          return (
            <View
              key={ev.id}
              style={[
                styles.eventCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <View style={styles.eventHeader}>
                <View
                  style={[
                    styles.typePill,
                    {
                      backgroundColor: isGlobal
                        ? 'rgba(245, 158, 11, 0.16)'
                        : `${theme.primary}18`,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.typePillText,
                      {
                        color: isGlobal
                          ? '#D97706'
                          : isDarkMode
                          ? '#93C5FD'
                          : theme.primary,
                      },
                    ]}
                  >
                    {isGlobal ? 'Global • Istiwa\' A\'zham' : 'Lokal • Harian'}
                  </Text>
                </View>

                <Text
                  style={[
                    styles.countdownMini,
                    { color: isDarkMode ? theme.accent : theme.primary },
                  ]}
                >
                  {formatPositiveDuration(ev.timestamp, now.getTime(), true)}
                </Text>
              </View>

              <Text style={[styles.eventTitle, { color: theme.textPrimary }]}>
                {ev.title}
              </Text>
              <Text style={[styles.eventDateTime, { color: theme.accent }]}>
                {ev.dateFormatted} • {ev.timeFormatted}
              </Text>
              <Text
                style={[styles.eventDesc, { color: theme.textSecondary }]}
              >
                {ev.shadowGuidance}
              </Text>

              <View
                style={[
                  styles.validationChip,
                  {
                    backgroundColor: isDarkMode
                      ? 'rgba(255,255,255,0.05)'
                      : '#F3F4F6',
                  },
                ]}
              >
                <Compass color={theme.textSecondary} size={13} />
                <Text
                  style={[
                    styles.validationChipText,
                    { color: theme.textSecondary },
                  ]}
                >
                  {ev.validationNote}
                </Text>
              </View>
            </View>
          );
        })}

        <View
          style={[
            styles.noteBox,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Info color={theme.textSecondary} size={15} />
          <Text style={[styles.noteText, { color: theme.textSecondary }]}>
            Seluruh tanggal dan waktu Rashdul Qibla dihitung secara dinamis dari ephemeris Matahari (Jean Meeus) dan divalidasi terhadap deklinasi Ka'bah (+21.4225° LU) serta tinggi Matahari di atas ufuk.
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
  headerTitle: { fontSize: 18, fontWeight: '700' },
  headerSub: { fontSize: 12, marginTop: 2 },
  scrollContent: {
    padding: 16,
    paddingBottom: 36,
    gap: 14,
  },
  locationBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  locationText: { flex: 1, fontSize: 12, lineHeight: 17 },
  heroCard: {
    borderRadius: 20,
    padding: 18,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
  },
  heroBadgeRow: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  heroBadgeText: {
    color: '#FDE68A',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '700',
  },
  heroSubtitle: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12,
    marginTop: 3,
    marginBottom: 14,
  },
  heroMetaGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  heroMetaBox: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 12,
    padding: 10,
  },
  metaLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 4,
  },
  heroMetaLabel: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 11,
  },
  heroMetaVal: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  heroCountdownBox: {
    backgroundColor: 'rgba(0,0,0,0.22)',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: 'center',
    marginBottom: 12,
  },
  heroCountdownLabel: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 11,
  },
  heroCountdownValue: {
    color: '#F59E0B',
    fontSize: 20,
    fontWeight: '800',
    marginTop: 2,
  },
  heroGuidance: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 12,
    lineHeight: 18,
  },
  heroValidation: {
    color: 'rgba(255,255,255,0.68)',
    fontSize: 11,
    marginTop: 8,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 14,
  },
  actionBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 4,
  },
  eventCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 6,
  },
  eventHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  typePill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  typePillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  countdownMini: {
    fontSize: 11,
    fontWeight: '700',
  },
  eventTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  eventDateTime: {
    fontSize: 13,
    fontWeight: '600',
  },
  eventDesc: {
    fontSize: 12,
    lineHeight: 18,
  },
  validationChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginTop: 2,
  },
  validationChipText: {
    fontSize: 11,
    flex: 1,
  },
  emptyCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700' },
  emptyDesc: { fontSize: 13, textAlign: 'center', lineHeight: 19 },
  noteBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  noteText: { flex: 1, fontSize: 11, lineHeight: 16 },
});
