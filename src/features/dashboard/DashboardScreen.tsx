import React, { useEffect, useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  Bell,
  BookOpen,
  Calculator,
  Calendar,
  ChevronRight,
  Clock,
  Compass,
  Eye,
  Grid,
  History,
  Lightbulb,
  MapPin,
  RefreshCw,
  Sun,
  Sunrise,
  Sunset,
  VolumeX,
} from 'lucide-react-native';

import { ActivityType, useAppStore } from '../../store/useAppStore';
import { colors } from '../../constants/colors';
import { APP_VERSION_LABEL } from '../../constants/appVersion';
import {
  falakInsightsData,
  getDailyFalakInsightIndex,
} from '../../constants/falakInsights';
import { RunningText } from '../../components/ui/RunningText';
import { useLocation } from '../../hooks/useLocation';
import {
  calculateDailyAstronomy,
  calculateNextPrayerCountdown,
  calculateUpcomingRashdulQibla,
  formatPositiveDuration,
  getDefaultTimezone,
  getTimeZoneLabel,
} from '../../utils/falakMath';
import {
  AzanPlaybackState,
  stopAzanSound,
  subscribeAzanState,
} from '../../services/soundService';
import {
  formatActivityTimestamp,
  getActivityTypeMeta,
} from '../activity/ActivityHistoryScreen';

// --- HELPER UNTUK PASARAN JAWA ---
const getJavaneseDateFormatted = (date: Date) => {
  const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const months = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];
  const pasarans = ['Legi', 'Pahing', 'Pon', 'Wage', 'Kliwon'];

  const epoch = new Date(1970, 0, 1);
  const diffDays = Math.floor(
    (date.getTime() - epoch.getTime()) / (1000 * 60 * 60 * 24)
  );
  const pasaranIndex = (diffDays + 2) % 5;
  const pasaran = pasarans[pasaranIndex < 0 ? pasaranIndex + 5 : pasaranIndex];

  return `${days[date.getDay()]} (${pasaran.toLowerCase()}), ${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
};

// --- HELPER GREETING ---
const getGreeting = (hour: number) => {
  if (hour >= 3 && hour < 11) return 'Selamat Pagi';
  if (hour >= 11 && hour < 15) return 'Selamat Siang';
  if (hour >= 15 && hour < 18) return 'Selamat Sore';
  return 'Selamat Malam';
};

const formatTwoDigits = (n: number) => (n < 10 ? `0${n}` : `${n}`);

export const DashboardScreen = ({ navigation }: any) => {
  const { width: windowWidth } = useWindowDimensions();
  const isDarkMode = useAppStore((state) => state.isDarkMode);
  const theme = isDarkMode ? colors.dark : colors.light;
  const { location, refreshing, errorMsg, status, refetch } = useLocation();
  const calculationMethod = useAppStore((state) => state.calculationMethod);
  const notifications = useAppStore((state) => state.notifications);
  const activityHistory = useAppStore((state) => state.activityHistory);

  const [now, setNow] = useState(() => new Date());
  const [azanState, setAzanState] = useState<AzanPlaybackState>({
    isPlaying: false,
    prayerKey: null,
    audioLabel: null,
  });
  const [insightIndex, setInsightIndex] = useState(() =>
    getDailyFalakInsightIndex(new Date())
  );

  useEffect(() => {
    const unsubscribe = subscribeAzanState((st) => setAzanState(st));
    return unsubscribe;
  }, []);

  // Update Jam Real-Time (1 detik)
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const addressName =
    location?.addressName ||
    location?.cityName ||
    (location
      ? `${location.latitude.toFixed(4)}°, ${location.longitude.toFixed(4)}°`
      : status === 'denied'
      ? 'Izin lokasi ditolak • Ketuk untuk aktifkan'
      : status === 'services-disabled'
      ? 'GPS nonaktif • Ketuk untuk aktifkan'
      : errorMsg
      ? `${errorMsg} • Ketuk untuk coba lagi`
      : 'Mencari sinyal GPS...');

  const tz = getDefaultTimezone(now);

  // 1. Waktu Shalat, Countdown Positif & Jam Istiwa'
  const prayerCalc = useMemo(() => {
    if (!location) return null;
    return calculateNextPrayerCountdown(
      now,
      location.latitude,
      location.longitude,
      tz,
      calculationMethod
    );
  }, [now, location, tz, calculationMethod]);

  const timeIstiwaStr = useMemo(() => {
    const zuhur = prayerCalc?.todayTimes?.Zuhur;
    if (!zuhur || !zuhur.includes(':')) return "--:--:-- Istiwa'";
    const [zh, zm] = zuhur.split(':').map(Number);
    if (Number.isNaN(zh) || Number.isNaN(zm)) return "--:--:-- Istiwa'";

    const currentSec =
      now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    const zuhurSec = zh * 3600 + zm * 60;
    const normalizedIstiwa = (((12 * 3600 + (currentSec - zuhurSec)) % 86400) + 86400) % 86400;
    const iH = Math.floor(normalizedIstiwa / 3600);
    const iM = Math.floor((normalizedIstiwa % 3600) / 60);
    const iS = Math.floor(normalizedIstiwa % 60);
    return `${formatTwoDigits(iH)}:${formatTwoDigits(iM)}:${formatTwoDigits(iS)} Istiwa'`;
  }, [now, prayerCalc]);

  // 2. Astronomi Hari Ini (Terbit, Kulminasi, Terbenam, Azimut & Tinggi Matahari)
  // Memperbarui posisi matahari tiap 15 detik agar tetap responsif & ringan di Android
  const astroMinuteBucket = Math.floor(now.getTime() / 15000);
  const dailyAstronomy = useMemo(() => {
    if (!location) return null;
    return calculateDailyAstronomy(
      now,
      location.latitude,
      location.longitude,
      tz
    );
  }, [astroMinuteBucket, location?.latitude, location?.longitude, tz]);

  // 3. Agenda Falak (Rashdul Qibla Global & Lokal Tervalidasi)
  const agendaHourBucket = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${now.getHours()}`;
  const rashdulAgenda = useMemo(() => {
    return calculateUpcomingRashdulQibla(
      now,
      location?.latitude ?? null,
      location?.longitude ?? null,
      tz
    );
  }, [agendaHourBucket, location?.latitude, location?.longitude, tz]);

  const recentActivities = useMemo(
    () => activityHistory.slice(0, 3),
    [activityHistory]
  );

  const currentInsight =
    falakInsightsData[insightIndex % falakInsightsData.length];

  const userTzLabel = getTimeZoneLabel(tz);
  const timeFormatted = `${formatTwoDigits(now.getHours())}:${formatTwoDigits(now.getMinutes())}:${formatTwoDigits(now.getSeconds())} ${userTzLabel}`;
  const menuCardWidth = Math.max(140, (windowWidth - 44) / 2);

  const renderActivityIcon = (type: ActivityType, color: string) => {
    switch (type) {
      case 'hisab':
        return <Calculator color={color} size={16} />;
      case 'qibla':
        return <Compass color={color} size={16} />;
      case 'observation':
        return <Eye color={color} size={16} />;
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header Brand, Greeting & Notification Center Bell */}
        <View style={styles.headerRow}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={[styles.greetingText, { color: theme.textPrimary }]}>
              {getGreeting(now.getHours())}
            </Text>
            <Text style={[styles.brandSub, { color: theme.textSecondary }]}>
              e-Istiwaain {APP_VERSION_LABEL} • Falak & Arah Kiblat
            </Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => navigation?.navigate?.('NotificationCenter')}
            style={[
              styles.notifBtn,
              {
                backgroundColor: theme.surface,
                borderColor: unreadCount > 0 ? theme.accent : theme.border,
              },
            ]}
            accessibilityLabel="Buka Pusat Notifikasi"
          >
            <Bell color={theme.iconi} size={22} />
            {unreadCount > 0 && (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadBadgeText}>
                  {unreadCount > 99 ? '99+' : unreadCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {azanState.isPlaying && (
          <View style={styles.azanBanner}>
            <View style={{ flex: 1 }}>
              <Text style={styles.azanBannerTitle}>
                🕌 Adzan Sedang Berkumandang
              </Text>
              <Text style={styles.azanBannerSub}>{azanState.audioLabel}</Text>
            </View>
            <TouchableOpacity
              style={styles.azanBannerStopBtn}
              onPress={() => void stopAzanSound()}
            >
              <VolumeX color="#FFFFFF" size={14} />
              <Text style={styles.azanBannerStopText}>Hentikan</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* CARD UTAMA GREEN EMERALD */}
        <View style={[styles.mainCard, { backgroundColor: theme.cardPrimary }]}>
          <Text style={styles.cardDateText}>
            {getJavaneseDateFormatted(now)}
          </Text>

          {/* Jam Dual-Clock (Lokal & Istiwa') */}
          <View style={styles.clockRow}>
            <View style={styles.clockCol}>
              <Text style={styles.clockLabel}>
                Waktu Standar ({userTzLabel})
              </Text>
              <Text style={[styles.clockValueWIB, { color: theme.accent }]}>
                {timeFormatted}
              </Text>
            </View>

            <View style={[styles.clockCol, { alignItems: 'flex-end' }]}>
              <Text style={styles.clockLabel}>Waktu Istiwa'</Text>
              <Text style={styles.clockValueIstiwa}>{timeIstiwaStr}</Text>
            </View>
          </View>

          {/* Countdown Shalat Positif (tanpa tanda minus) */}
          <View style={styles.countdownSection}>
            <Text style={styles.countdownSub}>
              {prayerCalc
                ? `Jadwal Berikutnya • ${prayerCalc.time}${
                    prayerCalc.isTomorrow ? ' (Besok)' : ''
                  }`
                : 'Menunggu koordinat GPS untuk jadwal shalat...'}
            </Text>
            <Text style={[styles.countdownMain, { color: theme.accent }]}>
              {prayerCalc
                ? `${prayerCalc.countdown} menuju ${prayerCalc.name}`
                : '--:--:--'}
            </Text>
          </View>

          {/* Baris Lokasi (Running Text / Marquee & Ketuk Refresh) */}
          <TouchableOpacity
            style={styles.locationContainer}
            activeOpacity={0.8}
            onPress={() => void refetch({ interactive: true })}
          >
            <MapPin color={theme.accent} size={18} style={styles.pinIcon} />
            <RunningText text={addressName} style={styles.locationText} />
            <RefreshCw
              color="rgba(255, 255, 255, 0.8)"
              size={15}
              style={{ marginLeft: 8, opacity: refreshing ? 0.45 : 1 }}
            />
          </TouchableOpacity>
        </View>

        {/* SECTION LAYANAN UTAMA */}
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
          Layanan Utama
        </Text>

        {/* 2x2 GRID CARD */}
        <View style={styles.gridContainer}>
          <TouchableOpacity
            style={[
              styles.menuCard,
              {
                width: menuCardWidth,
                backgroundColor: theme.surface,
                borderColor: theme.border,
              },
            ]}
            activeOpacity={0.8}
            onPress={() => navigation?.navigate?.('Hisab')}
          >
            <View
              style={[
                styles.iconCircle,
                { backgroundColor: `${theme.primary}15` },
              ]}
            >
              <Calculator color={theme.iconi} size={26} />
            </View>
            <Text style={[styles.menuTitle, { color: theme.textPrimary }]}>
              Hisab Istiwa'ani
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.menuCard,
              {
                width: menuCardWidth,
                backgroundColor: theme.surface,
                borderColor: theme.border,
              },
            ]}
            activeOpacity={0.8}
            onPress={() => navigation?.navigate?.('Compass')}
          >
            <View
              style={[
                styles.iconCircle,
                { backgroundColor: `${theme.primary}15` },
              ]}
            >
              <Compass color={theme.iconi} size={26} />
            </View>
            <Text style={[styles.menuTitle, { color: theme.textPrimary }]}>
              Kompas Arah Kiblat
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.menuCard,
              {
                width: menuCardWidth,
                backgroundColor: theme.surface,
                borderColor: theme.border,
              },
            ]}
            activeOpacity={0.8}
            onPress={() => navigation?.navigate?.('Modules')}
          >
            <View
              style={[
                styles.iconCircle,
                { backgroundColor: `${theme.primary}15` },
              ]}
            >
              <BookOpen color={theme.iconi} size={26} />
            </View>
            <Text style={[styles.menuTitle, { color: theme.textPrimary }]}>
              Modul Arah Kiblat
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.menuCard,
              {
                width: menuCardWidth,
                backgroundColor: theme.surface,
                borderColor: theme.border,
              },
            ]}
            activeOpacity={0.8}
            onPress={() => navigation?.navigate?.('Komponen')}
          >
            <View
              style={[
                styles.iconCircle,
                { backgroundColor: `${theme.primary}15` },
              ]}
            >
              <Grid color={theme.iconi} size={26} />
            </View>
            <Text style={[styles.menuTitle, { color: theme.textPrimary }]}>
              Komponen Istiwa'ani
            </Text>
          </TouchableOpacity>
        </View>

        {/* WIDGET C: ASTRONOMI HARI INI */}
        <View style={styles.widgetSectionHeader}>
          <View style={styles.widgetTitleGroup}>
            <Sun color={theme.accent} size={18} />
            <Text style={[styles.widgetTitle, { color: theme.textPrimary }]}>
              Astronomi Hari Ini
            </Text>
          </View>
          {dailyAstronomy && (
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: dailyAstronomy.isSunAboveHorizon
                    ? 'rgba(16, 185, 129, 0.14)'
                    : isDarkMode
                    ? 'rgba(148, 163, 184, 0.16)'
                    : '#F3F4F6',
                },
              ]}
            >
              <Text
                style={[
                  styles.statusBadgeText,
                  {
                    color: dailyAstronomy.isSunAboveHorizon
                      ? '#10B981'
                      : theme.textSecondary,
                  },
                ]}
              >
                {dailyAstronomy.isSunAboveHorizon
                  ? 'Di Atas Ufuk'
                  : 'Di Bawah Ufuk'}
              </Text>
            </View>
          )}
        </View>

        <View
          style={[
            styles.widgetCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          {dailyAstronomy ? (
            <>
              <View style={styles.astroTimesRow}>
                <View
                  style={[
                    styles.astroTimeBox,
                    {
                      backgroundColor: isDarkMode
                        ? 'rgba(255,255,255,0.04)'
                        : '#F8FAFC',
                      borderColor: theme.border,
                    },
                  ]}
                >
                  <Sunrise color={theme.accent} size={16} />
                  <Text
                    style={[
                      styles.astroMiniLabel,
                      { color: theme.textSecondary },
                    ]}
                  >
                    Terbit
                  </Text>
                  <Text
                    style={[
                      styles.astroTimeValue,
                      { color: theme.textPrimary },
                    ]}
                  >
                    {dailyAstronomy.sunrise ?? '--:--'}
                  </Text>
                </View>

                <View
                  style={[
                    styles.astroTimeBox,
                    {
                      backgroundColor: isDarkMode
                        ? 'rgba(255,255,255,0.04)'
                        : '#F8FAFC',
                      borderColor: theme.border,
                    },
                  ]}
                >
                  <Sun color="#F59E0B" size={16} />
                  <Text
                    style={[
                      styles.astroMiniLabel,
                      { color: theme.textSecondary },
                    ]}
                  >
                    Kulminasi
                  </Text>
                  <Text
                    style={[
                      styles.astroTimeValue,
                      { color: theme.textPrimary },
                    ]}
                  >
                    {dailyAstronomy.transit}
                  </Text>
                </View>

                <View
                  style={[
                    styles.astroTimeBox,
                    {
                      backgroundColor: isDarkMode
                        ? 'rgba(255,255,255,0.04)'
                        : '#F8FAFC',
                      borderColor: theme.border,
                    },
                  ]}
                >
                  <Sunset color="#EA580C" size={16} />
                  <Text
                    style={[
                      styles.astroMiniLabel,
                      { color: theme.textSecondary },
                    ]}
                  >
                    Terbenam
                  </Text>
                  <Text
                    style={[
                      styles.astroTimeValue,
                      { color: theme.textPrimary },
                    ]}
                  >
                    {dailyAstronomy.sunset ?? '--:--'}
                  </Text>
                </View>
              </View>

              <View
                style={[styles.astroDivider, { backgroundColor: theme.border }]}
              />

              <View style={styles.astroMetricsRow}>
                <View style={styles.astroMetricCol}>
                  <Text
                    style={[
                      styles.astroMetricLabel,
                      { color: theme.textSecondary },
                    ]}
                  >
                    Azimut Matahari
                  </Text>
                  <Text
                    style={[
                      styles.astroMetricVal,
                      { color: isDarkMode ? theme.accent : theme.primary },
                    ]}
                  >
                    {dailyAstronomy.azimuthFormatted}
                  </Text>
                  <Text
                    style={[
                      styles.astroMetricSub,
                      { color: theme.textSecondary },
                    ]}
                    numberOfLines={1}
                  >
                    {dailyAstronomy.azimuthCardinal}
                  </Text>
                </View>

                <View
                  style={[
                    styles.verticalDivider,
                    { backgroundColor: theme.border },
                  ]}
                />

                <View style={styles.astroMetricCol}>
                  <Text
                    style={[
                      styles.astroMetricLabel,
                      { color: theme.textSecondary },
                    ]}
                  >
                    Tinggi Matahari
                  </Text>
                  <Text
                    style={[
                      styles.astroMetricVal,
                      { color: isDarkMode ? theme.accent : theme.primary },
                    ]}
                  >
                    {dailyAstronomy.altitudeFormatted}
                  </Text>
                  <Text
                    style={[
                      styles.astroMetricSub,
                      { color: theme.textSecondary },
                    ]}
                    numberOfLines={1}
                  >
                    Deklinasi{' '}
                    {dailyAstronomy.declinationDeg >= 0 ? '+' : ''}
                    {dailyAstronomy.declinationDeg.toFixed(1)}° •{' '}
                    {dailyAstronomy.tzLabel}
                  </Text>
                </View>
              </View>
            </>
          ) : (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => void refetch({ interactive: true })}
              style={styles.widgetEmptyBox}
            >
              <MapPin color={theme.accent} size={22} />
              <Text
                style={[styles.widgetEmptyTitle, { color: theme.textPrimary }]}
              >
                Data GPS Diperlukan
              </Text>
              <Text
                style={[
                  styles.widgetEmptyDesc,
                  { color: theme.textSecondary },
                ]}
              >
                Aktifkan GPS untuk menghitung waktu terbit, kulminasi, terbenam, azimut, dan tinggi Matahari di lokasi Anda. Ketuk untuk memuat ulang.
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* WIDGET D: AGENDA FALAK (RASHDUL QIBLA) */}
        <View style={styles.widgetSectionHeader}>
          <View style={styles.widgetTitleGroup}>
            <Calendar color={theme.iconi} size={18} />
            <Text style={[styles.widgetTitle, { color: theme.textPrimary }]}>
              Agenda Falak
            </Text>
          </View>
          <TouchableOpacity
            style={styles.sectionLinkBtn}
            onPress={() => navigation?.navigate?.('FalakAgenda')}
          >
            <Text
              style={[
                styles.sectionLinkText,
                { color: isDarkMode ? theme.accent : theme.primary },
              ]}
            >
              Lihat Agenda
            </Text>
            <ChevronRight
              color={isDarkMode ? theme.accent : theme.primary}
              size={15}
            />
          </TouchableOpacity>
        </View>

        <View
          style={[
            styles.widgetCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          {rashdulAgenda.primaryEvent ? (
            <>
              <View style={styles.agendaTopRow}>
                <View
                  style={[
                    styles.agendaPill,
                    {
                      backgroundColor:
                        rashdulAgenda.primaryEvent.type === 'global'
                          ? 'rgba(245, 158, 11, 0.16)'
                          : `${theme.primary}18`,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.agendaPillText,
                      {
                        color:
                          rashdulAgenda.primaryEvent.type === 'global'
                            ? '#D97706'
                            : isDarkMode
                            ? '#93C5FD'
                            : theme.primary,
                      },
                    ]}
                  >
                    {rashdulAgenda.primaryEvent.type === 'global'
                      ? "Istiwa' A'zham • Global"
                      : 'Rashdul Qibla • Lokal'}
                  </Text>
                </View>

                <View style={styles.agendaCountdownPill}>
                  <Clock color="#F59E0B" size={12} />
                  <Text style={styles.agendaCountdownText}>
                    {formatPositiveDuration(
                      rashdulAgenda.primaryEvent.timestamp,
                      now.getTime(),
                      true
                    )}
                  </Text>
                </View>
              </View>

              <Text
                style={[styles.agendaEventTitle, { color: theme.textPrimary }]}
              >
                {rashdulAgenda.primaryEvent.title}
              </Text>
              <Text
                style={[
                  styles.agendaEventDateTime,
                  { color: theme.textSecondary },
                ]}
              >
                {rashdulAgenda.primaryEvent.dateFormatted} •{' '}
                <Text style={{ color: theme.accent, fontWeight: '700' }}>
                  {rashdulAgenda.primaryEvent.timeFormatted}
                </Text>
              </Text>

              {rashdulAgenda.nextGlobal &&
                rashdulAgenda.primaryEvent.id !==
                  rashdulAgenda.nextGlobal.id && (
                  <Text
                    style={[
                      styles.agendaSubHint,
                      { color: theme.textSecondary },
                    ]}
                  >
                    Istiwa' A'zham berikutnya:{' '}
                    {rashdulAgenda.nextGlobal.dateFormatted} (
                    {rashdulAgenda.nextGlobal.timeFormatted})
                  </Text>
                )}

              <View style={styles.agendaActionsRow}>
                <TouchableOpacity
                  activeOpacity={0.82}
                  onPress={() => navigation?.navigate?.('FalakAgenda')}
                  style={[
                    styles.agendaPrimaryBtn,
                    { backgroundColor: theme.primary },
                  ]}
                >
                  <Text style={styles.agendaPrimaryBtnText}>Lihat Agenda</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.82}
                  onPress={() =>
                    navigation?.navigate?.('Modules', {
                      moduleId: 'rashdul-qibla',
                    })
                  }
                  style={[
                    styles.agendaSecondaryBtn,
                    { borderColor: theme.border },
                  ]}
                >
                  <BookOpen color={theme.iconi} size={14} />
                  <Text
                    style={[
                      styles.agendaSecondaryBtnText,
                      { color: theme.textPrimary },
                    ]}
                  >
                    Modul Rashdul Qibla
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <View style={styles.widgetEmptyBox}>
              <Calendar color={theme.textSecondary} size={22} />
              <Text
                style={[styles.widgetEmptyTitle, { color: theme.textPrimary }]}
              >
                Agenda Belum Tersedia
              </Text>
              <Text
                style={[
                  styles.widgetEmptyDesc,
                  { color: theme.textSecondary },
                ]}
              >
                Belum ada hasil validasi agenda Rashdul Qibla. Pastikan waktu perangkat dan GPS aktif.
              </Text>
            </View>
          )}
        </View>

        {/* WIDGET E: AKTIVITAS TERAKHIR */}
        <View style={styles.widgetSectionHeader}>
          <View style={styles.widgetTitleGroup}>
            <History color={theme.iconi} size={18} />
            <Text style={[styles.widgetTitle, { color: theme.textPrimary }]}>
              Aktivitas Terakhir
            </Text>
          </View>
          <TouchableOpacity
            style={styles.sectionLinkBtn}
            onPress={() => navigation?.navigate?.('ActivityHistory')}
          >
            <Text
              style={[
                styles.sectionLinkText,
                { color: isDarkMode ? theme.accent : theme.primary },
              ]}
            >
              Lihat Semua
            </Text>
            <ChevronRight
              color={isDarkMode ? theme.accent : theme.primary}
              size={15}
            />
          </TouchableOpacity>
        </View>

        <View
          style={[
            styles.widgetCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          {recentActivities.length > 0 ? (
            recentActivities.map((act, idx) => {
              const meta = getActivityTypeMeta(act.type);
              return (
                <View
                  key={act.id}
                  style={[
                    styles.activityItem,
                    idx < recentActivities.length - 1 && {
                      borderBottomWidth: 1,
                      borderBottomColor: theme.border,
                      paddingBottom: 12,
                      marginBottom: 12,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.activityIconWrap,
                      { backgroundColor: `${meta.accent}1A` },
                    ]}
                  >
                    {renderActivityIcon(act.type, meta.accent)}
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.activityHeaderRow}>
                      <Text
                        style={[
                          styles.activityTitle,
                          { color: theme.textPrimary },
                        ]}
                        numberOfLines={1}
                      >
                        {act.title}
                      </Text>
                      <Text
                        style={[
                          styles.activityTime,
                          { color: theme.textSecondary },
                        ]}
                      >
                        {formatActivityTimestamp(act.timestamp)}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.activitySummary,
                        { color: theme.textSecondary },
                      ]}
                      numberOfLines={2}
                    >
                      {act.summary}
                    </Text>
                  </View>
                </View>
              );
            })
          ) : (
            <View style={styles.widgetEmptyBox}>
              <History color={theme.textSecondary} size={22} />
              <Text
                style={[styles.widgetEmptyTitle, { color: theme.textPrimary }]}
              >
                Belum Ada Aktivitas Tercatat
              </Text>
              <Text
                style={[
                  styles.widgetEmptyDesc,
                  { color: theme.textSecondary },
                ]}
              >
                Riwayat perhitungan Hisab Istiwa'ani, pengukuran Kompas Kiblat, dan observasi Anda akan tampil otomatis di sini.
              </Text>
            </View>
          )}
        </View>

        {/* WIDGET F: FALAK INSIGHT */}
        <View style={styles.widgetSectionHeader}>
          <View style={styles.widgetTitleGroup}>
            <Lightbulb color={theme.accent} size={18} />
            <Text style={[styles.widgetTitle, { color: theme.textPrimary }]}>
              Falak Insight
            </Text>
          </View>
          <TouchableOpacity
            style={styles.sectionLinkBtn}
            onPress={() =>
              setInsightIndex((prev) => (prev + 1) % falakInsightsData.length)
            }
          >
            <RefreshCw color={theme.textSecondary} size={13} />
            <Text
              style={[styles.sectionLinkText, { color: theme.textSecondary }]}
            >
              Berikutnya
            </Text>
          </TouchableOpacity>
        </View>

        <View
          style={[
            styles.insightCard,
            {
              backgroundColor: theme.surface,
              borderColor: isDarkMode ? theme.border : `${theme.primary}30`,
            },
          ]}
        >
          <View style={styles.insightTopRow}>
            <View
              style={[
                styles.insightTag,
                { backgroundColor: 'rgba(245, 158, 11, 0.16)' },
              ]}
            >
              <Text style={styles.insightTagText}>{currentInsight.tag}</Text>
            </View>
            <Text
              style={[styles.insightSource, { color: theme.textSecondary }]}
              numberOfLines={1}
            >
              {currentInsight.sourceLabel}
            </Text>
          </View>

          <Text style={[styles.insightTitle, { color: theme.textPrimary }]}>
            {currentInsight.title}
          </Text>
          <Text style={[styles.insightBody, { color: theme.textSecondary }]}>
            {currentInsight.summary}
          </Text>

          <TouchableOpacity
            activeOpacity={0.82}
            onPress={() =>
              navigation?.navigate?.(
                currentInsight.targetScreen,
                currentInsight.targetParams
              )
            }
            style={[
              styles.insightBtn,
              { backgroundColor: `${theme.primary}15` },
            ]}
          >
            <Text
              style={[
                styles.insightBtnText,
                { color: isDarkMode ? theme.accent : theme.primary },
              ]}
            >
              Pelajari Lebih Lanjut
            </Text>
            <ChevronRight
              color={isDarkMode ? theme.accent : theme.primary}
              size={15}
            />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: 16, paddingTop: 50, paddingBottom: 40 },

  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  greetingText: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  brandSub: {
    fontSize: 12,
    marginTop: 2,
    fontWeight: '500',
  },
  notifBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  unreadBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 19,
    height: 19,
    borderRadius: 10,
    backgroundColor: '#EF4444',
    paddingHorizontal: 4,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  unreadBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  azanBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#09473E',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#F59E0B',
    gap: 10,
  },
  azanBannerTitle: {
    color: '#FDE68A',
    fontSize: 13,
    fontWeight: 'bold',
  },
  azanBannerSub: {
    color: '#E2E8F0',
    fontSize: 11,
    marginTop: 1,
  },
  azanBannerStopBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EF4444',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  azanBannerStopText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: 'bold',
  },

  // CARD UTAMA
  mainCard: {
    backgroundColor: '#006C4E',
    borderRadius: 24,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  cardDateText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 16,
  },
  clockRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  clockCol: {
    flex: 1,
  },
  clockLabel: {
    color: 'rgba(255, 255, 255, 0.75)',
    fontSize: 12,
    marginBottom: 4,
  },
  clockValueWIB: {
    color: '#F59E0B',
    fontSize: 18,
    fontWeight: 'bold',
  },
  clockValueIstiwa: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  countdownSection: {
    marginBottom: 18,
  },
  countdownSub: {
    color: 'rgba(255, 255, 255, 0.75)',
    fontSize: 12,
  },
  countdownMain: {
    color: '#F59E0B',
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 2,
  },

  // LOCATION BAR WITH MARQUEE
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  pinIcon: {
    marginRight: 8,
  },
  locationText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '500',
  },

  // LAYANAN UTAMA GRID
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 14,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 22,
  },
  menuCard: {
    borderWidth: 1.5,
    borderRadius: 20,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 82,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    flex: 1,
    lineHeight: 18,
  },

  // SHARED WIDGET SECTION HEADERS & CARDS
  widgetSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    marginTop: 4,
  },
  widgetTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  widgetTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  sectionLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
  },
  sectionLinkText: {
    fontSize: 12,
    fontWeight: '700',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  widgetCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    marginBottom: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
  },
  widgetEmptyBox: {
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    gap: 6,
  },
  widgetEmptyTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  widgetEmptyDesc: {
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },

  // ASTRONOMI HARI INI
  astroTimesRow: {
    flexDirection: 'row',
    gap: 8,
  },
  astroTimeBox: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 4,
  },
  astroMiniLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  astroTimeValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  astroDivider: {
    height: 1,
    width: '100%',
    marginVertical: 14,
  },
  astroMetricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  astroMetricCol: {
    flex: 1,
    paddingHorizontal: 4,
  },
  verticalDivider: {
    width: 1,
    height: 44,
    marginHorizontal: 10,
  },
  astroMetricLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 3,
  },
  astroMetricVal: {
    fontSize: 18,
    fontWeight: '800',
  },
  astroMetricSub: {
    fontSize: 11,
    marginTop: 2,
  },

  // AGENDA FALAK
  agendaTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
    flexWrap: 'wrap',
  },
  agendaPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  agendaPillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  agendaCountdownPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  agendaCountdownText: {
    color: '#D97706',
    fontSize: 11,
    fontWeight: '700',
  },
  agendaEventTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  agendaEventDateTime: {
    fontSize: 13,
    marginBottom: 4,
  },
  agendaSubHint: {
    fontSize: 11,
    marginTop: 2,
  },
  agendaActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  agendaPrimaryBtn: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  agendaPrimaryBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  agendaSecondaryBtn: {
    flex: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  agendaSecondaryBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },

  // AKTIVITAS TERAKHIR
  activityItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  activityIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  activityHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 2,
  },
  activityTitle: {
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
  },
  activityTime: {
    fontSize: 11,
  },
  activitySummary: {
    fontSize: 12,
    lineHeight: 17,
  },

  // FALAK INSIGHT
  insightCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
  },
  insightTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  },
  insightTag: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  insightTagText: {
    color: '#D97706',
    fontSize: 10,
    fontWeight: '700',
  },
  insightSource: {
    fontSize: 11,
    flex: 1,
    textAlign: 'right',
  },
  insightTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 6,
  },
  insightBody: {
    fontSize: 12,
    lineHeight: 19,
    marginBottom: 14,
  },
  insightBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
  },
  insightBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
