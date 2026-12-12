/**
 * Formats an amount in Philippine Pesos (PHP).
 */
export function formatPHP(amount: number): string {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Haversine distance in kilometers between two lat/lng coordinates.
 */
export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export const PHILIPPINES_CENTER = { lat: 12.8797, lng: 121.774 };

export const PHILIPPINE_CITIES: string[] = [
  'Manila',
  'Quezon City',
  'Makati',
  'Taguig',
  'Pasig',
  'Mandaluyong',
  'Parañaque',
  'Pasay',
  'San Juan',
  'Marikina',
  'Caloocan',
  'Muntinlupa',
  'Las Piñas',
  'Antipolo',
  'Baguio',
  'Dagupan',
  'Angeles',
  'San Fernando',
  'Batangas City',
  'Dasmariñas',
  'Tagaytay',
  'Santa Rosa',
  'Calamba',
  'Naga',
  'Legazpi',
  'Puerto Princesa',
  'Cebu',
  'Mandaue',
  'Lapu-Lapu',
  'Iloilo City',
  'Bacolod',
  'Tagbilaran',
  'Tacloban',
  'Dumaguete',
  'Davao',
  'Cagayan de Oro',
  'General Santos',
  'Zamboanga',
  'Butuan',
];

export const CITY_COORDINATES: Record<string, { lat: number; lng: number }> = {
  Manila: { lat: 14.5995, lng: 120.9842 },
  'Quezon City': { lat: 14.676, lng: 121.0437 },
  Makati: { lat: 14.5547, lng: 121.0244 },
  Taguig: { lat: 14.5176, lng: 121.0509 },
  Pasig: { lat: 14.5764, lng: 121.0851 },
  Mandaluyong: { lat: 14.5794, lng: 121.0359 },
  Parañaque: { lat: 14.4793, lng: 121.0198 },
  Pasay: { lat: 14.5378, lng: 121.0014 },
  'San Juan': { lat: 14.6019, lng: 121.0355 },
  Marikina: { lat: 14.6507, lng: 121.1029 },
  Caloocan: { lat: 14.6577, lng: 120.9842 },
  Muntinlupa: { lat: 14.4081, lng: 121.0415 },
  'Las Piñas': { lat: 14.4445, lng: 120.9939 },
  Antipolo: { lat: 14.5863, lng: 121.1753 },
  Baguio: { lat: 16.4023, lng: 120.596 },
  Dagupan: { lat: 16.0433, lng: 120.3333 },
  Angeles: { lat: 15.145, lng: 120.5887 },
  'San Fernando': { lat: 15.0286, lng: 120.6898 },
  'Batangas City': { lat: 13.7565, lng: 121.0583 },
  Dasmariñas: { lat: 14.3294, lng: 120.9367 },
  Tagaytay: { lat: 14.1153, lng: 120.9621 },
  'Santa Rosa': { lat: 14.3122, lng: 121.1114 },
  Calamba: { lat: 14.2117, lng: 121.1653 },
  Naga: { lat: 13.6218, lng: 123.1948 },
  Legazpi: { lat: 13.1391, lng: 123.7438 },
  'Puerto Princesa': { lat: 9.7392, lng: 118.7353 },
  Cebu: { lat: 10.3157, lng: 123.8854 },
  Mandaue: { lat: 10.3236, lng: 123.9223 },
  'Lapu-Lapu': { lat: 10.3103, lng: 123.9494 },
  'Iloilo City': { lat: 10.7202, lng: 122.5621 },
  Bacolod: { lat: 10.6765, lng: 122.9509 },
  Tagbilaran: { lat: 9.65, lng: 123.85 },
  Tacloban: { lat: 11.2443, lng: 125.0038 },
  Dumaguete: { lat: 9.3068, lng: 123.3054 },
  Davao: { lat: 7.1907, lng: 125.4553 },
  'Cagayan de Oro': { lat: 8.4542, lng: 124.6319 },
  'General Santos': { lat: 6.1164, lng: 125.1716 },
  Zamboanga: { lat: 6.9214, lng: 122.079 },
  Butuan: { lat: 8.9475, lng: 125.5406 },
};

export function getCityCoordinates(city?: string): { lat: number; lng: number } {
  if (!city || city.trim().toLowerCase() === 'all') {
    return PHILIPPINES_CENTER;
  }
  const normalized = city.trim().toLowerCase();
  const matchedKey = Object.keys(CITY_COORDINATES).find(
    (key) =>
      key.toLowerCase() === normalized ||
      key.toLowerCase().includes(normalized) ||
      normalized.includes(key.toLowerCase())
  );
  return matchedKey ? CITY_COORDINATES[matchedKey] : PHILIPPINES_CENTER;
}
