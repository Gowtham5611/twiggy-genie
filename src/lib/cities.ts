import { createHash } from 'node:crypto';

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

// Offline approximate coordinates for well-known neighbourhoods in each supported city.
const NEIGHBOURHOOD_COORDS: Record<SupportedCity, Array<{ match: RegExp; lat: number; lng: number }>> = {
  Bengaluru: [
    { match: /indiranagar/i, lat: 12.9784, lng: 77.6408 },
    { match: /koramangala/i, lat: 12.9352, lng: 77.6245 },
    { match: /whitefield/i, lat: 12.9698, lng: 77.75 },
    { match: /electronic\s*city/i, lat: 12.8452, lng: 77.6602 },
    { match: /hsr\s*layout/i, lat: 12.9121, lng: 77.6446 },
    { match: /jayanagar/i, lat: 12.9308, lng: 77.5838 },
  ],
  Mumbai: [
    { match: /bandra/i, lat: 19.0596, lng: 72.8295 },
    { match: /andheri/i, lat: 19.1136, lng: 72.8697 },
    { match: /powai/i, lat: 19.1176, lng: 72.906 },
    { match: /colaba/i, lat: 18.9067, lng: 72.8147 },
  ],
  Delhi: [
    { match: /connaught\s*place|\bcp\b/i, lat: 28.6315, lng: 77.2167 },
    { match: /saket/i, lat: 28.5245, lng: 77.2066 },
    { match: /dwarka/i, lat: 28.5921, lng: 77.046 },
    { match: /hauz\s*khas/i, lat: 28.5494, lng: 77.2001 },
  ],
  Hyderabad: [
    { match: /banjara\s*hills/i, lat: 17.4156, lng: 78.4347 },
    { match: /hitech\s*city|madhapur/i, lat: 17.4435, lng: 78.3772 },
    { match: /gachibowli/i, lat: 17.4401, lng: 78.3489 },
    { match: /secunderabad/i, lat: 17.4399, lng: 78.4983 },
  ],
  Pune: [
    { match: /koregaon\s*park/i, lat: 18.5362, lng: 73.8939 },
    { match: /hinjewadi/i, lat: 18.5913, lng: 73.7389 },
    { match: /kothrud/i, lat: 18.5074, lng: 73.8077 },
    { match: /baner/i, lat: 18.559, lng: 73.7868 },
  ],
  Chennai: [
    { match: /t\.?\s*nagar/i, lat: 13.0418, lng: 80.2341 },
    { match: /adyar/i, lat: 13.0012, lng: 80.2565 },
    { match: /velachery/i, lat: 12.9815, lng: 80.218 },
    { match: /anna\s*nagar/i, lat: 13.085, lng: 80.2101 },
  ],
};

/**
 * Deterministic, zero-network coordinate resolver for user delivery addresses.
 * Uses known neighbourhood coordinates when matched; otherwise derives a repeatable
 * offset within ~5 km of the city center from a SHA-256 hash of the normalized address.
 */
export function resolveAddressCoords(
  city: SupportedCity,
  address: string,
): { lat: number; lng: number } {
  const base = DEFAULT_CITY_COORDS[city];
  const cleaned = address.trim();
  if (!cleaned || cleaned === base.defaultAddress) {
    return { lat: base.lat, lng: base.lng };
  }
  const known = NEIGHBOURHOOD_COORDS[city].find((n) => n.match.test(cleaned));
  if (known) {
    return { lat: known.lat, lng: known.lng };
  }
  const digest = createHash('sha256').update(`${city}:${cleaned.toLowerCase()}`, 'utf8').digest();
  // Map bytes deterministically to [-0.045, +0.045] degrees (~±5 km)
  const latOffset = ((digest.readUInt16BE(0) / 65535) * 2 - 1) * 0.045;
  const lngOffset = ((digest.readUInt16BE(2) / 65535) * 2 - 1) * 0.045;
  return {
    lat: Math.round((base.lat + latOffset) * 100000) / 100000,
    lng: Math.round((base.lng + lngOffset) * 100000) / 100000,
  };
}
