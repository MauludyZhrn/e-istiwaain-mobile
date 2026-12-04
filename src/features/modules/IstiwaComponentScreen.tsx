import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ArrowLeft, Layers, ShieldCheck, Wrench } from 'lucide-react-native';

import { useAppStore } from '../../store/useAppStore';
import { colors } from '../../constants/colors';
import {
  istiwaComponentsData,
  IstiwaComponentItem,
} from '../../constants/istiwaComponentsData';

export const IstiwaComponentScreen = () => {
  const navigation = useNavigation();
  const isDarkMode = useAppStore((state) => state.isDarkMode);
  const theme = isDarkMode ? colors.dark : colors.light;

  const specAccent = isDarkMode ? '#60A5FA' : theme.primary;
  const sectionLabelColor = isDarkMode ? theme.accent : theme.primary;

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      {/* Header Navigasi */}
      <View
        style={[
          styles.topBar,
          { backgroundColor: theme.surface, borderBottomColor: theme.border },
        ]}
      >
        <TouchableOpacity
          style={[
            styles.backButton,
            { backgroundColor: `${theme.primary}15` },
          ]}
          onPress={() => navigation.goBack()}
          accessibilityLabel="Kembali"
        >
          <ArrowLeft color={theme.iconi} size={20} />
        </TouchableOpacity>
        <Text style={[styles.topBarTitle, { color: theme.textPrimary }]}>
          Komponen Istiwa'ani
        </Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Banner Ringkasan */}
        <View
          style={[styles.bannerCard, { backgroundColor: theme.cardPrimary }]}
        >
          <Layers color={theme.accent} size={30} />
          <Text style={styles.bannerTitle}>Anatomi Instrumen Istiwa'ani</Text>
          <Text style={styles.bannerDesc}>
            Pengenalan bagian-bagian fisik alat ukur matahari (gnomon surya)
            beserta standar operasional kalibrasi di lapangan.
          </Text>
        </View>

        {/* Daftar Komponen */}
        <Text style={[styles.sectionTitle, { color: sectionLabelColor }]}>
          DAFTAR KOMPONEN UTAMA
        </Text>

        {istiwaComponentsData.map(
          (item: IstiwaComponentItem, index: number) => (
            <View
              key={item.id}
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <View style={styles.cardHeader}>
                <View
                  style={[
                    styles.numberBadge,
                    { backgroundColor: theme.primary },
                  ]}
                >
                  <Text style={styles.numberText}>{index + 1}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[styles.componentName, { color: theme.textPrimary }]}
                  >
                    {item.name}
                  </Text>
                  <Text style={[styles.arabicName, { color: theme.accent }]}>
                    {item.arabicName}
                  </Text>
                </View>
              </View>

              <Text
                style={[styles.functionText, { color: theme.textSecondary }]}
              >
                {item.functionText}
              </Text>

              {/* Spesifikasi */}
              <View
                style={[
                  styles.infoBox,
                  {
                    backgroundColor: theme.background,
                    borderLeftColor: specAccent,
                  },
                ]}
              >
                <View style={styles.infoRow}>
                  <Wrench
                    color={specAccent}
                    size={15}
                    style={{ marginRight: 8 }}
                  />
                  <Text style={[styles.infoLabel, { color: specAccent }]}>
                    Spesifikasi Fisik:
                  </Text>
                </View>
                <Text
                  style={[styles.infoValue, { color: theme.textSecondary }]}
                >
                  {item.specs}
                </Text>
              </View>

              {/* SOP Penggunaan */}
              <View
                style={[
                  styles.infoBox,
                  {
                    backgroundColor: theme.background,
                    borderLeftColor: '#10B981',
                  },
                ]}
              >
                <View style={styles.infoRow}>
                  <ShieldCheck
                    color="#10B981"
                    size={15}
                    style={{ marginRight: 8 }}
                  />
                  <Text style={[styles.infoLabel, { color: '#10B981' }]}>
                    SOP & Kalibrasi:
                  </Text>
                </View>
                <Text
                  style={[styles.infoValue, { color: theme.textSecondary }]}
                >
                  {item.sopText}
                </Text>
              </View>
            </View>
          )
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  topBarTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  bannerCard: {
    borderRadius: 18,
    padding: 18,
    marginBottom: 20,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.14,
    shadowRadius: 6,
  },
  bannerTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    marginTop: 10,
    marginBottom: 6,
  },
  bannerDesc: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 13,
    lineHeight: 20,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.1,
    marginBottom: 12,
  },
  card: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  numberBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  numberText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  componentName: {
    fontSize: 16,
    fontWeight: '700',
  },
  arabicName: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
  functionText: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 10,
  },
  infoBox: {
    borderRadius: 10,
    padding: 11,
    marginTop: 8,
    borderLeftWidth: 3,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  infoLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  infoValue: {
    fontSize: 12,
    lineHeight: 18,
  },
});
