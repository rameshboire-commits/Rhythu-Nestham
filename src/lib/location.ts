export interface UserLocation {
  lat: number;
  lng: number;
  label: string;
  source: 'gps' | 'manual';
}

const LOCATION_STORAGE_KEY = 'rythu_user_location';

export const PRESET_LOCATIONS: UserLocation[] = [
  { lat: 17.385, lng: 78.4867, label: 'Hyderabad, Telangana', source: 'manual' },
  { lat: 18.0453, lng: 78.2608, label: 'Medak, Telangana', source: 'manual' },
  { lat: 17.6815, lng: 77.6074, label: 'Zaheerabad, Telangana', source: 'manual' },
  { lat: 18.1019, lng: 78.852, label: 'Siddipet, Telangana', source: 'manual' },
  { lat: 17.9689, lng: 79.5941, label: 'Warangal, Telangana', source: 'manual' },
  { lat: 18.4386, lng: 79.1288, label: 'Karimnagar, Telangana', source: 'manual' },
  { lat: 16.5062, lng: 80.648, label: 'Vijayawada, Andhra Pradesh', source: 'manual' },
  { lat: 16.3067, lng: 80.4365, label: 'Guntur, Andhra Pradesh', source: 'manual' },
];

export function getSavedLocation(): UserLocation | null {
  try {
    const raw = localStorage.getItem(LOCATION_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as UserLocation) : null;
  } catch {
    return null;
  }
}

export function saveUserLocation(loc: UserLocation): void {
  try {
    localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(loc));
  } catch {
    // ignore storage quota errors
  }
}

export async function detectBrowserGpsLocation(): Promise<UserLocation> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    throw new Error('GPS geolocation is not supported by your browser.');
  }

  const position = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 9000,
      maximumAge: 60000,
    });
  });

  const lat = +position.coords.latitude.toFixed(4);
  const lng = +position.coords.longitude.toFixed(4);

  // Best-effort reverse geocoding via OpenStreetMap Nominatim
  let label = `GPS (${lat.toFixed(2)}°N, ${lng.toFixed(2)}°E)`;
  try {
    const resp = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
      { headers: { Accept: 'application/json' } }
    );
    if (resp.ok) {
      const data = await resp.json();
      const addr = data?.address;
      const city =
        addr?.suburb ||
        addr?.village ||
        addr?.town ||
        addr?.city ||
        addr?.county ||
        addr?.state_district;
      const state = addr?.state;
      if (city && state) {
        label = `${city}, ${state}`;
      } else if (city) {
        label = city;
      }
    }
  } catch {
    // Fallback to coordinate label
  }

  const loc: UserLocation = { lat, lng, label, source: 'gps' };
  saveUserLocation(loc);
  return loc;
}

export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
}

export function estimateDistanceFromLocation(
  userLoc: UserLocation | null | undefined,
  targetLocationText: string
): number | null {
  if (!userLoc || !targetLocationText) return null;
  const lower = targetLocationText.toLowerCase();
  const matched = PRESET_LOCATIONS.find((p) => {
    const city = p.label.split(',')[0].trim().toLowerCase();
    return lower.includes(city);
  });
  if (matched) {
    return haversineKm(userLoc, matched);
  }
  if (lower.includes('telangana')) {
    return haversineKm(userLoc, PRESET_LOCATIONS[1]); // Medak center
  }
  if (lower.includes('andhra')) {
    return haversineKm(userLoc, PRESET_LOCATIONS[6]); // Vijayawada center
  }
  return null;
}
