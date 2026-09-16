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
