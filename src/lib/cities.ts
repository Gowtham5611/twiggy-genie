export const SUPPORTED_CITIES = [
  'Bengaluru',
  'Mumbai',
  'Delhi',
  'Hyderabad',
  'Pune',
  'Chennai',
] as const;

export type SupportedCity = (typeof SUPPORTED_CITIES)[number];

/**
 * Default delivery coordinates for eval users who only supply a city name.
 * Computed as the arithmetic mean of the 20 seeded restaurants in each city.
 */
export const DEFAULT_CITY_COORDS: Record<
  SupportedCity,
  { lat: number; lng: number; defaultAddress: string }
> = {
  Bengaluru: {
    lat: 12.96801,
    lng: 77.5871,
    defaultAddress: 'MG Road (Default Eval Drop), Bengaluru',
  },
  Mumbai: {
    lat: 19.05897,
    lng: 72.87822,
    defaultAddress: 'Bandra Kurla Complex (Default Eval Drop), Mumbai',
  },
  Delhi: {
    lat: 28.62248,
    lng: 77.21457,
    defaultAddress: 'Connaught Place (Default Eval Drop), Delhi',
  },
  Hyderabad: {
    lat: 17.38923,
    lng: 78.48036,
    defaultAddress: 'Banjara Hills (Default Eval Drop), Hyderabad',
  },
  Pune: {
    lat: 18.51159,
    lng: 73.87447,
    defaultAddress: 'Shivajinagar (Default Eval Drop), Pune',
  },
  Chennai: {
    lat: 13.06893,
    lng: 80.27467,
    defaultAddress: 'T. Nagar (Default Eval Drop), Chennai',
  },
};

export function resolveCity(input: string): SupportedCity | null {
  const normalized = input.trim().toLowerCase();
  if (normalized === 'bangalore') return 'Bengaluru';
  if (normalized === 'new delhi') return 'Delhi';
  if (normalized === 'bombay') return 'Mumbai';
  if (normalized === 'madras') return 'Chennai';
  return SUPPORTED_CITIES.find((c) => c.toLowerCase() === normalized) ?? null;
}

/**
 * Haversine distance in km and travel time estimate at ~20 km/h city speed
 * (3 minutes per km, minimum 5 minutes travel buffer).
 */
export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

export function calculateEtaMinutes(
  prepMinutes: number,
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number,
): { distance_km: number; travel_minutes: number; eta_minutes: number } {
  const distance_km = calculateDistanceKm(fromLat, fromLng, toLat, toLng);
  const travel_minutes = Math.max(5, Math.ceil(distance_km * 3));
  return {
    distance_km,
    travel_minutes,
    eta_minutes: prepMinutes + travel_minutes,
  };
}
