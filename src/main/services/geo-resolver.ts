/**
 * Centralized geo-resolver: extracts geographic coordinates from text content.
 * Used by all feed providers to consistently and accurately assign incident locations.
 *
 * Strategy:
 * 1. Match against comprehensive location database (countries, regions, cities),
 *    whole-word matches first (longest key wins), then legacy substring matches
 * 2. Apply minimal jitter to prevent marker overlap
 * 3. If no match found, return null (incident gets filtered or shown without location)
 */

interface GeoLocation {
  lat: number
  lng: number
  name: string
  type: 'country' | 'city' | 'region' | 'org'
}

const LOCATIONS: Record<string, GeoLocation> = {
  // --- Countries ---
  'turkey': { lat: 39.93, lng: 32.86, name: 'Türkiye', type: 'country' },
  'türkiye': { lat: 39.93, lng: 32.86, name: 'Türkiye', type: 'country' },
  'turkiye': { lat: 39.93, lng: 32.86, name: 'Türkiye', type: 'country' },
  'turkish': { lat: 39.93, lng: 32.86, name: 'Türkiye', type: 'country' },
  'ukraine': { lat: 48.38, lng: 31.17, name: 'Ukraine', type: 'country' },
  'ukrainian': { lat: 48.38, lng: 31.17, name: 'Ukraine', type: 'country' },
  'russia': { lat: 55.75, lng: 37.62, name: 'Russia', type: 'country' },
  'russian': { lat: 55.75, lng: 37.62, name: 'Russia', type: 'country' },
  'china': { lat: 39.9, lng: 116.4, name: 'China', type: 'country' },
  'chinese': { lat: 39.9, lng: 116.4, name: 'China', type: 'country' },
  'united states': { lat: 38.9, lng: -77.04, name: 'United States', type: 'country' },
  'american': { lat: 38.9, lng: -77.04, name: 'United States', type: 'country' },
  'u.s.': { lat: 38.9, lng: -77.04, name: 'United States', type: 'country' },
  'iran': { lat: 35.69, lng: 51.39, name: 'Iran', type: 'country' },
  'iranian': { lat: 35.69, lng: 51.39, name: 'Iran', type: 'country' },
  'israel': { lat: 31.77, lng: 35.22, name: 'Israel', type: 'country' },
  'israeli': { lat: 31.77, lng: 35.22, name: 'Israel', type: 'country' },
  'palestine': { lat: 31.9, lng: 35.2, name: 'Palestine', type: 'country' },
  'palestinian': { lat: 31.9, lng: 35.2, name: 'Palestine', type: 'country' },
  'syria': { lat: 35.0, lng: 38.0, name: 'Syria', type: 'country' },
  'syrian': { lat: 35.0, lng: 38.0, name: 'Syria', type: 'country' },
  'iraq': { lat: 33.31, lng: 44.37, name: 'Iraq', type: 'country' },
  'iraqi': { lat: 33.31, lng: 44.37, name: 'Iraq', type: 'country' },
  'yemen': { lat: 15.55, lng: 48.52, name: 'Yemen', type: 'country' },
  'yemeni': { lat: 15.55, lng: 48.52, name: 'Yemen', type: 'country' },
  'houthi': { lat: 15.35, lng: 44.21, name: 'Yemen', type: 'region' },
  'sudan': { lat: 15.59, lng: 32.53, name: 'Sudan', type: 'country' },
  'sudanese': { lat: 15.59, lng: 32.53, name: 'Sudan', type: 'country' },
  'myanmar': { lat: 19.76, lng: 96.07, name: 'Myanmar', type: 'country' },
  'somalia': { lat: 2.05, lng: 45.32, name: 'Somalia', type: 'country' },
  'somali': { lat: 2.05, lng: 45.32, name: 'Somalia', type: 'country' },
  'ethiopia': { lat: 9.02, lng: 38.75, name: 'Ethiopia', type: 'country' },
  'ethiopian': { lat: 9.02, lng: 38.75, name: 'Ethiopia', type: 'country' },
  'libya': { lat: 32.90, lng: 13.18, name: 'Libya', type: 'country' },
  'libyan': { lat: 32.90, lng: 13.18, name: 'Libya', type: 'country' },
  'north korea': { lat: 39.03, lng: 125.75, name: 'North Korea', type: 'country' },
  'south korea': { lat: 37.57, lng: 126.98, name: 'South Korea', type: 'country' },
  'korean': { lat: 37.57, lng: 126.98, name: 'South Korea', type: 'country' },
  'japan': { lat: 35.68, lng: 139.69, name: 'Japan', type: 'country' },
  'japanese': { lat: 35.68, lng: 139.69, name: 'Japan', type: 'country' },
  'india': { lat: 28.61, lng: 77.21, name: 'India', type: 'country' },
  'indian': { lat: 28.61, lng: 77.21, name: 'India', type: 'country' },
  'pakistan': { lat: 33.69, lng: 73.04, name: 'Pakistan', type: 'country' },
  'pakistani': { lat: 33.69, lng: 73.04, name: 'Pakistan', type: 'country' },
  'afghanistan': { lat: 34.53, lng: 69.17, name: 'Afghanistan', type: 'country' },
  'afghan': { lat: 34.53, lng: 69.17, name: 'Afghanistan', type: 'country' },
  'saudi arabia': { lat: 24.71, lng: 46.68, name: 'Saudi Arabia', type: 'country' },
  'saudi': { lat: 24.71, lng: 46.68, name: 'Saudi Arabia', type: 'country' },
  'egypt': { lat: 30.04, lng: 31.24, name: 'Egypt', type: 'country' },
  'egyptian': { lat: 30.04, lng: 31.24, name: 'Egypt', type: 'country' },
  'germany': { lat: 52.52, lng: 13.41, name: 'Germany', type: 'country' },
  'german': { lat: 52.52, lng: 13.41, name: 'Germany', type: 'country' },
  'france': { lat: 48.86, lng: 2.35, name: 'France', type: 'country' },
  'french': { lat: 48.86, lng: 2.35, name: 'France', type: 'country' },
  'united kingdom': { lat: 51.51, lng: -0.13, name: 'United Kingdom', type: 'country' },
  'british': { lat: 51.51, lng: -0.13, name: 'United Kingdom', type: 'country' },
  'uk': { lat: 51.51, lng: -0.13, name: 'United Kingdom', type: 'country' },
  'brazil': { lat: -15.79, lng: -47.88, name: 'Brazil', type: 'country' },
  'brazilian': { lat: -15.79, lng: -47.88, name: 'Brazil', type: 'country' },
  'australia': { lat: -35.28, lng: 149.13, name: 'Australia', type: 'country' },
  'australian': { lat: -35.28, lng: 149.13, name: 'Australia', type: 'country' },
  'taiwan': { lat: 25.03, lng: 121.57, name: 'Taiwan', type: 'country' },
  'taiwanese': { lat: 25.03, lng: 121.57, name: 'Taiwan', type: 'country' },
  'nigeria': { lat: 9.06, lng: 7.49, name: 'Nigeria', type: 'country' },
  'nigerian': { lat: 9.06, lng: 7.49, name: 'Nigeria', type: 'country' },
  'mexico': { lat: 19.43, lng: -99.13, name: 'Mexico', type: 'country' },
  'mexican': { lat: 19.43, lng: -99.13, name: 'Mexico', type: 'country' },
  'canada': { lat: 45.42, lng: -75.70, name: 'Canada', type: 'country' },
  'canadian': { lat: 45.42, lng: -75.70, name: 'Canada', type: 'country' },
  'italy': { lat: 41.90, lng: 12.50, name: 'Italy', type: 'country' },
  'italian': { lat: 41.90, lng: 12.50, name: 'Italy', type: 'country' },
  'spain': { lat: 40.42, lng: -3.70, name: 'Spain', type: 'country' },
  'spanish': { lat: 40.42, lng: -3.70, name: 'Spain', type: 'country' },
  'poland': { lat: 52.23, lng: 21.01, name: 'Poland', type: 'country' },
  'polish': { lat: 52.23, lng: 21.01, name: 'Poland', type: 'country' },
  'south africa': { lat: -25.75, lng: 28.19, name: 'South Africa', type: 'country' },
  'venezuela': { lat: 10.49, lng: -66.88, name: 'Venezuela', type: 'country' },
  'venezuelan': { lat: 10.49, lng: -66.88, name: 'Venezuela', type: 'country' },
  'congo': { lat: -4.32, lng: 15.31, name: 'DR Congo', type: 'country' },
  'congolese': { lat: -4.32, lng: 15.31, name: 'DR Congo', type: 'country' },
  'lebanon': { lat: 33.89, lng: 35.50, name: 'Lebanon', type: 'country' },
  'lebanese': { lat: 33.89, lng: 35.50, name: 'Lebanon', type: 'country' },
  'mali': { lat: 12.64, lng: -8.00, name: 'Mali', type: 'country' },
  'malian': { lat: 12.64, lng: -8.00, name: 'Mali', type: 'country' },
  'morocco': { lat: 34.02, lng: -6.83, name: 'Morocco', type: 'country' },
  'tunisia': { lat: 36.81, lng: 10.17, name: 'Tunisia', type: 'country' },
  'algeria': { lat: 36.75, lng: 3.06, name: 'Algeria', type: 'country' },
  'colombia': { lat: 4.71, lng: -74.07, name: 'Colombia', type: 'country' },
  'argentina': { lat: -34.60, lng: -58.38, name: 'Argentina', type: 'country' },
  'chile': { lat: -33.45, lng: -70.67, name: 'Chile', type: 'country' },
  'peru': { lat: -12.05, lng: -77.04, name: 'Peru', type: 'country' },
  'indonesia': { lat: -6.21, lng: 106.85, name: 'Indonesia', type: 'country' },
  'indonesian': { lat: -6.21, lng: 106.85, name: 'Indonesia', type: 'country' },
  'philippines': { lat: 14.60, lng: 120.98, name: 'Philippines', type: 'country' },
  'philippine': { lat: 14.60, lng: 120.98, name: 'Philippines', type: 'country' },
  'thailand': { lat: 13.76, lng: 100.50, name: 'Thailand', type: 'country' },
  'vietnam': { lat: 21.03, lng: 105.85, name: 'Vietnam', type: 'country' },
  'malaysia': { lat: 3.14, lng: 101.69, name: 'Malaysia', type: 'country' },
  'singapore': { lat: 1.35, lng: 103.82, name: 'Singapore', type: 'country' },
  'greece': { lat: 37.98, lng: 23.73, name: 'Greece', type: 'country' },
  'greek': { lat: 37.98, lng: 23.73, name: 'Greece', type: 'country' },
  'romania': { lat: 44.43, lng: 26.10, name: 'Romania', type: 'country' },
  'hungary': { lat: 47.50, lng: 19.04, name: 'Hungary', type: 'country' },
  'czech': { lat: 50.08, lng: 14.44, name: 'Czech Republic', type: 'country' },
  'sweden': { lat: 59.33, lng: 18.07, name: 'Sweden', type: 'country' },
  'norway': { lat: 59.91, lng: 10.75, name: 'Norway', type: 'country' },
  'finland': { lat: 60.17, lng: 24.94, name: 'Finland', type: 'country' },
  'denmark': { lat: 55.68, lng: 12.57, name: 'Denmark', type: 'country' },
  'netherlands': { lat: 52.37, lng: 4.90, name: 'Netherlands', type: 'country' },
  'dutch': { lat: 52.37, lng: 4.90, name: 'Netherlands', type: 'country' },
  'belgium': { lat: 50.85, lng: 4.35, name: 'Belgium', type: 'country' },
  'switzerland': { lat: 46.95, lng: 7.45, name: 'Switzerland', type: 'country' },
  'swiss': { lat: 46.95, lng: 7.45, name: 'Switzerland', type: 'country' },
  'austria': { lat: 48.21, lng: 16.37, name: 'Austria', type: 'country' },
  'portugal': { lat: 38.72, lng: -9.14, name: 'Portugal', type: 'country' },
  'ireland': { lat: 53.35, lng: -6.26, name: 'Ireland', type: 'country' },
  'kenya': { lat: -1.29, lng: 36.82, name: 'Kenya', type: 'country' },
  'kenyan': { lat: -1.29, lng: 36.82, name: 'Kenya', type: 'country' },
  'uganda': { lat: 0.31, lng: 32.58, name: 'Uganda', type: 'country' },
  'tanzania': { lat: -6.79, lng: 39.28, name: 'Tanzania', type: 'country' },
  'mozambique': { lat: -25.97, lng: 32.59, name: 'Mozambique', type: 'country' },
  'cameroon': { lat: 3.87, lng: 11.52, name: 'Cameroon', type: 'country' },
  'niger': { lat: 13.51, lng: 2.13, name: 'Niger', type: 'country' },
  'chad': { lat: 12.13, lng: 15.05, name: 'Chad', type: 'country' },
  'qatar': { lat: 25.29, lng: 51.53, name: 'Qatar', type: 'country' },
  'uae': { lat: 24.45, lng: 54.65, name: 'UAE', type: 'country' },
  'emirates': { lat: 24.45, lng: 54.65, name: 'UAE', type: 'country' },
  'bahrain': { lat: 26.07, lng: 50.56, name: 'Bahrain', type: 'country' },
  'oman': { lat: 23.61, lng: 58.54, name: 'Oman', type: 'country' },
  'kuwait': { lat: 29.38, lng: 47.99, name: 'Kuwait', type: 'country' },
  'jordan': { lat: 31.95, lng: 35.93, name: 'Jordan', type: 'country' },
  'jordanian': { lat: 31.95, lng: 35.93, name: 'Jordan', type: 'country' },
  'georgia': { lat: 41.72, lng: 44.79, name: 'Georgia', type: 'country' },
  'azerbaijan': { lat: 40.41, lng: 49.87, name: 'Azerbaijan', type: 'country' },
  'armenia': { lat: 40.18, lng: 44.51, name: 'Armenia', type: 'country' },
  'uzbekistan': { lat: 41.30, lng: 69.28, name: 'Uzbekistan', type: 'country' },
  'kazakhstan': { lat: 51.17, lng: 71.43, name: 'Kazakhstan', type: 'country' },
  'belarus': { lat: 53.90, lng: 27.57, name: 'Belarus', type: 'country' },
  'belarusian': { lat: 53.90, lng: 27.57, name: 'Belarus', type: 'country' },
  'serbia': { lat: 44.79, lng: 20.47, name: 'Serbia', type: 'country' },
  'serbian': { lat: 44.79, lng: 20.47, name: 'Serbia', type: 'country' },
  'croatia': { lat: 45.81, lng: 15.98, name: 'Croatia', type: 'country' },
  'bosnia': { lat: 43.86, lng: 18.41, name: 'Bosnia', type: 'country' },
  'kosovo': { lat: 42.66, lng: 21.17, name: 'Kosovo', type: 'country' },
  'albania': { lat: 41.33, lng: 19.82, name: 'Albania', type: 'country' },
  'bulgaria': { lat: 42.70, lng: 23.32, name: 'Bulgaria', type: 'country' },
  'moldova': { lat: 47.01, lng: 28.86, name: 'Moldova', type: 'country' },
  'latvia': { lat: 56.95, lng: 24.11, name: 'Latvia', type: 'country' },
  'lithuania': { lat: 54.69, lng: 25.28, name: 'Lithuania', type: 'country' },
  'estonia': { lat: 59.44, lng: 24.75, name: 'Estonia', type: 'country' },
  'cuba': { lat: 23.11, lng: -82.37, name: 'Cuba', type: 'country' },
  'haiti': { lat: 18.54, lng: -72.34, name: 'Haiti', type: 'country' },
  'nicaragua': { lat: 12.14, lng: -86.25, name: 'Nicaragua', type: 'country' },
  'ecuador': { lat: -0.18, lng: -78.47, name: 'Ecuador', type: 'country' },
  'bolivia': { lat: -16.50, lng: -68.15, name: 'Bolivia', type: 'country' },
  'new zealand': { lat: -41.29, lng: 174.78, name: 'New Zealand', type: 'country' },
  'nepal': { lat: 27.72, lng: 85.32, name: 'Nepal', type: 'country' },
  'bangladesh': { lat: 23.81, lng: 90.41, name: 'Bangladesh', type: 'country' },
  'sri lanka': { lat: 6.93, lng: 79.84, name: 'Sri Lanka', type: 'country' },
  'cambodia': { lat: 11.56, lng: 104.92, name: 'Cambodia', type: 'country' },

  // --- Major Cities ---
  'istanbul': { lat: 41.01, lng: 28.98, name: 'Istanbul', type: 'city' },
  'ankara': { lat: 39.93, lng: 32.86, name: 'Ankara', type: 'city' },
  'kyiv': { lat: 50.45, lng: 30.52, name: 'Kyiv', type: 'city' },
  'kiev': { lat: 50.45, lng: 30.52, name: 'Kyiv', type: 'city' },
  'moscow': { lat: 55.76, lng: 37.62, name: 'Moscow', type: 'city' },
  'beijing': { lat: 39.9, lng: 116.4, name: 'Beijing', type: 'city' },
  'washington': { lat: 38.9, lng: -77.04, name: 'Washington D.C.', type: 'city' },
  'new york': { lat: 40.71, lng: -74.01, name: 'New York', type: 'city' },
  'london': { lat: 51.51, lng: -0.13, name: 'London', type: 'city' },
  'paris': { lat: 48.86, lng: 2.35, name: 'Paris', type: 'city' },
  'berlin': { lat: 52.52, lng: 13.41, name: 'Berlin', type: 'city' },
  'tokyo': { lat: 35.68, lng: 139.69, name: 'Tokyo', type: 'city' },
  'tehran': { lat: 35.69, lng: 51.39, name: 'Tehran', type: 'city' },
  'damascus': { lat: 33.51, lng: 36.29, name: 'Damascus', type: 'city' },
  'baghdad': { lat: 33.31, lng: 44.37, name: 'Baghdad', type: 'city' },
  'kabul': { lat: 34.53, lng: 69.17, name: 'Kabul', type: 'city' },
  'cairo': { lat: 30.04, lng: 31.24, name: 'Cairo', type: 'city' },
  'riyadh': { lat: 24.71, lng: 46.68, name: 'Riyadh', type: 'city' },
  'jerusalem': { lat: 31.77, lng: 35.22, name: 'Jerusalem', type: 'city' },
  'tel aviv': { lat: 32.09, lng: 34.78, name: 'Tel Aviv', type: 'city' },
  'gaza': { lat: 31.52, lng: 34.46, name: 'Gaza', type: 'city' },
  'west bank': { lat: 31.95, lng: 35.20, name: 'West Bank', type: 'region' },
  'rafah': { lat: 31.30, lng: 34.25, name: 'Rafah', type: 'city' },
  'beirut': { lat: 33.89, lng: 35.50, name: 'Beirut', type: 'city' },
  'aleppo': { lat: 36.20, lng: 37.16, name: 'Aleppo', type: 'city' },
  'idlib': { lat: 35.93, lng: 36.63, name: 'Idlib', type: 'city' },
  'khartoum': { lat: 15.59, lng: 32.53, name: 'Khartoum', type: 'city' },
  'mogadishu': { lat: 2.05, lng: 45.32, name: 'Mogadishu', type: 'city' },
  'addis ababa': { lat: 9.02, lng: 38.75, name: 'Addis Ababa', type: 'city' },
  'tripoli': { lat: 32.90, lng: 13.18, name: 'Tripoli', type: 'city' },
  'pyongyang': { lat: 39.03, lng: 125.75, name: 'Pyongyang', type: 'city' },
  'seoul': { lat: 37.57, lng: 126.98, name: 'Seoul', type: 'city' },
  'taipei': { lat: 25.03, lng: 121.57, name: 'Taipei', type: 'city' },
  'new delhi': { lat: 28.61, lng: 77.21, name: 'New Delhi', type: 'city' },
  'mumbai': { lat: 19.08, lng: 72.88, name: 'Mumbai', type: 'city' },
  'islamabad': { lat: 33.69, lng: 73.04, name: 'Islamabad', type: 'city' },
  'shanghai': { lat: 31.23, lng: 121.47, name: 'Shanghai', type: 'city' },
  'hong kong': { lat: 22.28, lng: 114.16, name: 'Hong Kong', type: 'city' },
  'dubai': { lat: 25.20, lng: 55.27, name: 'Dubai', type: 'city' },
  'abu dhabi': { lat: 24.45, lng: 54.65, name: 'Abu Dhabi', type: 'city' },
  'doha': { lat: 25.29, lng: 51.53, name: 'Doha', type: 'city' },
  'singapore city': { lat: 1.28, lng: 103.85, name: 'Singapore', type: 'city' },
  'rome': { lat: 41.90, lng: 12.50, name: 'Rome', type: 'city' },
  'madrid': { lat: 40.42, lng: -3.70, name: 'Madrid', type: 'city' },
  'brussels': { lat: 50.85, lng: 4.35, name: 'Brussels', type: 'city' },
  'geneva': { lat: 46.20, lng: 6.15, name: 'Geneva', type: 'city' },
  'vienna': { lat: 48.21, lng: 16.37, name: 'Vienna', type: 'city' },
  'zurich': { lat: 47.37, lng: 8.54, name: 'Zurich', type: 'city' },
  'ottawa': { lat: 45.42, lng: -75.70, name: 'Ottawa', type: 'city' },
  'canberra': { lat: -35.28, lng: 149.13, name: 'Canberra', type: 'city' },
  'sao paulo': { lat: -23.55, lng: -46.63, name: 'São Paulo', type: 'city' },
  'mexico city': { lat: 19.43, lng: -99.13, name: 'Mexico City', type: 'city' },
  'frankfurt': { lat: 50.11, lng: 8.68, name: 'Frankfurt', type: 'city' },
  'warsaw': { lat: 52.23, lng: 21.01, name: 'Warsaw', type: 'city' },
  'bucharest': { lat: 44.43, lng: 26.10, name: 'Bucharest', type: 'city' },
  'nairobi': { lat: -1.29, lng: 36.82, name: 'Nairobi', type: 'city' },
  'lagos': { lat: 6.52, lng: 3.38, name: 'Lagos', type: 'city' },
  'pretoria': { lat: -25.75, lng: 28.19, name: 'Pretoria', type: 'city' },
  'johannesburg': { lat: -26.20, lng: 28.05, name: 'Johannesburg', type: 'city' },
  'amman': { lat: 31.95, lng: 35.93, name: 'Amman', type: 'city' },
  'muscat': { lat: 23.61, lng: 58.54, name: 'Muscat', type: 'city' },
  'tbilisi': { lat: 41.72, lng: 44.79, name: 'Tbilisi', type: 'city' },
  'baku': { lat: 40.41, lng: 49.87, name: 'Baku', type: 'city' },
  'minsk': { lat: 53.90, lng: 27.57, name: 'Minsk', type: 'city' },
  'belgrade': { lat: 44.79, lng: 20.47, name: 'Belgrade', type: 'city' },
  'athens': { lat: 37.98, lng: 23.73, name: 'Athens', type: 'city' },
  'stockholm': { lat: 59.33, lng: 18.07, name: 'Stockholm', type: 'city' },
  'oslo': { lat: 59.91, lng: 10.75, name: 'Oslo', type: 'city' },
  'helsinki': { lat: 60.17, lng: 24.94, name: 'Helsinki', type: 'city' },
  'copenhagen': { lat: 55.68, lng: 12.57, name: 'Copenhagen', type: 'city' },
  'amsterdam': { lat: 52.37, lng: 4.90, name: 'Amsterdam', type: 'city' },
  'dublin': { lat: 53.35, lng: -6.26, name: 'Dublin', type: 'city' },
  'lisbon': { lat: 38.72, lng: -9.14, name: 'Lisbon', type: 'city' },
  'manila': { lat: 14.60, lng: 120.98, name: 'Manila', type: 'city' },
  'jakarta': { lat: -6.21, lng: 106.85, name: 'Jakarta', type: 'city' },
  'hanoi': { lat: 21.03, lng: 105.85, name: 'Hanoi', type: 'city' },
  'bangkok': { lat: 13.76, lng: 100.50, name: 'Bangkok', type: 'city' },
  'kuala lumpur': { lat: 3.14, lng: 101.69, name: 'Kuala Lumpur', type: 'city' },
  'karachi': { lat: 24.86, lng: 67.00, name: 'Karachi', type: 'city' },
  'kolkata': { lat: 22.57, lng: 88.36, name: 'Kolkata', type: 'city' },
  'chennai': { lat: 13.08, lng: 80.27, name: 'Chennai', type: 'city' },
  'bengaluru': { lat: 12.97, lng: 77.59, name: 'Bengaluru', type: 'city' },
  'bangalore': { lat: 12.97, lng: 77.59, name: 'Bengaluru', type: 'city' },
  'sydney': { lat: -33.87, lng: 151.21, name: 'Sydney', type: 'city' },
  'melbourne': { lat: -37.81, lng: 144.96, name: 'Melbourne', type: 'city' },
  'brisbane': { lat: -27.47, lng: 153.03, name: 'Brisbane', type: 'city' },
  'perth': { lat: -31.95, lng: 115.86, name: 'Perth', type: 'city' },
  'adelaide': { lat: -34.93, lng: 138.60, name: 'Adelaide', type: 'city' },
  'auckland': { lat: -36.85, lng: 174.76, name: 'Auckland', type: 'city' },
  'wellington': { lat: -41.29, lng: 174.78, name: 'Wellington', type: 'city' },

  // US cities (previously only Washington and New York were present)
  'los angeles': { lat: 34.05, lng: -118.24, name: 'Los Angeles', type: 'city' },
  'chicago': { lat: 41.88, lng: -87.63, name: 'Chicago', type: 'city' },
  'houston': { lat: 29.76, lng: -95.37, name: 'Houston', type: 'city' },
  'phoenix': { lat: 33.45, lng: -112.07, name: 'Phoenix', type: 'city' },
  'san antonio': { lat: 29.42, lng: -98.49, name: 'San Antonio', type: 'city' },
  'san diego': { lat: 32.72, lng: -117.16, name: 'San Diego', type: 'city' },
  'dallas': { lat: 32.78, lng: -96.80, name: 'Dallas', type: 'city' },
  'austin': { lat: 30.27, lng: -97.74, name: 'Austin', type: 'city' },
  'san francisco': { lat: 37.77, lng: -122.42, name: 'San Francisco', type: 'city' },
  'seattle': { lat: 47.61, lng: -122.33, name: 'Seattle', type: 'city' },
  'denver': { lat: 39.74, lng: -104.99, name: 'Denver', type: 'city' },
  'boston': { lat: 42.36, lng: -71.06, name: 'Boston', type: 'city' },
  'miami': { lat: 25.76, lng: -80.19, name: 'Miami', type: 'city' },
  'atlanta': { lat: 33.75, lng: -84.39, name: 'Atlanta', type: 'city' },
  'las vegas': { lat: 36.17, lng: -115.14, name: 'Las Vegas', type: 'city' },
  'portland': { lat: 45.52, lng: -122.68, name: 'Portland', type: 'city' },

  // Canadian provinces & territories (region entries point at the
  // capital, the same convention the country entries above use;
  // 'british columbia' uses the provincial centre instead, as its
  // capital is on the province's southern tip)
  'british columbia': { lat: 53.73, lng: -127.00, name: 'British Columbia', type: 'region' },
  'alberta': { lat: 53.55, lng: -113.49, name: 'Alberta', type: 'region' },
  'saskatchewan': { lat: 50.45, lng: -104.61, name: 'Saskatchewan', type: 'region' },
  'manitoba': { lat: 49.90, lng: -97.14, name: 'Manitoba', type: 'region' },
  'ontario': { lat: 43.65, lng: -79.38, name: 'Ontario', type: 'region' },
  'quebec': { lat: 46.81, lng: -71.21, name: 'Quebec', type: 'region' },
  'new brunswick': { lat: 45.96, lng: -66.64, name: 'New Brunswick', type: 'region' },
  'nova scotia': { lat: 44.65, lng: -63.57, name: 'Nova Scotia', type: 'region' },
  'prince edward island': { lat: 46.24, lng: -63.13, name: 'Prince Edward Island', type: 'region' },
  'newfoundland and labrador': { lat: 47.56, lng: -52.71, name: 'Newfoundland and Labrador', type: 'region' },
  'newfoundland': { lat: 47.56, lng: -52.71, name: 'Newfoundland', type: 'region' },
  'labrador': { lat: 53.31, lng: -60.33, name: 'Labrador', type: 'region' },
  'yukon': { lat: 60.72, lng: -135.05, name: 'Yukon', type: 'region' },
  'northwest territories': { lat: 62.45, lng: -114.37, name: 'Northwest Territories', type: 'region' },
  'nunavut': { lat: 63.75, lng: -68.52, name: 'Nunavut', type: 'region' },

  // Canadian cities (previously Ottawa was the only one present)
  'toronto': { lat: 43.65, lng: -79.38, name: 'Toronto', type: 'city' },
  'montreal': { lat: 45.50, lng: -73.57, name: 'Montreal', type: 'city' },
  'calgary': { lat: 51.05, lng: -114.07, name: 'Calgary', type: 'city' },
  'edmonton': { lat: 53.55, lng: -113.49, name: 'Edmonton', type: 'city' },
  'winnipeg': { lat: 49.90, lng: -97.14, name: 'Winnipeg', type: 'city' },
  'quebec city': { lat: 46.81, lng: -71.21, name: 'Quebec City', type: 'city' },
  'hamilton': { lat: 43.26, lng: -79.87, name: 'Hamilton', type: 'city' },
  'halifax': { lat: 44.65, lng: -63.57, name: 'Halifax', type: 'city' },
  'saskatoon': { lat: 52.13, lng: -106.67, name: 'Saskatoon', type: 'city' },
  'regina': { lat: 50.45, lng: -104.61, name: 'Regina', type: 'city' },
  'kitchener': { lat: 43.45, lng: -80.49, name: 'Kitchener', type: 'city' },
  'windsor': { lat: 42.31, lng: -83.04, name: 'Windsor', type: 'city' },
  'gatineau': { lat: 45.48, lng: -75.65, name: 'Gatineau', type: 'city' },
  'mississauga': { lat: 43.59, lng: -79.64, name: 'Mississauga', type: 'city' },
  'brampton': { lat: 43.68, lng: -79.76, name: 'Brampton', type: 'city' },
  'thunder bay': { lat: 48.38, lng: -89.25, name: 'Thunder Bay', type: 'city' },
  "st. john's": { lat: 47.56, lng: -52.71, name: "St. John's", type: 'city' },
  "st john's": { lat: 47.56, lng: -52.71, name: "St. John's", type: 'city' },
  'fredericton': { lat: 45.96, lng: -66.64, name: 'Fredericton', type: 'city' },
  'charlottetown': { lat: 46.24, lng: -63.13, name: 'Charlottetown', type: 'city' },
  'whitehorse': { lat: 60.72, lng: -135.05, name: 'Whitehorse', type: 'city' },
  'yellowknife': { lat: 62.45, lng: -114.37, name: 'Yellowknife', type: 'city' },
  'iqaluit': { lat: 63.75, lng: -68.52, name: 'Iqaluit', type: 'city' },
  'vancouver': { lat: 49.28, lng: -123.12, name: 'Vancouver', type: 'city' },
  'surrey': { lat: 49.19, lng: -122.85, name: 'Surrey', type: 'city' },
  'burnaby': { lat: 49.25, lng: -122.97, name: 'Burnaby', type: 'city' },
  'richmond': { lat: 49.17, lng: -123.14, name: 'Richmond', type: 'city' },
  'kelowna': { lat: 49.89, lng: -119.50, name: 'Kelowna', type: 'city' },
  'victoria': { lat: 48.43, lng: -123.37, name: 'Victoria', type: 'city' },
  'langley': { lat: 49.10, lng: -122.66, name: 'Langley', type: 'city' },
  'abbotsford': { lat: 49.05, lng: -122.33, name: 'Abbotsford', type: 'city' },
  'kamloops': { lat: 50.68, lng: -120.34, name: 'Kamloops', type: 'city' },
  'prince george': { lat: 53.92, lng: -122.75, name: 'Prince George', type: 'city' },
  'nanaimo': { lat: 49.17, lng: -123.94, name: 'Nanaimo', type: 'city' },
  'chilliwack': { lat: 49.16, lng: -121.95, name: 'Chilliwack', type: 'city' },
  'maple ridge': { lat: 49.22, lng: -122.60, name: 'Maple Ridge', type: 'city' },
  'fort st john': { lat: 56.25, lng: -120.85, name: 'Fort St. John', type: 'city' },
  'tumbler ridge': { lat: 55.13, lng: -121.00, name: 'Tumbler Ridge', type: 'city' },

  // --- Canada v2 expansion (additive only; no v1 entry was changed) ---
  // Duplicate-name handling, deliberate and matching the table's
  // single-entry-per-bare-name design:
  //  * bare 'london' stays London, UK (pre-existing). The compound keys
  //    below make Canadian context win: they are longer, so they outrank
  //    both 'london' and 'ontario'/'canada' when the full phrase appears.
  //  * bare 'sydney' stays Sydney, Australia (pre-existing). Compounds
  //    below route Nova Scotia context to Sydney, NS.
  //  * bare 'victoria' is Victoria, BC; 'hamilton' is Hamilton, Ontario;
  //    'windsor' is Windsor, Ontario; 'richmond' is Richmond, BC, while
  //    'richmond hill' is the Ontario city.
  //  * 'saint john' is Saint John, New Brunswick, and is a different
  //    place from "st. john's" (St. John's, Newfoundland, above). The
  //    'saint john, new brunswick' compounds are needed because the bare
  //    region key 'new brunswick' (13 chars) would otherwise outrank
  //    'saint john' (10 chars) in that phrase.
  //  * bare 'delta' was deliberately NOT added: 'delta' is a common
  //    generic word. Only the British Columbia compounds below resolve.
  //  * bare 'york' was deliberately NOT added (substring/UK issues);
  //    'yorkton', Saskatchewan is a distinct whole word.
  //  * 'churchill' is the Manitoba port town; the whole-word pass makes
  //    the bare key reasonably safe, and no other Churchill entry existed.
  //  * 'cambridge', 'waterloo', 'cornwall' and 'peterborough' are the
  //    Ontario cities of those names in this Canada edition (single
  //    entry per bare name, as with 'georgia' the country elsewhere).
  'london ontario': { lat: 42.98, lng: -81.25, name: 'London, Ontario', type: 'city' },
  'london, ontario': { lat: 42.98, lng: -81.25, name: 'London, Ontario', type: 'city' },
  'london canada': { lat: 42.98, lng: -81.25, name: 'London, Ontario', type: 'city' },
  'london, canada': { lat: 42.98, lng: -81.25, name: 'London, Ontario', type: 'city' },
  'sydney, nova scotia': { lat: 46.14, lng: -60.19, name: 'Sydney, Nova Scotia', type: 'city' },
  'sydney nova scotia': { lat: 46.14, lng: -60.19, name: 'Sydney, Nova Scotia', type: 'city' },
  'sydney, canada': { lat: 46.14, lng: -60.19, name: 'Sydney, Nova Scotia', type: 'city' },
  'sydney canada': { lat: 46.14, lng: -60.19, name: 'Sydney, Nova Scotia', type: 'city' },
  'saint john': { lat: 45.27, lng: -66.06, name: 'Saint John', type: 'city' },
  'saint john, new brunswick': { lat: 45.27, lng: -66.06, name: 'Saint John', type: 'city' },
  'saint john new brunswick': { lat: 45.27, lng: -66.06, name: 'Saint John', type: 'city' },
  'delta, british columbia': { lat: 49.08, lng: -122.99, name: 'Delta', type: 'city' },
  'delta, bc': { lat: 49.08, lng: -122.99, name: 'Delta', type: 'city' },

  // British Columbia — additional cities and towns
  'coquitlam': { lat: 49.28, lng: -122.79, name: 'Coquitlam', type: 'city' },
  'north vancouver': { lat: 49.32, lng: -123.07, name: 'North Vancouver', type: 'city' },
  'new westminster': { lat: 49.21, lng: -122.91, name: 'New Westminster', type: 'city' },
  'port coquitlam': { lat: 49.26, lng: -122.78, name: 'Port Coquitlam', type: 'city' },
  'vernon': { lat: 50.27, lng: -119.27, name: 'Vernon', type: 'city' },
  'penticton': { lat: 49.50, lng: -119.59, name: 'Penticton', type: 'city' },
  'courtenay': { lat: 49.69, lng: -124.99, name: 'Courtenay', type: 'city' },
  'campbell river': { lat: 50.03, lng: -125.24, name: 'Campbell River', type: 'city' },
  'cranbrook': { lat: 49.51, lng: -115.77, name: 'Cranbrook', type: 'city' },
  'prince rupert': { lat: 54.32, lng: -130.32, name: 'Prince Rupert', type: 'city' },
  'terrace': { lat: 54.52, lng: -128.60, name: 'Terrace', type: 'city' },
  'dawson creek': { lat: 55.76, lng: -120.24, name: 'Dawson Creek', type: 'city' },
  'williams lake': { lat: 52.13, lng: -122.14, name: 'Williams Lake', type: 'city' },
  'squamish': { lat: 49.70, lng: -123.16, name: 'Squamish', type: 'city' },
  'whistler': { lat: 50.12, lng: -122.96, name: 'Whistler', type: 'city' },

  // Alberta — additional cities and towns
  'red deer': { lat: 52.27, lng: -113.81, name: 'Red Deer', type: 'city' },
  'lethbridge': { lat: 49.69, lng: -112.85, name: 'Lethbridge', type: 'city' },
  'medicine hat': { lat: 50.04, lng: -110.68, name: 'Medicine Hat', type: 'city' },
  'grande prairie': { lat: 55.17, lng: -118.79, name: 'Grande Prairie', type: 'city' },
  'airdrie': { lat: 51.29, lng: -114.01, name: 'Airdrie', type: 'city' },
  'spruce grove': { lat: 53.55, lng: -113.90, name: 'Spruce Grove', type: 'city' },
  'st. albert': { lat: 53.63, lng: -113.63, name: 'St. Albert', type: 'city' },
  'st albert': { lat: 53.63, lng: -113.63, name: 'St. Albert', type: 'city' },
  'fort mcmurray': { lat: 56.73, lng: -111.38, name: 'Fort McMurray', type: 'city' },
  'banff': { lat: 51.18, lng: -115.57, name: 'Banff', type: 'city' },
  'canmore': { lat: 51.09, lng: -115.36, name: 'Canmore', type: 'city' },
  'okotoks': { lat: 50.73, lng: -113.98, name: 'Okotoks', type: 'city' },
  'lloydminster': { lat: 53.28, lng: -110.01, name: 'Lloydminster', type: 'city' },

  // Saskatchewan — additional cities
  'prince albert': { lat: 53.20, lng: -105.75, name: 'Prince Albert', type: 'city' },
  'moose jaw': { lat: 50.39, lng: -105.53, name: 'Moose Jaw', type: 'city' },
  'yorkton': { lat: 51.21, lng: -102.46, name: 'Yorkton', type: 'city' },
  'swift current': { lat: 50.29, lng: -107.80, name: 'Swift Current', type: 'city' },
  'north battleford': { lat: 52.78, lng: -108.30, name: 'North Battleford', type: 'city' },

  // Manitoba — additional cities and towns
  'brandon': { lat: 49.85, lng: -99.95, name: 'Brandon', type: 'city' },
  'steinbach': { lat: 49.53, lng: -96.68, name: 'Steinbach', type: 'city' },
  'thompson': { lat: 55.74, lng: -97.86, name: 'Thompson', type: 'city' },
  'portage la prairie': { lat: 49.97, lng: -98.29, name: 'Portage la Prairie', type: 'city' },
  'flin flon': { lat: 54.77, lng: -101.88, name: 'Flin Flon', type: 'city' },
  'churchill': { lat: 58.77, lng: -94.17, name: 'Churchill', type: 'city' },

  // Ontario — additional cities
  'guelph': { lat: 43.54, lng: -80.25, name: 'Guelph', type: 'city' },
  'barrie': { lat: 44.39, lng: -79.69, name: 'Barrie', type: 'city' },
  'kingston': { lat: 44.23, lng: -76.48, name: 'Kingston', type: 'city' },
  'oshawa': { lat: 43.90, lng: -78.86, name: 'Oshawa', type: 'city' },
  'whitby': { lat: 43.88, lng: -78.94, name: 'Whitby', type: 'city' },
  'vaughan': { lat: 43.84, lng: -79.51, name: 'Vaughan', type: 'city' },
  'markham': { lat: 43.86, lng: -79.34, name: 'Markham', type: 'city' },
  'richmond hill': { lat: 43.88, lng: -79.44, name: 'Richmond Hill', type: 'city' },
  'oakville': { lat: 43.47, lng: -79.69, name: 'Oakville', type: 'city' },
  'burlington': { lat: 43.33, lng: -79.80, name: 'Burlington', type: 'city' },
  'milton': { lat: 43.51, lng: -79.88, name: 'Milton', type: 'city' },
  'cambridge': { lat: 43.36, lng: -80.31, name: 'Cambridge', type: 'city' },
  'waterloo': { lat: 43.46, lng: -80.52, name: 'Waterloo', type: 'city' },
  'st. catharines': { lat: 43.16, lng: -79.25, name: 'St. Catharines', type: 'city' },
  'st catharines': { lat: 43.16, lng: -79.25, name: 'St. Catharines', type: 'city' },
  'niagara falls': { lat: 43.09, lng: -79.08, name: 'Niagara Falls', type: 'city' },
  'greater sudbury': { lat: 46.49, lng: -81.01, name: 'Greater Sudbury', type: 'city' },
  'sudbury': { lat: 46.49, lng: -81.01, name: 'Sudbury', type: 'city' },
  'north bay': { lat: 46.31, lng: -79.46, name: 'North Bay', type: 'city' },
  'sault ste. marie': { lat: 46.52, lng: -84.35, name: 'Sault Ste. Marie', type: 'city' },
  'sault ste marie': { lat: 46.52, lng: -84.35, name: 'Sault Ste. Marie', type: 'city' },
  'belleville': { lat: 44.16, lng: -77.38, name: 'Belleville', type: 'city' },
  'peterborough': { lat: 44.31, lng: -78.32, name: 'Peterborough', type: 'city' },
  'cornwall': { lat: 45.02, lng: -74.73, name: 'Cornwall', type: 'city' },
  'timmins': { lat: 48.48, lng: -81.33, name: 'Timmins', type: 'city' },
  'kenora': { lat: 49.77, lng: -94.49, name: 'Kenora', type: 'city' },

  // Quebec — additional cities (accented and unaccented variants)
  'laval': { lat: 45.56, lng: -73.71, name: 'Laval', type: 'city' },
  'longueuil': { lat: 45.53, lng: -73.52, name: 'Longueuil', type: 'city' },
  'sherbrooke': { lat: 45.40, lng: -71.89, name: 'Sherbrooke', type: 'city' },
  'saguenay': { lat: 48.43, lng: -71.07, name: 'Saguenay', type: 'city' },
  'lévis': { lat: 46.80, lng: -71.18, name: 'Lévis', type: 'city' },
  'levis': { lat: 46.80, lng: -71.18, name: 'Lévis', type: 'city' },
  'trois-rivières': { lat: 46.34, lng: -72.54, name: 'Trois-Rivières', type: 'city' },
  'trois-rivieres': { lat: 46.34, lng: -72.54, name: 'Trois-Rivières', type: 'city' },
  'terrebonne': { lat: 45.70, lng: -73.64, name: 'Terrebonne', type: 'city' },
  'repentigny': { lat: 45.74, lng: -73.45, name: 'Repentigny', type: 'city' },
  'drummondville': { lat: 45.88, lng: -72.48, name: 'Drummondville', type: 'city' },
  'saint-jean-sur-richelieu': { lat: 45.31, lng: -73.26, name: 'Saint-Jean-sur-Richelieu', type: 'city' },
  'rimouski': { lat: 48.44, lng: -68.53, name: 'Rimouski', type: 'city' },
  "val-d'or": { lat: 48.10, lng: -77.78, name: "Val-d'Or", type: 'city' },
  'rouyn-noranda': { lat: 48.24, lng: -79.02, name: 'Rouyn-Noranda', type: 'city' },

  // New Brunswick — additional cities and towns
  'moncton': { lat: 46.09, lng: -64.78, name: 'Moncton', type: 'city' },
  'bathurst': { lat: 47.62, lng: -65.65, name: 'Bathurst', type: 'city' },
  'miramichi': { lat: 47.03, lng: -65.50, name: 'Miramichi', type: 'city' },
  'edmundston': { lat: 47.37, lng: -68.33, name: 'Edmundston', type: 'city' },
  'dieppe': { lat: 46.08, lng: -64.69, name: 'Dieppe', type: 'city' },

  // Nova Scotia — additional cities and towns (bare 'sydney' stays
  // Sydney, Australia; see the compound keys above)
  'truro': { lat: 45.36, lng: -63.28, name: 'Truro', type: 'city' },
  'yarmouth': { lat: 43.84, lng: -66.12, name: 'Yarmouth', type: 'city' },
  'new glasgow': { lat: 45.59, lng: -62.65, name: 'New Glasgow', type: 'city' },
  'glace bay': { lat: 46.20, lng: -59.96, name: 'Glace Bay', type: 'city' },

  // Prince Edward Island — additional town
  'summerside': { lat: 46.39, lng: -63.79, name: 'Summerside', type: 'city' },
  'montague': { lat: 46.17, lng: -62.65, name: 'Montague', type: 'city' },

  // Newfoundland and Labrador — additional cities and towns
  'corner brook': { lat: 48.95, lng: -57.95, name: 'Corner Brook', type: 'city' },
  'gander': { lat: 48.94, lng: -54.61, name: 'Gander', type: 'city' },
  'happy valley-goose bay': { lat: 53.31, lng: -60.33, name: 'Happy Valley-Goose Bay', type: 'city' },
  'labrador city': { lat: 52.94, lng: -66.92, name: 'Labrador City', type: 'city' },
  'mount pearl': { lat: 47.52, lng: -52.81, name: 'Mount Pearl', type: 'city' },
  'stephenville': { lat: 48.55, lng: -58.57, name: 'Stephenville', type: 'city' },

  // Yukon — additional communities
  'dawson city': { lat: 64.06, lng: -139.43, name: 'Dawson City', type: 'city' },
  'watson lake': { lat: 60.06, lng: -128.71, name: 'Watson Lake', type: 'city' },
  'haines junction': { lat: 60.75, lng: -137.51, name: 'Haines Junction', type: 'city' },

  // Northwest Territories — additional communities
  'inuvik': { lat: 68.36, lng: -133.55, name: 'Inuvik', type: 'city' },
  'hay river': { lat: 60.82, lng: -115.79, name: 'Hay River', type: 'city' },
  'fort smith': { lat: 60.01, lng: -111.89, name: 'Fort Smith', type: 'city' },
  'norman wells': { lat: 65.28, lng: -126.83, name: 'Norman Wells', type: 'city' },
  'tuktoyaktuk': { lat: 69.44, lng: -133.03, name: 'Tuktoyaktuk', type: 'city' },
  'fort simpson': { lat: 61.86, lng: -121.35, name: 'Fort Simpson', type: 'city' },

  // Nunavut — additional communities
  'rankin inlet': { lat: 62.81, lng: -92.09, name: 'Rankin Inlet', type: 'city' },
  'arviat': { lat: 61.11, lng: -94.06, name: 'Arviat', type: 'city' },
  'baker lake': { lat: 64.32, lng: -96.02, name: 'Baker Lake', type: 'city' },
  'cambridge bay': { lat: 69.12, lng: -105.05, name: 'Cambridge Bay', type: 'city' },

  // Turkish cities for more precise matching
  'diyarbakır': { lat: 37.91, lng: 40.24, name: 'Diyarbakır', type: 'city' },
  'diyarbakir': { lat: 37.91, lng: 40.24, name: 'Diyarbakır', type: 'city' },
  'gaziantep': { lat: 37.06, lng: 37.38, name: 'Gaziantep', type: 'city' },
  'hatay': { lat: 36.20, lng: 36.16, name: 'Hatay', type: 'city' },
  'izmir': { lat: 38.42, lng: 27.13, name: 'İzmir', type: 'city' },
  'antalya': { lat: 36.90, lng: 30.69, name: 'Antalya', type: 'city' },
  'adana': { lat: 37.00, lng: 35.33, name: 'Adana', type: 'city' },
  'mersin': { lat: 36.81, lng: 34.64, name: 'Mersin', type: 'city' },

  // Ukrainian cities
  'kharkiv': { lat: 49.99, lng: 36.23, name: 'Kharkiv', type: 'city' },
  'odesa': { lat: 46.47, lng: 30.73, name: 'Odesa', type: 'city' },
  'odessa': { lat: 46.47, lng: 30.73, name: 'Odesa', type: 'city' },
  'mariupol': { lat: 47.10, lng: 37.54, name: 'Mariupol', type: 'city' },
  'zaporizhzhia': { lat: 47.84, lng: 35.14, name: 'Zaporizhzhia', type: 'city' },
  'kherson': { lat: 46.64, lng: 32.62, name: 'Kherson', type: 'city' },
  'donbas': { lat: 48.02, lng: 37.80, name: 'Donbas', type: 'region' },
  'donetsk': { lat: 48.00, lng: 37.80, name: 'Donetsk', type: 'city' },
  'luhansk': { lat: 48.57, lng: 39.31, name: 'Luhansk', type: 'city' },
  'crimea': { lat: 44.95, lng: 34.10, name: 'Crimea', type: 'region' },
  'lviv': { lat: 49.84, lng: 24.03, name: 'Lviv', type: 'city' },

  // --- Regions / Organizations ---
  'europe': { lat: 50.85, lng: 4.35, name: 'Europe', type: 'region' },
  'european': { lat: 50.85, lng: 4.35, name: 'Europe', type: 'region' },
  'middle east': { lat: 31.0, lng: 37.0, name: 'Middle East', type: 'region' },
  'africa': { lat: 0.0, lng: 25.0, name: 'Africa', type: 'region' },
  'african': { lat: 0.0, lng: 25.0, name: 'Africa', type: 'region' },
  'asia': { lat: 35.0, lng: 105.0, name: 'Asia', type: 'region' },
  'asian': { lat: 35.0, lng: 105.0, name: 'Asia', type: 'region' },
  'sahel': { lat: 14.0, lng: 2.0, name: 'Sahel', type: 'region' },
  'horn of africa': { lat: 8.0, lng: 46.0, name: 'Horn of Africa', type: 'region' },
  'baltic': { lat: 56.95, lng: 24.11, name: 'Baltic', type: 'region' },
  'balkan': { lat: 42.0, lng: 21.0, name: 'Balkans', type: 'region' },
  'caucasus': { lat: 42.0, lng: 44.5, name: 'Caucasus', type: 'region' },
  'central asia': { lat: 41.0, lng: 65.0, name: 'Central Asia', type: 'region' },
  'southeast asia': { lat: 10.0, lng: 106.0, name: 'Southeast Asia', type: 'region' },
  'south china sea': { lat: 15.0, lng: 115.0, name: 'South China Sea', type: 'region' },
  'arctic': { lat: 71.0, lng: 25.0, name: 'Arctic', type: 'region' },
  'pacific': { lat: 0.0, lng: 180.0, name: 'Pacific', type: 'region' },
  'latin america': { lat: -10.0, lng: -55.0, name: 'Latin America', type: 'region' },
  'caribbean': { lat: 18.0, lng: -69.0, name: 'Caribbean', type: 'region' },
  'red sea': { lat: 20.0, lng: 38.5, name: 'Red Sea', type: 'region' },

  // Financial centers
  'wall street': { lat: 40.71, lng: -74.01, name: 'Wall Street', type: 'city' },

  // Organizations mapped to HQ
  'united nations': { lat: 40.75, lng: -73.97, name: 'United Nations', type: 'org' },
  'nato': { lat: 50.88, lng: 4.42, name: 'NATO', type: 'org' },
  'pentagon': { lat: 38.87, lng: -77.06, name: 'Pentagon', type: 'org' },
  'kremlin': { lat: 55.75, lng: 37.62, name: 'Kremlin', type: 'org' },
  'white house': { lat: 38.90, lng: -77.04, name: 'White House', type: 'org' },
  'iaea': { lat: 48.23, lng: 16.41, name: 'IAEA', type: 'org' },
  'who': { lat: 46.23, lng: 6.13, name: 'WHO', type: 'org' },
  'world bank': { lat: 38.90, lng: -77.04, name: 'World Bank', type: 'org' },
  'imf': { lat: 38.90, lng: -77.03, name: 'IMF', type: 'org' },
  'eu ': { lat: 50.84, lng: 4.38, name: 'EU', type: 'org' },
  'european union': { lat: 50.84, lng: 4.38, name: 'EU', type: 'org' },
  'african union': { lat: 9.02, lng: 38.75, name: 'African Union', type: 'org' },
  'asean': { lat: -6.18, lng: 106.83, name: 'ASEAN', type: 'org' },
  'opec': { lat: 48.22, lng: 16.37, name: 'OPEC', type: 'org' },
  'hezbollah': { lat: 33.85, lng: 35.86, name: 'Hezbollah', type: 'org' },
  'hamas': { lat: 31.52, lng: 34.46, name: 'Hamas', type: 'org' },
  'isis': { lat: 35.0, lng: 40.0, name: 'ISIS', type: 'org' },
  'al qaeda': { lat: 15.0, lng: 45.0, name: 'Al-Qaeda', type: 'org' },
  'al-qaeda': { lat: 15.0, lng: 45.0, name: 'Al-Qaeda', type: 'org' },
  'taliban': { lat: 34.53, lng: 69.17, name: 'Taliban', type: 'org' },
  'wagner': { lat: 55.75, lng: 37.62, name: 'Wagner Group', type: 'org' },
  'boko haram': { lat: 11.85, lng: 13.16, name: 'Boko Haram', type: 'org' },
  'al-shabaab': { lat: 2.05, lng: 45.32, name: 'Al-Shabaab', type: 'org' },
}

// Sort by key length descending so longer (more specific) matches take priority
const SORTED_KEYS = Object.keys(LOCATIONS).sort((a, b) => b.length - a.length)

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Whole-word pattern for each key, precomputed once. A key matches as a
 * whole word when it is not immediately preceded or followed by a letter
 * or digit. This stops short generic keys from matching inside unrelated
 * words (e.g. `british` inside a longer word, or `uk` inside `ukraine`
 * when the longer key is absent) and stops a key that only matches as
 * part of a longer word from outranking a genuine whole-word match
 * elsewhere in the text.
 */
const WORD_PATTERNS = new Map<string, RegExp>(
  SORTED_KEYS.map((key) => {
    const pattern = new RegExp(
      `(^|[^\\p{L}\\p{N}])${escapeRegExp(key.trim())}([^\\p{L}\\p{N}]|$)`,
      'u'
    )
    return [key, pattern] as [string, RegExp]
  })
)

/**
 * Find the first matching location, longest key first.
 * With `wholeWord` set, a key must appear as a whole word; without it,
 * the legacy raw substring test is used.
 */
function matchLocation(lower: string, wholeWord: boolean): GeoLocation | null {
  for (const key of SORTED_KEYS) {
    const matched = wholeWord
      ? WORD_PATTERNS.get(key)!.test(lower)
      : lower.includes(key)
    if (matched) return LOCATIONS[key]
  }
  return null
}

export interface ResolvedLocation {
  latitude: number
  longitude: number
  country: string
}

/**
 * Simple hash to generate deterministic offset from text.
 * Returns a value between 0 and 1.
 */
function textHash(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) - h + s.charCodeAt(i)) | 0
  }
  return (Math.abs(h) % 10000) / 10000
}

/**
 * Resolve geographic coordinates from text.
 * Returns null if no location can be determined (prevents random ocean placement).
 *
 * Uses deterministic hash-based micro-offsets instead of random jitter:
 * - city:    ±0.005° (~500m) - stays within urban area
 * - country: ±0.02°  (~2km)  - stays near capital/center
 * - region:  ±0.04°  (~4km)
 * - org:     ±0.003° (~300m) - very precise HQ location
 */
export function resolveLocation(text: string): ResolvedLocation | null {
  if (!text) return null

  const lower = text.toLowerCase()

  // Pass 1: whole-word matches, longest key first. A specific place name
  // written as its own word(s) always beats a generic key that merely
  // appears as a substring of some longer word.
  // Pass 2: the legacy substring pass, unchanged, so inflected forms the
  // whole-word pass cannot see (e.g. demonym plurals like "Russians")
  // resolve exactly as before.
  const loc = matchLocation(lower, true) ?? matchLocation(lower, false)

  if (!loc) return null

  const maxOffset =
    loc.type === 'city' ? 0.005 :
    loc.type === 'org' ? 0.003 :
    loc.type === 'country' ? 0.02 :
    0.04

  const h1 = textHash(text)
  const h2 = textHash(text + ':lng')

  return {
    latitude: loc.lat + (h1 - 0.5) * maxOffset * 2,
    longitude: loc.lng + (h2 - 0.5) * maxOffset * 2,
    country: loc.name,
  }
}
