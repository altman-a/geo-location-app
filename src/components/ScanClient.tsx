"use client";

import { useEffect, useState } from "react";
import MapLoader from "./MapLoader";

const NAME_KEY = "arrco_scanner_name";

type Status = "locating" | "submitting" | "success" | "error";

type ScanResult = {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  scannedAt: string;
};

export default function ScanClient({ assetId, assetName }: { assetId: string; assetName: string }) {
  const [status, setStatus] = useState<Status>("locating");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [scannedBy, setScannedBy] = useState("");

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

    if (!("geolocation" in navigator)) {
      setStatus("error");
      setError("This browser doesn't support location. Try updating it or use a different device.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => submit(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy),
      (err) => {
        setStatus("error");
        setError(
          err.code === err.PERMISSION_DENIED
            ? "Location permission was denied. Enable location for this site in your browser settings, then try again."
            : "Couldn't get a location fix. Move to a spot with better GPS/signal and try again."
        );
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  }

  async function submit(latitude: number, longitude: number, accuracy: number) {
    setStatus("submitting");
    try {
      const res = await fetch(`/api/assets/${assetId}/scan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ latitude, longitude, accuracy, scannedBy }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to record scan");
      }
      const data = await res.json();
      setResult({
        latitude,
        longitude,
        accuracy,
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

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col gap-4 px-4 py-8">
      <div>
        <p className="text-sm text-gray-500">Asset</p>
        <h1 className="text-2xl font-semibold">{assetName}</h1>
        <p className="font-mono text-xs text-gray-400">{assetId}</p>
      </div>

      {(status === "locating" || status === "submitting") && (
        <div className="rounded border border-gray-200 bg-gray-50 p-4 text-sm text-gray-600">
          {status === "locating" ? "Getting your location..." : "Saving location..."}
        </div>
      )}

      {status === "error" && (
        <div className="flex flex-col gap-3 rounded border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <p>{error}</p>
          <button onClick={run} className="self-start rounded bg-red-600 px-3 py-1.5 text-white">
            Try again
          </button>
        </div>
      )}

      {status === "success" && result && (
        <div className="flex flex-col gap-4">
          <div className="rounded border border-green-200 bg-green-50 p-4 text-sm text-green-800">
            <p className="font-medium">Location updated</p>
            <p>{new Date(result.scannedAt).toLocaleString()}</p>
            {result.accuracy ? <p>Accuracy: ±{Math.round(result.accuracy)} m</p> : null}
          </div>
          <MapLoader
            points={[{ id: assetId, name: assetName, latitude: result.latitude, longitude: result.longitude }]}
            height={240}
          />
          <button onClick={run} className="rounded border border-gray-300 px-3 py-2 text-sm">
            Update location again
          </button>
        </div>
      )}

      <div className="mt-2 flex flex-col gap-1">
        <label className="text-sm text-gray-600" htmlFor="scannedBy">
          Your name / initials (optional)
        </label>
        <input
          id="scannedBy"
          value={scannedBy}
          onChange={(e) => setScannedBy(e.target.value)}
          placeholder="e.g. AJ"
          className="rounded border border-gray-300 px-3 py-2 text-base"
        />
      </div>
    </div>
  );
}
