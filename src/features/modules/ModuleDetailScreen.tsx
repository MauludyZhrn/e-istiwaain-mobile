import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { ArrowLeft } from 'lucide-react-native';

import { useAppStore } from '../../store/useAppStore';
import { colors } from '../../constants/colors';
import { kiblatModulesData } from '../../constants/kiblatModulesData';
import {
  ContentBlock,
  CityReference,
  ScholarCard,
} from '../../types/module';

export const ModuleDetailScreen = () => {
  const navigation = useNavigation();
  const route = useRoute<any>();
  const isDarkMode = useAppStore((state) => state.isDarkMode);
  const theme = isDarkMode ? colors.dark : colors.light;

  const requestedId = route?.params?.moduleId as string | undefined;
  const moduleData =
    kiblatModulesData.find((m) => m.id === requestedId) ?? kiblatModulesData[0];

  const accentTitleColor = isDarkMode ? theme.accent : theme.primary;
  const codeBoxBg = isDarkMode ? '#010736' : '#F1F5F9';

  const renderBlock = (block: ContentBlock, index: number) => {
    switch (block.type) {
      case 'paragraph':
        return (
          <Text
            key={index}
            style={[styles.paragraph, { color: theme.textSecondary }]}
          >
            {block.content}
          </Text>
        );

      case 'h2':
        return (
          <Text key={index} style={[styles.h2, { color: theme.textPrimary }]}>
            {block.content}
          </Text>
        );

      case 'h3':
        return (
          <Text key={index} style={[styles.h3, { color: theme.textPrimary }]}>
            {block.content}
          </Text>
        );

      case 'quote':
        return (
          <View
            key={index}
            style={[
              styles.quoteCard,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                borderLeftColor: theme.accent,
              },
            ]}
          >
            <Text style={[styles.quoteText, { color: theme.textPrimary }]}>
              "{block.text}"
            </Text>
            <Text style={[styles.quoteSource, { color: theme.accent }]}>
              — {block.source}
            </Text>
          </View>
        );

      case 'formula':
        return (
          <View
            key={index}
            style={[
              styles.formulaCard,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                borderLeftColor: theme.primary,
              },
            ]}
          >
            <Text style={[styles.formulaTitle, { color: accentTitleColor }]}>
              {block.title}
            </Text>
            <View
              style={[
                styles.formulaExpressionBox,
                { backgroundColor: codeBoxBg, borderColor: theme.border },
              ]}
            >
              <Text
                style={[styles.formulaExpression, { color: theme.textPrimary }]}
              >
                {block.expression}
              </Text>
            </View>
            {block.explanation && (
              <Text
                style={[
                  styles.formulaExplanation,
                  { color: theme.textSecondary },
                ]}
              >
                {block.explanation}
              </Text>
            )}
            {block.variables && block.variables.length > 0 && (
              <View
                style={[
                  styles.variableContainer,
                  { borderTopColor: theme.border },
                ]}
              >
                {block.variables.map((v, vIdx) => (
                  <Text
                    key={vIdx}
                    style={[
                      styles.variableText,
                      { color: theme.textSecondary },
                    ]}
                  >
                    •{' '}
                    <Text style={[styles.bold, { color: theme.accent }]}>
                      {v.symbol}
                    </Text>
                    : {v.meaning} {v.value ? `(${v.value})` : ''}
                  </Text>
                ))}
              </View>
            )}
          </View>
        );

      case 'illustration':
        return (
          <View
            key={index}
            style={[
              styles.illustrationCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <View
              style={[
                styles.illustrationPlaceholder,
                {
                  backgroundColor: theme.background,
                  borderColor: theme.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.illustrationPlaceholderText,
                  { color: accentTitleColor },
                ]}
              >
                [ Diagram Visual: {block.svgType} ]
              </Text>
            </View>
            <Text
              style={[
                styles.illustrationCaption,
                { color: theme.textSecondary },
              ]}
            >
              {block.caption}
            </Text>
          </View>
        );

      default:
        return null;
    }
  };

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
          {moduleData.id === 'rashdul-qibla'
            ? 'Modul Rashdul Qibla'
            : 'Modul Arah Kiblat'}
        </Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header Modul */}
        <View style={styles.header}>
          <Text style={[styles.categoryBadge, { color: theme.accent }]}>
            {moduleData.category.replace('_', ' ').toUpperCase()} •{' '}
            {moduleData.readTimeMinutes} MNT BACA
          </Text>
          <Text style={[styles.title, { color: theme.textPrimary }]}>
            {moduleData.title}
          </Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            {moduleData.subtitle}
          </Text>
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
        </View>

        {/* Dynamic Blocks */}
        {moduleData.blocks.map((block, index) => renderBlock(block, index))}

        {/* Tabel Referensi Kota */}
        {moduleData.cityReferences && moduleData.cityReferences.length > 0 && (
          <View style={styles.sectionContainer}>
            <Text style={[styles.h2, { color: theme.textPrimary }]}>
              Data Arah Kiblat Kota
            </Text>
            <View
              style={[
                styles.tableCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <View
                style={[
                  styles.tableHeaderRow,
                  { backgroundColor: theme.cardPrimary },
                ]}
              >
                <Text style={[styles.tableCellHeader, { flex: 2 }]}>Kota</Text>
                <Text style={[styles.tableCellHeader, { flex: 1 }]}>
                  Azimuth
                </Text>
                <Text style={[styles.tableCellHeader, { flex: 1.5 }]}>
                  Jarak
                </Text>
              </View>
              {moduleData.cityReferences.map(
                (city: CityReference, idx: number) => (
                  <View
                    key={idx}
                    style={[
                      styles.tableRow,
                      {
                        borderBottomColor: theme.border,
                        borderBottomWidth:
                          idx === (moduleData.cityReferences?.length ?? 0) - 1
                            ? 0
                            : 1,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.tableCell,
                        { flex: 2, color: theme.textPrimary },
                      ]}
                    >
                      {city.cityName}
                    </Text>
                    <Text
                      style={[
                        styles.tableCellBold,
                        { flex: 1, color: theme.accent },
                      ]}
                    >
                      {city.qiblaAzimuth}°
                    </Text>
                    <Text
                      style={[
                        styles.tableCellSub,
                        { flex: 1.5, color: theme.textSecondary },
                      ]}
                    >
                      {city.distanceKm} km
                    </Text>
                  </View>
                )
              )}
            </View>
          </View>
        )}

        {/* Tokoh Falak */}
        {moduleData.scholars && moduleData.scholars.length > 0 && (
          <View style={styles.sectionContainer}>
            <Text style={[styles.h2, { color: theme.textPrimary }]}>
              Tokoh Ilmu Falak
            </Text>
            {moduleData.scholars.map((scholar: ScholarCard, idx: number) => (
              <View
                key={idx}
                style={[
                  styles.scholarCard,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <View
                  style={[
                    styles.scholarAvatar,
                    {
                      backgroundColor: `${theme.primary}15`,
                      borderColor: theme.accent,
                    },
                  ]}
                >
                  <Text
                    style={[styles.scholarInitials, { color: theme.accent }]}
                  >
                    {scholar.initials}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[styles.scholarName, { color: theme.textPrimary }]}
                  >
                    {scholar.name}
                  </Text>
                  <Text style={[styles.scholarEra, { color: theme.accent }]}>
                    {scholar.era}
                  </Text>
                  <Text
                    style={[styles.scholarDesc, { color: theme.textSecondary }]}
                  >
                    {scholar.contribution}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Referensi Kitab & Dokumen */}
        {moduleData.references && moduleData.references.length > 0 && (
          <View
            style={[
              styles.referencesContainer,
              { borderTopColor: theme.border },
            ]}
          >
            <Text style={[styles.referenceTitle, { color: accentTitleColor }]}>
              REFERENSI UTAMA
            </Text>
            {moduleData.references.map((ref: string, idx: number) => (
              <Text
                key={idx}
                style={[styles.referenceItem, { color: theme.textSecondary }]}
              >
                {idx + 1}. {ref}
              </Text>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 36,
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
  header: {
    marginBottom: 18,
  },
  categoryBadge: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.1,
    marginBottom: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    lineHeight: 32,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 21,
  },
  divider: {
    height: 1,
    marginTop: 18,
  },
  paragraph: {
    fontSize: 15,
    lineHeight: 24,
    marginBottom: 16,
    textAlign: 'justify',
  },
  h2: {
    fontSize: 19,
    fontWeight: '700',
    marginTop: 18,
    marginBottom: 12,
  },
  h3: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 14,
    marginBottom: 8,
  },
  quoteCard: {
    borderWidth: 1,
    borderLeftWidth: 4,
    padding: 16,
    borderRadius: 12,
    marginVertical: 14,
  },
  quoteText: {
    fontSize: 14,
    fontStyle: 'italic',
    lineHeight: 22,
    marginBottom: 8,
  },
  quoteSource: {
    fontSize: 12,
    fontWeight: '700',
  },
  formulaCard: {
    borderWidth: 1,
    borderLeftWidth: 4,
    padding: 16,
    borderRadius: 12,
    marginVertical: 14,
  },
  formulaTitle: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.4,
    marginBottom: 10,
  },
  formulaExpressionBox: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 10,
  },
  formulaExpression: {
    fontFamily: Platform.select({ ios: 'Courier', default: 'monospace' }),
    fontSize: 13,
    lineHeight: 20,
  },
  formulaExplanation: {
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 6,
  },
  variableContainer: {
    marginTop: 8,
    borderTopWidth: 1,
    paddingTop: 8,
  },
  variableText: {
    fontSize: 13,
    marginBottom: 4,
  },
  bold: {
    fontWeight: '700',
  },
  illustrationCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    marginVertical: 14,
    alignItems: 'center',
  },
  illustrationPlaceholder: {
    width: '100%',
    height: 112,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  illustrationPlaceholderText: {
    fontSize: 13,
    fontWeight: '600',
  },
  illustrationCaption: {
    fontSize: 12,
    marginTop: 8,
    textAlign: 'center',
    lineHeight: 18,
  },
  sectionContainer: {
    marginTop: 12,
  },
  tableCard: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
    marginVertical: 10,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    padding: 12,
  },
  tableCellHeader: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  tableRow: {
    flexDirection: 'row',
    padding: 12,
  },
  tableCell: {
    fontSize: 13,
    fontWeight: '500',
  },
  tableCellBold: {
    fontSize: 13,
    fontWeight: '700',
  },
  tableCellSub: {
    fontSize: 13,
  },
  scholarCard: {
    flexDirection: 'row',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
    alignItems: 'flex-start',
  },
  scholarAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  scholarInitials: {
    fontSize: 15,
    fontWeight: '700',
  },
  scholarName: {
    fontSize: 15,
    fontWeight: '700',
  },
  scholarEra: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  scholarDesc: {
    fontSize: 13,
    lineHeight: 19,
  },
  referencesContainer: {
    marginTop: 24,
    paddingTop: 16,
    borderTopWidth: 1,
  },
  referenceTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 10,
  },
  referenceItem: {
    fontSize: 12,
    lineHeight: 19,
    marginBottom: 6,
  },
});
