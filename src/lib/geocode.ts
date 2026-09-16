// Turns a typed street address into map coordinates using OpenStreetMap's
// free Nominatim geocoder (no API key). Best-effort: if it's down, times out,
// or can't match the address, callers fall back to storing the text alone.
export async function geocodeAddress(address: string): Promise<{ latitude: number; longitude: number } | null> {
  try {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("q", address);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("limit", "1");

    const res = await fetch(url, {
      headers: { "User-Agent": "ArrcoAssetTracker/1.0 (internal asset tracking tool)" },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) {
      console.warn(`Geocoding "${address}" failed: Nominatim returned ${res.status}`);
      return null;
    }

    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) {
      console.warn(`Geocoding "${address}" found no match`);
      return null;
    }

    const latitude = Number(data[0].lat);
    const longitude = Number(data[0].lon);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;

    return { latitude, longitude };
  } catch (err) {
    console.warn(`Geocoding "${address}" failed:`, err instanceof Error ? err.message : err);
    return null;
  }
}

// The reverse: turns GPS coordinates into a human-readable address, so a
// phone's raw lat/lng scan still shows something readable on the dashboard
// instead of just numbers. Best-effort, same as geocodeAddress.
export async function reverseGeocode(latitude: number, longitude: number): Promise<string | null> {
  try {
    const url = new URL("https://nominatim.openstreetmap.org/reverse");
    url.searchParams.set("lat", String(latitude));
    url.searchParams.set("lon", String(longitude));
    url.searchParams.set("format", "jsonv2");

    const res = await fetch(url, {
      headers: { "User-Agent": "ArrcoAssetTracker/1.0 (internal asset tracking tool)" },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) {
      console.warn(`Reverse geocoding ${latitude},${longitude} failed: Nominatim returned ${res.status}`);
      return null;
    }

    const data = await res.json();
    const address = typeof data?.display_name === "string" ? data.display_name : null;
    if (!address) {
      console.warn(`Reverse geocoding ${latitude},${longitude} found no match`);
    }
    return address;
  } catch (err) {
    console.warn(`Reverse geocoding ${latitude},${longitude} failed:`, err instanceof Error ? err.message : err);
    return null;
  }
}
