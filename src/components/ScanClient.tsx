"use client";

import { useEffect, useState } from "react";
import MapLoader from "./MapLoader";

const NAME_KEY = "arrco_scanner_name";

type Status = "locating" | "submitting" | "error" | "success";

type ScanResult = {
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  locationNote: string;
  scannedAt: string;
};

export default function ScanClient({ assetId, assetName }: { assetId: string; assetName: string }) {
  const [status, setStatus] = useState<Status>("locating");
  const [error, setError] = useState<string | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [scannedBy, setScannedBy] = useState("");
  const [manualAddress, setManualAddress] = useState("");
  const [manualDetails, setManualDetails] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(NAME_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of a per-device default, not derived from props/state
      if (saved) setScannedBy(saved);
    } catch {
      // localStorage unavailable (private browsing) - fine, just skip the default.
    }
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function run() {
    setStatus("locating");
    setError(null);
    setPermissionDenied(false);

    if (!("geolocation" in navigator)) {
      setStatus("error");
      setError("This browser doesn't support location.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => submitCoords(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy),
      (err) => {
        setStatus("error");
        if (err.code === err.PERMISSION_DENIED) {
          setPermissionDenied(true);
          setError(
            "Location access is blocked for this site. You'll need to turn it back on in your browser (or your phone's Location Services) to auto-capture GPS — or just type the location below."
          );
        } else {
          setError("Couldn't get a GPS fix (no signal, or it timed out). Try again, or type the location below.");
        }
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  }

  async function submitCoords(latitude: number, longitude: number, accuracy: number) {
    setStatus("submitting");
    await post({ latitude, longitude, accuracy });
  }

  async function submitManual() {
    const address = manualAddress.trim();
    if (!address) return;
    setStatus("submitting");
    await post({ address, details: manualDetails.trim() });
  }

  async function post(
    location: { latitude: number; longitude: number; accuracy: number } | { address: string; details: string }
  ) {
    try {
      const res = await fetch(`/api/assets/${assetId}/scan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...location, scannedBy }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to record scan");
      }
      const data = await res.json();
      setResult({
        latitude: data.asset?.latitude ?? null,
        longitude: data.asset?.longitude ?? null,
        accuracy: "accuracy" in location ? location.accuracy : null,
        locationNote: data.asset?.location_note ?? "",
        scannedAt: data.asset?.scanned_at ?? new Date().toISOString(),
      });
      setStatus("success");
      try {
        localStorage.setItem(NAME_KEY, scannedBy);
      } catch {
        // ignore
      }
    } catch (e) {
      setStatus("error");
      setError(e instanceof Error ? e.message : "Something went wrong");
    }
  }

  const showManualFallback = status === "error";

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="flex items-center gap-2 bg-brand-700 px-4 py-3 text-white shadow-sm">
        <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
          <path d="M12 2C7.58 2 4 5.58 4 10c0 5.25 7.05 11.32 7.35 11.58a1 1 0 0 0 1.3 0C13 21.32 20 15.25 20 10c0-4.42-3.58-8-8-8Zm0 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6Z" />
        </svg>
        <span className="font-semibold">Asset Tracker</span>
      </div>

      <div className="mx-auto flex max-w-md flex-col gap-4 px-4 py-6">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm font-medium uppercase tracking-wide text-brand-600">Asset</p>
          <h1 className="text-2xl font-bold text-slate-900">{assetName}</h1>
          <p className="font-mono text-xs text-slate-400">{assetId}</p>
        </div>

        {(status === "locating" || status === "submitting") && (
          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600 shadow-sm">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" />
            {status === "locating" ? "Getting your location..." : "Saving..."}
          </div>
        )}

        {status === "error" && (
          <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 shadow-sm">
            <p>{error}</p>
            {!permissionDenied && (
              <button
                onClick={run}
                className="self-start rounded-lg bg-red-600 px-3 py-1.5 font-medium text-white shadow-sm hover:bg-red-700"
              >
                Try again
              </button>
            )}
          </div>
        )}

        {status === "success" && result && (
          <div className="flex flex-col gap-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 shadow-sm">
              <p className="font-semibold">Location updated</p>
              <p>{new Date(result.scannedAt).toLocaleString()}</p>
              {result.accuracy ? <p>Accuracy: ±{Math.round(result.accuracy)} m</p> : null}
              {result.locationNote ? <p>Location: {result.locationNote}</p> : null}
            </div>
            {result.latitude != null && result.longitude != null && (
              <MapLoader
                points={[{ id: assetId, name: assetName, latitude: result.latitude, longitude: result.longitude }]}
                height={240}
              />
            )}
            <button
              onClick={run}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
            >
              Update location again
            </button>
          </div>
        )}

        {showManualFallback && (
          <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-sm font-medium text-slate-700">No GPS? Enter the location instead</p>

            <div className="flex flex-col gap-1">
              <label className="text-sm text-slate-600" htmlFor="manualAddress">
                Street address
              </label>
              <input
                id="manualAddress"
                value={manualAddress}
                onChange={(e) => setManualAddress(e.target.value)}
                placeholder="123 Main St, City, State ZIP"
                className="rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-sm text-slate-600" htmlFor="manualDetails">
                More specific? (optional)
              </label>
              <input
                id="manualDetails"
                value={manualDetails}
                onChange={(e) => setManualDetails(e.target.value)}
                placeholder="e.g. Behind Building B, north lot"
                className="rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
              />
            </div>

            <button
              onClick={submitManual}
              disabled={!manualAddress.trim()}
              className="self-start rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-medium text-white shadow-sm hover:bg-brand-700 disabled:opacity-50"
            >
              Save location
            </button>
          </div>
        )}

        <div className="flex flex-col gap-1 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <label className="text-sm font-medium text-slate-700" htmlFor="scannedBy">
            Your name / initials (optional)
          </label>
          <input
            id="scannedBy"
            value={scannedBy}
            onChange={(e) => setScannedBy(e.target.value)}
            placeholder="e.g. AJ"
            className="rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
          />
        </div>
      </div>
    </div>
  );
}
