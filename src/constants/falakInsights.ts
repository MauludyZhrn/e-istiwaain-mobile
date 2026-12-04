import { kiblatModulesData } from './kiblatModulesData';
import { istiwaComponentsData } from './istiwaComponentsData';

export interface FalakInsightItem {
  id: string;
  tag: 'Fakta Ilmu Falak' | 'Fenomena Astronomi' | 'Tips Instrumen';
  title: string;
  summary: string;
  sourceLabel: string;
  targetScreen: 'Modules' | 'Komponen';
  targetParams?: { moduleId?: string };
}

const mainModule = kiblatModulesData[0];
const rashdulModule = kiblatModulesData[1];

const cleanLatexMarkers = (text: string): string =>
  text.replace(/\$(\d+(?:\.\d+)?)\^\\circ\$/g, '$1°').replace(/\$0\^\\circ - 360\^\\circ\$/g, '0°–360°').replace(/\$0\^\\circ - 180\^\\circ\$/g, '0°–180°').replace(/\$/g, '');

/**
 * Daftar wawasan ringkas Ilmu Falak yang diturunkan langsung dari materi referensi
 * constants/kiblatModulesData.ts dan constants/istiwaComponentsData.ts.
 */
export const falakInsightsData: FalakInsightItem[] = [
  {
    id: 'insight-great-circle',
    tag: 'Fakta Ilmu Falak',
    title: 'Geometri Bola di Balik Arah Kiblat',
    summary:
      mainModule?.blocks?.[1]?.type === 'paragraph'
        ? mainModule.blocks[1].content
        : 'Menentukan arah terdekat menuju Ka\'bah di permukaan bumi menggunakan geometri lingkaran besar (great circle).',
    sourceLabel: mainModule?.title ?? 'Modul Arah Kiblat',
    targetScreen: 'Modules',
    targetParams: { moduleId: mainModule?.id },
  },
  {
    id: 'insight-rashdul-qibla',
    tag: 'Fenomena Astronomi',
    title: 'Istiwa\' A\'zham: Matahari Tepat di Atas Ka\'bah',
    summary:
      rashdulModule?.blocks?.[2]?.type === 'paragraph'
        ? rashdulModule.blocks[2].content
        : 'Dua kali setahun deklinasi Matahari sejajar dengan lintang Ka\'bah (+21° 25\' LU) sehingga bayangan benda tegak menunjuk arah Kiblat.',
    sourceLabel: rashdulModule?.title ?? 'Modul Rashdul Qibla',
    targetScreen: 'Modules',
    targetParams: { moduleId: rashdulModule?.id },
  },
  {
    id: 'insight-alkhawarizmi',
    tag: 'Fakta Ilmu Falak',
    title: 'Perintis Trigonometri Bola Kiblat',
    summary:
      mainModule?.blocks?.[5]?.type === 'paragraph'
        ? mainModule.blocks[5].content
        : 'Al-Khawarizmi pada abad ke-9 mulai menerapkan trigonometri bola untuk hisab arah kiblat secara presisi.',
    sourceLabel: 'Sejarah Ilmu Falak • Modul Kiblat',
    targetScreen: 'Modules',
    targetParams: { moduleId: mainModule?.id },
  },
  ...istiwaComponentsData.map((comp): FalakInsightItem => ({
    id: `insight-comp-${comp.id}`,
    tag: 'Tips Instrumen',
    title: `Kalibrasi ${comp.name}`,
    summary: cleanLatexMarkers(`${comp.functionText} Tips: ${comp.sopText}`),
    sourceLabel: `Komponen Istiwa'ani • ${comp.arabicName}`,
    targetScreen: 'Komponen',
  })),
];

/**
 * Memilih Falak Insight deterministik berdasarkan tanggal hari ini (berganti tiap hari).
 */
export const getDailyFalakInsightIndex = (date: Date = new Date()): number => {
  const startOfYear = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - startOfYear.getTime();
  const dayOfYear = Math.floor(diff / (1000 * 60 * 60 * 24));
  return Math.abs(dayOfYear) % falakInsightsData.length;
};
