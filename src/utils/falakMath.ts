// ============================================================================
// TYPES & TIPE DATA METODE PERHITUNGAN
// ============================================================================

export type CalculationMethod =
  | 'Kemenag RI (Falak)'
  | 'MWL'
  | 'Egyptian'
  | 'Umm al-Qura';

interface MethodConfig {
  fajrAngle: number;    // Sudut ketinggian Matahari untuk Subuh (negatif)
  ishaAngle: number;    // Sudut ketinggian Matahari untuk Isya (negatif)
  isFixedIsha: boolean; // Jika true, Isya dihitung dari durasi menit setelah Maghrib
  ishaMinutes: number; // Menit tambahan setelah Maghrib (Khusus Umm al-Qura)
}

/**
 * Konfigurasi Sudut Acuan Berdasarkan Standar Lembaga Falak Dunia
 */
const METHOD_CONFIGS: Record<CalculationMethod, MethodConfig> = {
  'Kemenag RI (Falak)': {
    fajrAngle: -20.0,
    ishaAngle: -18.0,
    isFixedIsha: false,
    ishaMinutes: 0,
  },
  MWL: {
    fajrAngle: -18.0,
    ishaAngle: -17.0,
    isFixedIsha: false,
    ishaMinutes: 0,
  },
  Egyptian: {
    fajrAngle: -19.5,
    ishaAngle: -17.5,
    isFixedIsha: false,
    ishaMinutes: 0,
  },
  'Umm al-Qura': {
    fajrAngle: -18.5,
    ishaAngle: 0,
    isFixedIsha: true,
    ishaMinutes: 90, // Fixed 90 menit setelah Maghrib
  },
};

// ============================================================================
// KOORDINAT PRESISI KA'BAH (MASJIDIL HARAM, MAKKAH)
// ============================================================================
export const KABA_COORDS = {
  latitude: 21.422539,  // 21° 25' 21.14" N
  longitude: 39.826164, // 39° 49' 34.19" E
};

// ============================================================================
// HELPER ZONA WAKTU & KONVERSI DERAJAT / DMS
// ============================================================================

export const toRadians = (deg: number): number => (deg * Math.PI) / 180;
export const toDegrees = (rad: number): number => (rad * 180) / Math.PI;

/**
 * Mengambil Offset Timezone Bawaan HP / Sistem Pengguna dalam Jam Desimal
 * Contoh: Indonesia WIB = +7, WITA = +8, WIT = +9, London = +0 / +1
 */
export const getDefaultTimezone = (date: Date = new Date()): number => {
  return -date.getTimezoneOffset() / 60;
};

/**
 * Mendapatkan Label Nama Zona Waktu Dinamis
 */
export const getTimeZoneLabel = (tz: number = getDefaultTimezone()): string => {
  if (tz === 7) return 'WIB';
  if (tz === 8) return 'WITA';
  if (tz === 9) return 'WIT';
  const sign = tz >= 0 ? '+' : '';
  return `UTC${sign}${tz}`;
};

/**
 * Konversi Derajat Desimal ke Format DMS (Degree, Minute, Second)
 * Contoh: -6.998055 => 6° 59' 53"
 */
export const toDMS = (deg: number): string => {
  const absolute = Math.abs(deg);
  let degrees = Math.floor(absolute);
  const minutesNotTruncated = (absolute - degrees) * 60;
  let minutes = Math.floor(minutesNotTruncated);
  let seconds = Math.round((minutesNotTruncated - minutes) * 60);

  if (seconds === 60) {
    seconds = 0;
    minutes += 1;
  }
  if (minutes === 60) {
    minutes = 0;
    degrees += 1;
  }

  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  return `${degrees}° ${pad(minutes)}' ${pad(seconds)}"`;
};

/**
 * Konversi Jam Desimal ke Format HH:MM:SS
 */
export const decimalToTime = (decimalHours: number): string => {
  let norm = ((decimalHours % 24) + 24) % 24;
  let h = Math.floor(norm);
  const mNotTruncated = (norm - h) * 60;
  let m = Math.floor(mNotTruncated);
  let s = Math.round((mNotTruncated - m) * 60);

  if (s === 60) {
    s = 0;
    m += 1;
  }
  if (m === 60) {
    m = 0;
    h = (h + 1) % 24;
  }

  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
};

// ============================================================================
// ENGINE ASTRONOMI: JULIAN DAY & EPHEMERIS MATAHARI (METODE JEAN MEEUS)
// ============================================================================

/**
 * Menghitung Julian Day (JD) dari Tanggal & Waktu UTC Dinamis
 */
export const getJulianDay = (
  year: number,
  month: number,
  day: number,
  hour: number = 0,
  minute: number = 0,
  second: number = 0,
  timezone: number = getDefaultTimezone()
): number => {
  let Y = year;
  let M = month;
  if (M <= 2) {
    Y -= 1;
    M += 12;
  }

  const ut = hour + minute / 60 + second / 3600 - timezone;
  const dayFraction = day + ut / 24;

  const A = Math.floor(Y / 100);
  const B = 2 - A + Math.floor(A / 4);

  return (
    Math.floor(365.25 * (Y + 4716)) +
    Math.floor(30.6001 * (M + 1)) +
    dayFraction +
    B -
    1524.5
  );
};

/**
 * Perhitungan Presisi Ephemeris Matahari (Deklinasi & Equation of Time / EoT)
 */
export const getSolarEphemeris = (jd: number) => {
  const T = (jd - 2451545.0) / 36525.0; // Abad Julian

  let L0 = (280.46646 + 36000.76983 * T + 0.0003032 * Math.pow(T, 2)) % 360;
  if (L0 < 0) L0 += 360;

  let M = (357.52911 + 35999.05029 * T - 0.0001537 * Math.pow(T, 2)) % 360;
  if (M < 0) M += 360;

  const Mrad = toRadians(M);
  const L0rad = toRadians(L0);

  const e = 0.016708634 - 0.00042037 * T - 0.0000001267 * Math.pow(T, 2);

  const C =
    (1.914602 - 0.004817 * T - 0.000014 * Math.pow(T, 2)) * Math.sin(Mrad) +
    (0.019993 - 0.000101 * T) * Math.sin(2 * Mrad) +
    0.000289 * Math.sin(3 * Mrad);

  const trueLong = L0 + C;
  const omega = 125.04 - 1934.136 * T;
  const lambda = trueLong - 0.00569 - 0.00478 * Math.sin(toRadians(omega));

  const eps0 = 23 + (26 + (21.448 - 46.815 * T) / 60) / 60;
  const epsilon = eps0 + 0.00256 * Math.cos(toRadians(omega));
  const epsRad = toRadians(epsilon);
  const lambdaRad = toRadians(lambda);

  const declinationRad = Math.asin(Math.sin(epsRad) * Math.sin(lambdaRad));
  const declination = toDegrees(declinationRad);

  const y = Math.pow(Math.tan(epsRad / 2), 2);
  const eotRad =
    y * Math.sin(2 * L0rad) -
    2 * e * Math.sin(Mrad) +
    4 * e * y * Math.sin(Mrad) * Math.cos(2 * L0rad) -
    0.5 * Math.pow(y, 2) * Math.sin(4 * L0rad) -
    1.25 * Math.pow(e, 2) * Math.sin(2 * Mrad);

  const equationOfTime = toDegrees(eotRad) * 4; // Dalam Menit

  return {
    declination,      // Deklinasi Matahari (Derajat)
    equationOfTime,   // Perataan Waktu / EoT (Menit)
    epsilon,          // Kemiringan Sumbu
  };
};

export const calculateSunPosition = (date: Date = new Date()) => {
  const jd = getJulianDay(
    date.getFullYear(),
    date.getMonth() + 1,
    date.getDate(),
    date.getHours(),
    date.getMinutes(),
    date.getSeconds(),
    getDefaultTimezone(date)
  );
  return getSolarEphemeris(jd);
};

// ============================================================================
// ENGINE QIBLAT: AZIMUTH, ARAH KIBLAT & SBMD
// ============================================================================

export const calculateQiblaAzimuth = (userLat: number, userLng: number): number => {
  const phi = toRadians(userLat);
  const phiK = toRadians(KABA_COORDS.latitude);
  const deltaLambda = toRadians(KABA_COORDS.longitude - userLng);

  const numerator = Math.sin(deltaLambda);
  const denominator =
    Math.cos(phi) * Math.tan(phiK) - Math.sin(phi) * Math.cos(deltaLambda);

  const qiblaRad = Math.atan2(numerator, denominator);
  let qiblaDeg = toDegrees(qiblaRad);
  return (qiblaDeg + 360) % 360;
};

/**
 * Menghitung Jarak Geodesik Lingkaran Besar (Great Circle Distance) ke Ka'bah dalam km
 */
export const calculateGreatCircleDistance = (
  lat1: number,
  lng1: number,
  lat2: number = KABA_COORDS.latitude,
  lng2: number = KABA_COORDS.longitude
): number => {
  const R = 6371; // Radius rata-rata bumi (km)
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
};

/**
 * Mendapatkan Label Arah Mata Angin dari Nilai Derajat Azimuth
 */
export const getCardinalDirection = (deg: number): string => {
  const normalized = ((deg % 360) + 360) % 360;
  const directions = [
    { label: 'Utara (U)', min: 348.75, max: 11.25 },
    { label: 'Utara-Timur Laut (UTL)', min: 11.25, max: 33.75 },
    { label: 'Timur Laut (TL)', min: 33.75, max: 56.25 },
    { label: 'Timur-Timur Laut (TTL)', min: 56.25, max: 78.75 },
    { label: 'Timur (T)', min: 78.75, max: 101.25 },
    { label: 'Timur-Menenggara (TMG)', min: 101.25, max: 123.75 },
    { label: 'Tenggara (TG)', min: 123.75, max: 146.25 },
    { label: 'Selatan-Menenggara (SMG)', min: 146.25, max: 168.75 },
    { label: 'Selatan (S)', min: 168.75, max: 191.25 },
    { label: 'Selatan-Barat Daya (SBD)', min: 191.25, max: 213.75 },
    { label: 'Barat Daya (BD)', min: 213.75, max: 236.25 },
    { label: 'Barat-Barat Daya (BBD)', min: 236.25, max: 258.75 },
    { label: 'Barat (B)', min: 258.75, max: 281.25 },
    { label: 'Barat-Barat Laut (BBL)', min: 281.25, max: 303.75 },
    { label: 'Barat Laut (BL)', min: 303.75, max: 326.25 },
    { label: 'Utara-Barat Laut (UBL)', min: 326.25, max: 348.75 },
  ];
  if (normalized >= 348.75 || normalized < 11.25) return 'Utara (U)';
  const match = directions.find((d) => normalized >= d.min && normalized < d.max);
  return match ? match.label : 'Utara (U)';
};

export interface QiblaCalculationDetail {
  userLat: number;
  userLng: number;
  userLatDMS: string;
  userLngDMS: string;
  kabaLat: number;
  kabaLng: number;
  kabaLatDMS: string;
  kabaLngDMS: string;
  deltaLambda: number;
  deltaLambdaDMS: string;
  qiblaAzimuth: number;
  qiblaAzimuthDMS: string;
  sbmd: number;
  sbmdDMS: string;
  ubAngle: number;
  ubAngleDMS: string;
  cardinalDirection: string;
  distanceKm: number;
  formulaValues: {
    sinDeltaLambda: number;
    cosPhi: number;
    tanPhiK: number;
    sinPhi: number;
    cosDeltaLambda: number;
    numerator: number;
    denominator: number;
    cotB: number;
    angleB: number;
  };
}

/**
 * Menghitung Rincian Lengkap Hisab Falak Arah Kiblat untuk Keperluan Analisis & Edukasi
 */
export const calculateQiblaDetails = (
  userLat: number,
  userLng: number
): QiblaCalculationDetail => {
  const phi = toRadians(userLat);
  const phiK = toRadians(KABA_COORDS.latitude);
  const dL_KabaMinusUser = toRadians(KABA_COORDS.longitude - userLng);
  const dL_UserMinusKaba = toRadians(userLng - KABA_COORDS.longitude);

  const sinDeltaLambda = Math.sin(dL_KabaMinusUser);
  const cosPhi = Math.cos(phi);
  const tanPhiK = Math.tan(phiK);
  const sinPhi = Math.sin(phi);
  const cosDeltaLambda = Math.cos(dL_KabaMinusUser);

  const numerator = sinDeltaLambda;
  const denominator = cosPhi * tanPhiK - sinPhi * cosDeltaLambda;

  const qiblaRad = Math.atan2(numerator, denominator);
  const qiblaAzimuth = (toDegrees(qiblaRad) + 360) % 360;

  // Rumus Falak Klasik Cotangent B (Kitab Kuning)
  const dLAbs = Math.abs(dL_UserMinusKaba);
  let cotB = 0;
  let angleB = 0;
  if (Math.sin(dLAbs) !== 0) {
    cotB = (cosPhi * tanPhiK) / Math.sin(dLAbs) - sinPhi / Math.tan(dLAbs);
    angleB = toDegrees(Math.atan(1 / cotB));
  }

  const sbmd = Math.abs(270 - qiblaAzimuth);
  const ubAngle = (360 - qiblaAzimuth) % 360;
  const deltaLambda = Math.abs(userLng - KABA_COORDS.longitude);
  const distanceKm = calculateGreatCircleDistance(userLat, userLng);

  return {
    userLat,
    userLng,
    userLatDMS: `${toDMS(Math.abs(userLat))} ${userLat < 0 ? 'LS' : 'LU'}`,
    userLngDMS: `${toDMS(Math.abs(userLng))} ${userLng < 0 ? 'BB' : 'BT'}`,
    kabaLat: KABA_COORDS.latitude,
    kabaLng: KABA_COORDS.longitude,
    kabaLatDMS: `${toDMS(KABA_COORDS.latitude)} LU`,
    kabaLngDMS: `${toDMS(KABA_COORDS.longitude)} BT`,
    deltaLambda,
    deltaLambdaDMS: toDMS(deltaLambda),
    qiblaAzimuth,
    qiblaAzimuthDMS: toDMS(qiblaAzimuth),
    sbmd,
    sbmdDMS: toDMS(sbmd),
    ubAngle,
    ubAngleDMS: toDMS(ubAngle),
    cardinalDirection: getCardinalDirection(qiblaAzimuth),
    distanceKm,
    formulaValues: {
      sinDeltaLambda,
      cosPhi,
      tanPhiK,
      sinPhi,
      cosDeltaLambda,
      numerator,
      denominator,
      cotB,
      angleB,
    },
  };
};


// ============================================================================
// ENGINE MATAHARI & RASHDUL QIBLAT (HISAB FALAK LENGKAP)
// ============================================================================

export const calculateFullHisab = (params: {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  zone: number;
  latDeg: number;
  latMin: number;
  latSec: number;
  latDir: 'U' | 'S';
  lngDeg: number;
  lngMin: number;
  lngSec: number;
  lngDir: 'T' | 'B';
}) => {
  const latVal =
    (params.latDeg + params.latMin / 60 + params.latSec / 3600) *
    (params.latDir === 'S' ? -1 : 1);

  const lngVal =
    (params.lngDeg + params.lngMin / 60 + params.lngSec / 3600) *
    (params.lngDir === 'B' ? -1 : 1);

  const jd = getJulianDay(
    params.year,
    params.month,
    params.day,
    params.hour,
    params.minute,
    params.second,
    params.zone
  );

  const ephem = getSolarEphemeris(jd);

  const qiblaAzimuthNum = calculateQiblaAzimuth(latVal, lngVal);
  const qiblaDirectionDMS = `${toDMS(qiblaAzimuthNum)} UB`;

  const sbmdNum = Math.abs(270 - qiblaAzimuthNum);

  const meridianStd = params.zone * 15;
  const lngCorrMin = (lngVal - meridianStd) * 4;
  const tstMinutes =
    params.hour * 60 +
    params.minute +
    params.second / 60 +
    lngCorrMin +
    ephem.equationOfTime;

  const tSunDeg = (tstMinutes / 60 - 12) * 15;

  const phiRad = toRadians(latVal);
  const decRad = toRadians(ephem.declination);
  const tSunRad = toRadians(tSunDeg);

  const sinH =
    Math.sin(phiRad) * Math.sin(decRad) +
    Math.cos(phiRad) * Math.cos(decRad) * Math.cos(tSunRad);
  const clampedSinH = Math.max(-1, Math.min(1, sinH));
  const hRad = Math.asin(clampedSinH);
  const hDeg = toDegrees(hRad);

  const cosAz =
    (Math.sin(decRad) - Math.sin(phiRad) * clampedSinH) /
    (Math.cos(phiRad) * Math.cos(hRad));

  let azSunDeg = toDegrees(Math.acos(Math.max(-1, Math.min(1, cosAz))));
  if (Math.sin(tSunRad) > 0) {
    azSunDeg = 360 - azSunDeg;
  }

  const h0Rad = toRadians(-1.0);
  const cosTSet =
    (Math.sin(h0Rad) - Math.sin(phiRad) * Math.sin(decRad)) /
    (Math.cos(phiRad) * Math.cos(decRad));

  const tSetDeg = toDegrees(Math.acos(Math.max(-1, Math.min(1, cosTSet))));

  const tzLabel = getTimeZoneLabel(params.zone);
  const tzSign = params.zone >= 0 ? '+' : '';

  // Perhitungan Rashdul Qiblat Harian tervalidasi (memilih akar siang hari di atas ufuk untuk zona waktu input)
  const localRqDate = new Date(params.year, params.month - 1, params.day);
  const validatedRqEvents = computeLocalRashdulQiblaForDate(
    localRqDate,
    latVal,
    lngVal,
    params.zone
  );

  let rashdulIstiwa = '--:--:--';
  let rashdulLocal = `Tidak terjadi (${tzLabel})`;
  let rashdulValid = false;
  let rashdulShadowNote =
    'Pada tanggal dan koordinat ini, tidak ada waktu siang hari saat azimut Matahari sejajar garis Kiblat.';

  if (validatedRqEvents.length > 0) {
    const chosenRq = validatedRqEvents[0];
    const rqDateObj = new Date(chosenRq.timestamp);
    const rqLocalHours =
      rqDateObj.getHours() +
      rqDateObj.getMinutes() / 60 +
      rqDateObj.getSeconds() / 3600;
    const rqJd = getJulianDay(
      params.year,
      params.month,
      params.day,
      rqLocalHours,
      0,
      0,
      params.zone
    );
    const rqEphem = getSolarEphemeris(rqJd);
    const rqIstiwaHours =
      rqLocalHours + lngCorrMin / 60 + rqEphem.equationOfTime / 60;

    rashdulIstiwa = decimalToTime(rqIstiwaHours);
    rashdulLocal = chosenRq.timeFullFormatted;
    rashdulValid = true;
    rashdulShadowNote = chosenRq.shadowGuidance;
  }

  // Beda Azimut (BA) = Azimut Kiblat - Azimut Matahari (konsep alat Istiwa'aini)
  const bedaAzimuthNum = ((qiblaAzimuthNum - azSunDeg) % 360 + 360) % 360;
  const isSunAboveHorizon = hDeg > 0.1;
  const shadowLengthNum = isSunAboveHorizon ? 15 / Math.tan(hRad) : 0;
  const shadowLengthText = isSunAboveHorizon ? `${shadowLengthNum.toFixed(2)} cm` : 'Di bawah ufuk';

  return {
    declination: toDMS(ephem.declination),
    latPlace: `${toDMS(Math.abs(latVal))} ${latVal < 0 ? 'LS' : 'LU'}`,
    lngPlace: `${toDMS(Math.abs(lngVal))} ${lngVal < 0 ? 'BB' : 'BT'}`,
    timeZone: `${tzSign}${params.zone} (${tzLabel})`,
    tzLabel,
    eqOfTime: `${ephem.equationOfTime.toFixed(2)} m`,
    kabaLat: `${toDMS(KABA_COORDS.latitude)} LU`,
    kabaLng: `${toDMS(KABA_COORDS.longitude)} BT`,
    sbmd: toDMS(sbmdNum),

    qiblaDirection: qiblaDirectionDMS,
    qiblaAzimuth: toDMS(qiblaAzimuthNum),
    qiblaAzimuthNum,
    sunHourAngle: toDMS(Math.abs(tSunDeg)),
    sunDirection: toDMS(azSunDeg),
    sunAzimuth: toDMS(azSunDeg),
    sunAzimuthNum: azSunDeg,
    sunAltitude: toDMS(hDeg),
    sunAltitudeNum: hDeg,
    bedaAzimuth: toDMS(bedaAzimuthNum),
    bedaAzimuthNum,
    isSunAboveHorizon,
    shadowLength: shadowLengthText,
    shadowLengthNum,
    sunSetHourAngle: toDMS(tSetDeg),
    bdgSdtWktSbt: toDMS(Math.abs(90 - tSetDeg)),

    rashdulIstiwa,
    rashdulLocal,
    rashdulWib: rashdulLocal,
    rashdulValid,
    rashdulShadowNote,
  };
};

// ============================================================================
// ENGINE WAKTU SHOLAT UNIVERSAL (MULTI ZONA & MULTI METODE FALAK)
// ============================================================================

/**
 * Menghitung Waktu Shalat Berdasarkan Lokasi, Date, Timezone, dan Metode Acuan Dunia
 */
export const calculatePrayerTimes = (
  date: Date,
  lat: number,
  lng: number,
  tz: number = getDefaultTimezone(date),
  method: CalculationMethod = 'Kemenag RI (Falak)'
) => {
  const jd = getJulianDay(
    date.getFullYear(),
    date.getMonth() + 1,
    date.getDate(),
    12,
    0,
    0,
    tz
  );
  const ephem = getSolarEphemeris(jd);

  const phiRad = toRadians(lat);
  const decRad = toRadians(ephem.declination);
  const meridianStd = tz * 15;
  const lngCorrHours = (lng - meridianStd) / 15;

  // Dapatkan parameter acuan berdasarkan metode
  const config = METHOD_CONFIGS[method] ?? METHOD_CONFIGS['Kemenag RI (Falak)'];

  // Zuhur (Saat Transit + Ihtiyath 2 menit)
  const zuhurHours = 12 - ephem.equationOfTime / 60 - lngCorrHours + 2 / 60;

  // Helper Jam Waktu Sholat berdasarkan Altitude (h)
  const getTimeForAltitude = (
    hDeg: number,
    isMorning: boolean,
    ihtiyathMin: number = 2
  ): { timeString: string; rawHours: number } => {
    const hRad = toRadians(hDeg);
    const cosT =
      (Math.sin(hRad) - Math.sin(phiRad) * Math.sin(decRad)) /
      (Math.cos(phiRad) * Math.cos(decRad));

    if (cosT < -1 || cosT > 1) {
      return { timeString: '--:--', rawHours: 0 };
    }

    const tHours = toDegrees(Math.acos(cosT)) / 15;
    const time = isMorning
      ? 12 - tHours - ephem.equationOfTime / 60 - lngCorrHours + ihtiyathMin / 60
      : 12 + tHours - ephem.equationOfTime / 60 - lngCorrHours + ihtiyathMin / 60;

    return {
      timeString: decimalToTime(time).substring(0, 5),
      rawHours: time,
    };
  };

  // Asar (Bayangan benda = panjang benda + bayangan zenith)
  const tanHAsar = 1 + Math.abs(Math.tan(phiRad - decRad));
  const hAsarDeg = toDegrees(Math.atan(1 / tanHAsar));
  const asar = getTimeForAltitude(hAsarDeg, false, 2);

  // Maghrib (-1.0° refraksi + semi-diameter)
  const maghrib = getTimeForAltitude(-1.0, false, 2);

  // Subuh (Sesuai sudut metode)
  const subuh = getTimeForAltitude(config.fajrAngle, true, 2);

  // Imsak (Subuh - 10 Menit)
  const imsakRaw = subuh.rawHours - 10 / 60;
  const imsakTime = decimalToTime(imsakRaw).substring(0, 5);

  // Isya (Sesuai sudut metode atau Menit Statis setelah Maghrib)
  let isyaTime = '--:--';
  if (config.isFixedIsha) {
    const isyaRaw = maghrib.rawHours + config.ishaMinutes / 60;
    isyaTime = decimalToTime(isyaRaw).substring(0, 5);
  } else {
    isyaTime = getTimeForAltitude(config.ishaAngle, false, 2).timeString;
  }

  return {
    Imsak: imsakTime,
    Subuh: subuh.timeString,
    Terbit: getTimeForAltitude(-1.0, true, -2).timeString,
    Dhuha: getTimeForAltitude(4.5, true, 2).timeString,
    Zuhur: decimalToTime(zuhurHours).substring(0, 5),
    Asar: asar.timeString,
    Maghrib: maghrib.timeString,
    Isya: isyaTime,
  };
};

// ============================================================================
// ENGINE ASTRONOMI HARIAN (TERBIT, KULMINASI, TERBENAM, AZIMUT & TINGGI)
// ============================================================================

export interface DailyAstronomyData {
  sunrise: string | null;
  sunriseFull: string | null;
  transit: string;
  transitFull: string;
  sunset: string | null;
  sunsetFull: string | null;
  azimuthDeg: number;
  azimuthFormatted: string;
  azimuthDMS: string;
  azimuthCardinal: string;
  altitudeDeg: number;
  altitudeFormatted: string;
  isSunAboveHorizon: boolean;
  declinationDeg: number;
  equationOfTimeMin: number;
  tzLabel: string;
}

const isValidCoords = (lat?: number | null, lng?: number | null): boolean =>
  typeof lat === 'number' &&
  typeof lng === 'number' &&
  Number.isFinite(lat) &&
  Number.isFinite(lng) &&
  lat >= -90 &&
  lat <= 90 &&
  lng >= -180 &&
  lng <= 180;

/**
 * Menghitung Azimut (0°–360° dari Utara sejati searah jarum jam) dan Tinggi Matahari
 * pada timestamp tertentu di lokasi pengamat menggunakan rumus trigonometri bola.
 */
export const calculateSolarHorizontalCoords = (
  date: Date,
  lat: number,
  lng: number,
  tz: number = getDefaultTimezone(date)
): {
  azimuthDeg: number;
  altitudeDeg: number;
  declinationDeg: number;
  equationOfTimeMin: number;
} | null => {
  if (!isValidCoords(lat, lng) || Number.isNaN(date.getTime())) {
    return null;
  }

  const jd = getJulianDay(
    date.getFullYear(),
    date.getMonth() + 1,
    date.getDate(),
    date.getHours(),
    date.getMinutes(),
    date.getSeconds(),
    tz
  );
  const ephem = getSolarEphemeris(jd);

  const meridianStd = tz * 15;
  const lngCorrMin = (lng - meridianStd) * 4;
  const tstMin =
    date.getHours() * 60 +
    date.getMinutes() +
    date.getSeconds() / 60 +
    lngCorrMin +
    ephem.equationOfTime;

  const hourAngleDeg = (tstMin / 60 - 12) * 15;
  const phiRad = toRadians(lat);
  const decRad = toRadians(ephem.declination);
  const hAngleRad = toRadians(hourAngleDeg);

  const sinAlt =
    Math.sin(phiRad) * Math.sin(decRad) +
    Math.cos(phiRad) * Math.cos(decRad) * Math.cos(hAngleRad);
  const clampedSinAlt = Math.max(-1, Math.min(1, sinAlt));
  const altitudeDeg = toDegrees(Math.asin(clampedSinAlt));

  // Formula atan2 bebas singularitas kuadran untuk azimut dari Utara sejati (UTSB)
  const y = -Math.sin(hAngleRad) * Math.cos(decRad);
  const x =
    Math.sin(decRad) * Math.cos(phiRad) -
    Math.cos(decRad) * Math.sin(phiRad) * Math.cos(hAngleRad);
  const azimuthDeg = (toDegrees(Math.atan2(y, x)) + 360) % 360;

  if (!Number.isFinite(azimuthDeg) || !Number.isFinite(altitudeDeg)) {
    return null;
  }

  return {
    azimuthDeg,
    altitudeDeg,
    declinationDeg: ephem.declination,
    equationOfTimeMin: ephem.equationOfTime,
  };
};

/**
 * Menghitung parameter astronomi matahari harian (terbit, kulminasi/transit, terbenam,
 * serta azimut & tinggi matahari saat ini) berbasis ephemeris Jean Meeus.
 */
export const calculateDailyAstronomy = (
  date: Date,
  lat: number,
  lng: number,
  tz: number = getDefaultTimezone(date)
): DailyAstronomyData | null => {
  if (!isValidCoords(lat, lng) || Number.isNaN(date.getTime())) {
    return null;
  }

  const instant = calculateSolarHorizontalCoords(date, lat, lng, tz);
  if (!instant) return null;

  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const lngCorrHours = (lng - tz * 15) / 15;
  const phiRad = toRadians(lat);

  // 1. Kulminasi / Transit Matahari (iterasi 2 tahap untuk akurasi detik)
  const jdNoon = getJulianDay(year, month, day, 12, 0, 0, tz);
  const ephemNoon = getSolarEphemeris(jdNoon);
  let transitHours = 12 - ephemNoon.equationOfTime / 60 - lngCorrHours;
  const jdTransit = getJulianDay(year, month, day, transitHours, 0, 0, tz);
  const ephemTransit = getSolarEphemeris(jdTransit);
  transitHours = 12 - ephemTransit.equationOfTime / 60 - lngCorrHours;

  // 2. Terbit & Terbenam Astronomis (h0 = -0.8333°: refraksi 34' + semi-diameter 16')
  const h0Rad = toRadians(-0.8333);
  const computeRiseSet = (isRise: boolean): number | null => {
    const dec0 = toRadians(ephemTransit.declination);
    const cosT0 =
      (Math.sin(h0Rad) - Math.sin(phiRad) * Math.sin(dec0)) /
      (Math.cos(phiRad) * Math.cos(dec0));
    if (!Number.isFinite(cosT0) || cosT0 < -1 || cosT0 > 1) {
      return null;
    }

    const t0Hours = toDegrees(Math.acos(cosT0)) / 15;
    const approxHours = isRise ? transitHours - t0Hours : transitHours + t0Hours;

    // Iterasi kedua pada jam perkiraan terbit/terbenam
    const jdApprox = getJulianDay(year, month, day, approxHours, 0, 0, tz);
    const ephemApprox = getSolarEphemeris(jdApprox);
    const dec1 = toRadians(ephemApprox.declination);
    const cosT1 =
      (Math.sin(h0Rad) - Math.sin(phiRad) * Math.sin(dec1)) /
      (Math.cos(phiRad) * Math.cos(dec1));
    if (!Number.isFinite(cosT1) || cosT1 < -1 || cosT1 > 1) {
      return null;
    }

    const t1Hours = toDegrees(Math.acos(cosT1)) / 15;
    const refinedTransit = 12 - ephemApprox.equationOfTime / 60 - lngCorrHours;
    return isRise ? refinedTransit - t1Hours : refinedTransit + t1Hours;
  };

  const sunriseHours = computeRiseSet(true);
  const sunsetHours = computeRiseSet(false);

  const sunriseFull = sunriseHours !== null ? decimalToTime(sunriseHours) : null;
  const transitFull = decimalToTime(transitHours);
  const sunsetFull = sunsetHours !== null ? decimalToTime(sunsetHours) : null;

  const altSign = instant.altitudeDeg >= 0 ? '+' : '';

  return {
    sunrise: sunriseFull ? sunriseFull.substring(0, 5) : null,
    sunriseFull,
    transit: transitFull.substring(0, 5),
    transitFull,
    sunset: sunsetFull ? sunsetFull.substring(0, 5) : null,
    sunsetFull,
    azimuthDeg: instant.azimuthDeg,
    azimuthFormatted: `${instant.azimuthDeg.toFixed(1)}°`,
    azimuthDMS: toDMS(instant.azimuthDeg),
    azimuthCardinal: getCardinalDirection(instant.azimuthDeg),
    altitudeDeg: instant.altitudeDeg,
    altitudeFormatted: `${altSign}${instant.altitudeDeg.toFixed(1)}°`,
    isSunAboveHorizon: instant.altitudeDeg > 0,
    declinationDeg: instant.declinationDeg,
    equationOfTimeMin: instant.equationOfTimeMin,
    tzLabel: getTimeZoneLabel(tz),
  };
};

// ============================================================================
// ENGINE AGENDA FALAK: RASHDUL QIBLA GLOBAL (ISTIWA' A'ZHAM) & LOKAL
// ============================================================================

export type RashdulQiblaType = 'global' | 'local';

export interface RashdulQiblaEvent {
  id: string;
  type: RashdulQiblaType;
  title: string;
  subtitle: string;
  timestamp: number; // UTC epoch ms
  dateFormatted: string;
  timeFormatted: string; // HH:MM WIB/WITA/WIT
  timeFullFormatted: string; // HH:MM:SS WIB/WITA/WIT
  shadowGuidance: string;
  solarAltitudeDeg: number | null;
  solarDeclinationDeg: number;
  isObservableAtLocation: boolean;
  validationNote: string;
}

export interface RashdulQiblaAgenda {
  primaryEvent: RashdulQiblaEvent | null;
  nextGlobal: RashdulQiblaEvent | null;
  nextLocal: RashdulQiblaEvent | null;
  upcomingEvents: RashdulQiblaEvent[];
}

const MONTHS_ID = [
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

const DAYS_ID = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

const formatIndonesianDate = (date: Date): string =>
  `${DAYS_ID[date.getDay()]}, ${date.getDate()} ${MONTHS_ID[date.getMonth()]} ${date.getFullYear()}`;

const minAngularDiffDeg = (a: number, b: number): number => {
  const diff = Math.abs(((a - b + 540) % 360) - 180);
  return diff;
};

/**
 * Menghitung timestamp (UTC epoch ms) terjadinya Istiwa' A'zham (Matahari tepat di atas Ka'bah)
 * pada suatu tahun kalender Masehi melalui pencarian numerik deklinasi δ == φ_Ka'bah saat transit Makkah.
 */
const computeGlobalRashdulQiblaForYear = (
  year: number,
  userLat?: number | null,
  userLng?: number | null,
  tz: number = getDefaultTimezone()
): RashdulQiblaEvent[] => {
  const events: RashdulQiblaEvent[] = [];
  const tzLabel = getTimeZoneLabel(tz);

  // Dua jendela astronomis setiap tahun: akhir Mei (deklinasi naik) & pertengahan Juli (deklinasi turun)
  const windows: Array<{
    key: string;
    month: number;
    startDay: number;
    endDay: number;
    phaseLabel: string;
  }> = [
    { key: 'mei', month: 5, startDay: 24, endDay: 31, phaseLabel: 'Periode I • Mei' },
    { key: 'juli', month: 7, startDay: 12, endDay: 19, phaseLabel: 'Periode II • Juli' },
  ];

  for (const win of windows) {
    let bestCandidate: {
      diffDeg: number;
      utcMs: number;
      decDeg: number;
      day: number;
    } | null = null;

    for (let day = win.startDay; day <= win.endDay; day++) {
      // Estimasi awal transit Matahari di meridian Ka'bah (UTC)
      const jdApprox = getJulianDay(year, win.month, day, 9.3, 0, 0, 0);
      const ephem0 = getSolarEphemeris(jdApprox);
      let utTransitHours = 12 - ephem0.equationOfTime / 60 - KABA_COORDS.longitude / 15;

      // Iterasi kedua pada jam transit eksak Makkah
      const jdExact = getJulianDay(year, win.month, day, utTransitHours, 0, 0, 0);
      const ephemExact = getSolarEphemeris(jdExact);
      utTransitHours = 12 - ephemExact.equationOfTime / 60 - KABA_COORDS.longitude / 15;

      const diffDeg = Math.abs(ephemExact.declination - KABA_COORDS.latitude);
      const totalMsInDay = Math.round(utTransitHours * 3600 * 1000);
      const utcMs = Date.UTC(year, win.month - 1, day, 0, 0, 0) + totalMsInDay;

      if (!bestCandidate || diffDeg < bestCandidate.diffDeg) {
        bestCandidate = {
          diffDeg,
          utcMs,
          decDeg: ephemExact.declination,
          day,
        };
      }
    }

    // Validasi astronomis ketat: selisih deklinasi Matahari terhadap lintang Ka'bah harus < 0.25°
    if (!bestCandidate || bestCandidate.diffDeg > 0.25) {
      continue;
    }

    const eventDate = new Date(bestCandidate.utcMs);
    const localHours =
      eventDate.getHours() +
      eventDate.getMinutes() / 60 +
      eventDate.getSeconds() / 3600;
    const timeFull = decimalToTime(localHours);

    let solarAlt: number | null = null;
    let isObservable = true;
    if (isValidCoords(userLat, userLng)) {
      const horiz = calculateSolarHorizontalCoords(
        eventDate,
        userLat as number,
        userLng as number,
        tz
      );
      if (horiz) {
        solarAlt = horiz.altitudeDeg;
        isObservable = horiz.altitudeDeg > 0;
      }
    }

    const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
    const dateKey = `${eventDate.getFullYear()}-${pad(eventDate.getMonth() + 1)}-${pad(eventDate.getDate())}`;

    events.push({
      id: `rq-global-${dateKey}`,
      type: 'global',
      title: `Rashdul Qibla Global (${win.phaseLabel})`,
      subtitle: 'Istiwa\' A\'zham — Matahari tepat di atas Ka\'bah',
      timestamp: bestCandidate.utcMs,
      dateFormatted: formatIndonesianDate(eventDate),
      timeFormatted: `${timeFull.substring(0, 5)} ${tzLabel}`,
      timeFullFormatted: `${timeFull} ${tzLabel}`,
      shadowGuidance: isObservable
        ? 'Bayangan benda tegak lurus pada waktu ini mengarah tepat membelakangi Ka\'bah (garis bayangan menunjuk ke arah Kiblat).'
        : 'Pada lokasi koordinat Anda, Matahari berada di bawah ufuk saat Istiwa\' A\'zham berlangsung.',
      solarAltitudeDeg: solarAlt,
      solarDeclinationDeg: bestCandidate.decDeg,
      isObservableAtLocation: isObservable,
      validationNote: `δ = +${bestCandidate.decDeg.toFixed(2)}° (φ Ka'bah = +${KABA_COORDS.latitude.toFixed(2)}°, Δδ = ${bestCandidate.diffDeg.toFixed(2)}°)`,
    });
  }

  return events;
};

/**
 * Menghitung Rashdul Qibla Lokal (Harian) tervalidasi untuk suatu tanggal & koordinat pengamat.
 * Memverifikasi kedua akar persamaan sudut jam terhadap tinggi Matahari (> 1°) & azimut aktual.
 */
const computeLocalRashdulQiblaForDate = (
  date: Date,
  lat: number,
  lng: number,
  tz: number = getDefaultTimezone(date)
): RashdulQiblaEvent[] => {
  if (!isValidCoords(lat, lng) || Number.isNaN(date.getTime())) {
    return [];
  }

  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const tzLabel = getTimeZoneLabel(tz);

  const qiblaAz = calculateQiblaAzimuth(lat, lng);
  const QRad = toRadians(qiblaAz);
  const phiRad = toRadians(lat);
  const lngCorrHours = (lng - tz * 15) / 15;

  const jdNoon = getJulianDay(year, month, day, 12, 0, 0, tz);
  const ephem0 = getSolarEphemeris(jdNoon);

  const solveRoots = (decDeg: number): number[] => {
    const decRad = toRadians(decDeg);
    const sinQ = Math.sin(QRad);
    const cosQ = Math.cos(QRad);
    const R = Math.hypot(cosQ, sinQ * Math.sin(phiRad));
    if (R === 0) return [];

    const B = Math.atan2(sinQ * Math.sin(phiRad), cosQ);
    const sinVal = (-sinQ * Math.tan(decRad) * Math.cos(phiRad)) / R;
    if (!Number.isFinite(sinVal) || sinVal < -1 || sinVal > 1) {
      return [];
    }

    const base = Math.asin(sinVal);
    const normalizeRad = (rad: number) => {
      let deg = toDegrees(rad) % 360;
      if (deg > 180) deg -= 360;
      if (deg < -180) deg += 360;
      return deg;
    };
    return [normalizeRad(B + base), normalizeRad(B + (Math.PI - base))];
  };

  const initialRootsDeg = solveRoots(ephem0.declination);
  const validEvents: RashdulQiblaEvent[] = [];

  for (let idx = 0; idx < initialRootsDeg.length; idx++) {
    let hDeg = initialRootsDeg[idx];
    let localHours = 12 + hDeg / 15 - ephem0.equationOfTime / 60 - lngCorrHours;

    // Iterasi kedua pada jam perkiraan agar deklinasi & EoT akurat
    const jdRefined = getJulianDay(year, month, day, localHours, 0, 0, tz);
    const ephemRefined = getSolarEphemeris(jdRefined);
    const refinedRoots = solveRoots(ephemRefined.declination);
    if (refinedRoots.length === 0) continue;

    // Pilih akar terdekat dengan estimasi awal
    hDeg = refinedRoots.reduce((prev, curr) =>
      Math.abs(curr - hDeg) < Math.abs(prev - hDeg) ? curr : prev
    );
    localHours = 12 + hDeg / 15 - ephemRefined.equationOfTime / 60 - lngCorrHours;

    if (!Number.isFinite(localHours) || localHours < 0 || localHours >= 24) {
      continue;
    }

    const hInt = Math.floor(localHours);
    const mFloat = (localHours - hInt) * 60;
    const mInt = Math.floor(mFloat);
    const sInt = Math.round((mFloat - mInt) * 60);
    const eventDate = new Date(year, month - 1, day, hInt, mInt, sInt);

    // Validasi ketat terhadap posisi matahari aktual
    const actual = calculateSolarHorizontalCoords(eventDate, lat, lng, tz);
    if (!actual || actual.altitudeDeg <= 1.0) {
      continue;
    }

    const diffToward = minAngularDiffDeg(actual.azimuthDeg, qiblaAz);
    const oppositeQibla = (qiblaAz + 180) % 360;
    const diffOpposite = minAngularDiffDeg(actual.azimuthDeg, oppositeQibla);

    if (diffToward > 0.6 && diffOpposite > 0.6) {
      continue;
    }

    const isSunAtQibla = diffToward <= diffOpposite;
    const timeFull = decimalToTime(localHours);
    const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
    const dateKey = `${year}-${pad(month)}-${pad(day)}`;

    validEvents.push({
      id: `rq-local-${dateKey}-${isSunAtQibla ? 'direct' : 'anti'}`,
      type: 'local',
      title: 'Rashdul Qibla Lokal (Harian)',
      subtitle: isSunAtQibla
        ? 'Matahari searah Azimut Kiblat lokasi Anda'
        : 'Matahari berlawanan 180° dari Azimut Kiblat',
      timestamp: eventDate.getTime(),
      dateFormatted: formatIndonesianDate(eventDate),
      timeFormatted: `${timeFull.substring(0, 5)} ${tzLabel}`,
      timeFullFormatted: `${timeFull} ${tzLabel}`,
      shadowGuidance: isSunAtQibla
        ? 'Bayangan tongkat gnomon mengarah membelakangi Kiblat — tarik garis dari ujung bayangan menuju pangkal tongkat untuk arah Kiblat.'
        : 'Bayangan tongkat gnomon mengarah langsung menuju Kiblat — tarik garis dari pangkal tongkat menuju ujung bayangan.',
      solarAltitudeDeg: actual.altitudeDeg,
      solarDeclinationDeg: actual.declinationDeg,
      isObservableAtLocation: true,
      validationNote: `Az Matahari ${actual.azimuthDeg.toFixed(1)}° • Tinggi +${actual.altitudeDeg.toFixed(1)}°`,
    });
  }

  return validEvents.sort((a, b) => a.timestamp - b.timestamp);
};

/**
 * Mengembalikan agenda Rashdul Qibla berikutnya (Global Istiwa' A'zham & Lokal Harian)
 * yang seluruhnya dihitung dan divalidasi secara astronomis.
 */
export const calculateUpcomingRashdulQibla = (
  now: Date = new Date(),
  lat?: number | null,
  lng?: number | null,
  tz: number = getDefaultTimezone(now)
): RashdulQiblaAgenda => {
  if (Number.isNaN(now.getTime())) {
    return {
      primaryEvent: null,
      nextGlobal: null,
      nextLocal: null,
      upcomingEvents: [],
    };
  }

  const nowMs = now.getTime();
  const currentYear = now.getFullYear();

  const globalCandidates = [
    ...computeGlobalRashdulQiblaForYear(currentYear, lat, lng, tz),
    ...computeGlobalRashdulQiblaForYear(currentYear + 1, lat, lng, tz),
  ]
    .filter((ev) => ev.timestamp > nowMs)
    .sort((a, b) => a.timestamp - b.timestamp);

  const nextGlobal = globalCandidates[0] ?? null;

  let nextLocal: RashdulQiblaEvent | null = null;
  if (isValidCoords(lat, lng)) {
    for (let dayOffset = 0; dayOffset <= 7; dayOffset++) {
      const probeDate = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + dayOffset
      );
      const localMatches = computeLocalRashdulQiblaForDate(
        probeDate,
        lat as number,
        lng as number,
        tz
      ).filter((ev) => ev.timestamp > nowMs);

      if (localMatches.length > 0) {
        nextLocal = localMatches[0];
        break;
      }
    }
  }

  const upcomingEvents = [
    ...(nextLocal ? [nextLocal] : []),
    ...globalCandidates.slice(0, 2),
  ].sort((a, b) => a.timestamp - b.timestamp);

  // Prioritaskan Rashdul Qibla Global (Istiwa' A'zham) jika dalam 30 hari, atau tampilkan Global sebagai agenda utama jika belum ada GPS lokal
  const primaryEvent =
    nextGlobal &&
    (!nextLocal || nextGlobal.timestamp - nowMs <= 30 * 24 * 3600 * 1000)
      ? nextGlobal
      : nextLocal ?? nextGlobal;

  return {
    primaryEvent,
    nextGlobal,
    nextLocal,
    upcomingEvents,
  };
};

/**
 * Format countdown positif (tanpa tanda minus) dari timestamp target dan waktu sekarang.
 */
export const formatPositiveDuration = (
  targetTimestamp: number,
  nowTimestamp: number = Date.now(),
  includeDays: boolean = true
): string => {
  const diffSec = Math.max(0, Math.floor((targetTimestamp - nowTimestamp) / 1000));
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);

  if (includeDays && diffSec >= 86400) {
    const days = Math.floor(diffSec / 86400);
    const hours = Math.floor((diffSec % 86400) / 3600);
    const minutes = Math.floor((diffSec % 3600) / 60);
    return `${days} hari ${pad(hours)} jam ${pad(minutes)} mnt`;
  }

  const hours = Math.floor(diffSec / 3600);
  const minutes = Math.floor((diffSec % 3600) / 60);
  const seconds = diffSec % 60;
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
};

/**
 * Menghitung jadwal shalat terdekat berikutnya beserta countdown positif (HH:MM:SS)
 * termasuk transisi akurat ke Imsak esok hari.
 */
export const calculateNextPrayerCountdown = (
  now: Date,
  lat: number,
  lng: number,
  tz: number = getDefaultTimezone(now),
  method: CalculationMethod = 'Kemenag RI (Falak)'
): {
  name: string;
  time: string;
  countdown: string;
  isTomorrow: boolean;
  todayTimes: ReturnType<typeof calculatePrayerTimes>;
} | null => {
  if (!isValidCoords(lat, lng) || Number.isNaN(now.getTime())) {
    return null;
  }

  const todayTimes = calculatePrayerTimes(now, lat, lng, tz, method);
  const list = [
    { name: 'Imsak', timeStr: todayTimes.Imsak },
    { name: 'Subuh', timeStr: todayTimes.Subuh },
    { name: 'Dhuha', timeStr: todayTimes.Dhuha },
    { name: 'Zuhur', timeStr: todayTimes.Zuhur },
    { name: 'Asar', timeStr: todayTimes.Asar },
    { name: 'Maghrib', timeStr: todayTimes.Maghrib },
    { name: 'Isya', timeStr: todayTimes.Isya },
  ];

  const nowMs = now.getTime();
  for (const item of list) {
    if (!item.timeStr || !item.timeStr.includes(':')) continue;
    const [h, m] = item.timeStr.split(':').map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) continue;

    const target = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      h,
      m,
      0,
      0
    );
    if (target.getTime() > nowMs) {
      return {
        name: item.name,
        time: item.timeStr,
        countdown: formatPositiveDuration(target.getTime(), nowMs, false),
        isTomorrow: false,
        todayTimes,
      };
    }
  }

  // Semua jadwal hari ini telah berlalu -> hitung Imsak esok hari secara akurat
  const tomorrow = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1
  );
  const tomorrowTimes = calculatePrayerTimes(tomorrow, lat, lng, tz, method);
  const fallbackStr = tomorrowTimes.Imsak.includes(':')
    ? tomorrowTimes.Imsak
    : todayTimes.Imsak;
  const [h, m] = fallbackStr.split(':').map(Number);
  const targetTomorrow = new Date(
    tomorrow.getFullYear(),
    tomorrow.getMonth(),
    tomorrow.getDate(),
    Number.isNaN(h) ? 4 : h,
    Number.isNaN(m) ? 0 : m,
    0,
    0
  );

  return {
    name: 'Imsak',
    time: fallbackStr,
    countdown: formatPositiveDuration(targetTomorrow.getTime(), nowMs, false),
    isTomorrow: true,
    todayTimes,
  };
};
