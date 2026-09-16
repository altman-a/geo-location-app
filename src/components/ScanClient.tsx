"use client";

import { useEffect, useRef, useState } from "react";
import MapLoader from "./MapLoader";
import Logo from "./Logo";
import { downscaleImageFile } from "@/lib/imageCapture";
import { enqueueScan, flushQueuedScans } from "@/lib/offlineQueue";

const NAME_KEY = "arrco_scanner_name";

type Status = "locating" | "submitting" | "error" | "queued" | "success";

type ScanResult = {
  scanId: string | null;
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  locationNote: string;
  scannedAt: string;
  photoUrl: string | null;
};

export default function ScanClient({ assetId, assetName }: { assetId: string; assetName: string }) {
  const [status, setStatus] = useState<Status>("locating");
  const [error, setError] = useState<string | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [scannedBy, setScannedBy] = useState("");
  const [manualAddress, setManualAddress] = useState("");
  const [manualDetails, setManualDetails] = useState("");
  const [attachingPhoto, setAttachingPhoto] = useState(false);
  const [savingName, setSavingName] = useState(false);
  const [nameSaved, setNameSaved] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(NAME_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of a per-device default, not derived from props/state
      if (saved) setScannedBy(saved);
    } catch {
      // localStorage unavailable (private browsing) - fine, just skip the default.
    }
    flushQueuedScans();
    window.addEventListener("online", flushQueuedScans);
    run();
    return () => window.removeEventListener("online", flushQueuedScans);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function run() {
    setStatus("locating");
    setError(null);
    setPermissionDenied(false);
    setNameSaved(false);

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
    const payload = { ...location, scannedBy };

    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      enqueueScan(assetId, payload);
      setStatus("queued");
      return;
    }

    try {
      const res = await fetch(`/api/assets/${assetId}/scan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to record scan");
      }
      const data = await res.json();
      setResult({
        scanId: data.scanId ?? null,
        latitude: data.asset?.latitude ?? null,
        longitude: data.asset?.longitude ?? null,
        accuracy: "accuracy" in location ? location.accuracy : null,
        locationNote: data.asset?.location_note ?? "",
        scannedAt: data.asset?.scanned_at ?? new Date().toISOString(),
        photoUrl: null,
      });
      setStatus("success");
      try {
        localStorage.setItem(NAME_KEY, scannedBy);
      } catch {
        // ignore
      }
    } catch (e) {
      // A thrown error here (as opposed to a non-ok response) means the
      // request never reached the server - treat it as offline rather than
      // as a hard failure so the scan isn't lost.
      if (e instanceof TypeError) {
        enqueueScan(assetId, payload);
        setStatus("queued");
        return;
      }
      setStatus("error");
      setError(e instanceof Error ? e.message : "Something went wrong");
    }
  }

  async function onPhotoSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !result?.scanId) return;

    setAttachingPhoto(true);
    try {
      const dataUrl = await downscaleImageFile(file);
      const res = await fetch(`/api/scans/${result.scanId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photoDataUrl: dataUrl }),
      });
      if (!res.ok) throw new Error("Failed to attach photo");
      const data = await res.json();
      setResult((r) => (r ? { ...r, photoUrl: `/api/uploads/${data.scan.photo_path}` } : r));
    } catch {
      // Best-effort: the scan itself already succeeded, so a failed photo
      // attach isn't worth blocking the flow over. They can try again.
    } finally {
      setAttachingPhoto(false);
    }
  }

  async function saveScannedBy() {
    if (!result?.scanId || !scannedBy.trim()) return;

    setSavingName(true);
    try {
      const res = await fetch(`/api/scans/${result.scanId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scannedBy }),
      });
      if (!res.ok) throw new Error("Failed to save name");
      setNameSaved(true);
      try {
        localStorage.setItem(NAME_KEY, scannedBy);
      } catch {
        // ignore
      }
    } catch {
      // Best-effort, same reasoning as the photo attach above.
    } finally {
      setSavingName(false);
    }
  }

  const showManualFallback = status === "error";

  return (
    <div className="min-h-screen bg-neutral-100">
      <div className="border-b border-neutral-200 bg-white px-4 py-3 shadow-sm">
        <Logo size="sm" />
      </div>

      <div className="mx-auto flex max-w-md flex-col gap-4 px-4 py-6">
        <div className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
          <p className="eyebrow">Asset</p>
          <h1 className="text-2xl font-bold text-neutral-900">{assetName}</h1>
          <p className="font-mono text-xs text-neutral-400">{assetId}</p>
        </div>

        {(status === "locating" || status === "submitting") && (
          <div className="flex items-center gap-3 rounded-xl border border-neutral-200 bg-white p-4 text-sm text-neutral-600 shadow-sm">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" />
            {status === "locating" ? "Getting your location..." : "Saving..."}
          </div>
        )}

        {status === "queued" && (
          <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 shadow-sm">
            <p className="font-semibold">Saved on this device</p>
            <p>No signal right now — this scan will submit automatically once you&apos;re back online.</p>
            <button onClick={run} className="btn-secondary self-start">
              Try again now
            </button>
          </div>
        )}

        {status === "error" && (
          <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 shadow-sm">
            <p>{error}</p>
            {!permissionDenied && (
              <button
                onClick={run}
                className="self-start rounded-full bg-red-600 px-5 py-2 text-sm font-bold text-white shadow-sm hover:bg-red-700"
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

            {result.scanId && (
              <div className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
                {result.photoUrl ? (
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={result.photoUrl} alt="Attached scan photo" className="h-16 w-16 rounded-lg object-cover" />
                    <p className="text-sm font-medium text-neutral-700">Photo attached</p>
                  </div>
                ) : (
                  <button
                    onClick={() => photoInputRef.current?.click()}
                    disabled={attachingPhoto}
                    className="btn-secondary"
                  >
                    {attachingPhoto ? "Uploading..." : "Add Photo (optional)"}
                  </button>
                )}
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={onPhotoSelected}
                  className="hidden"
                />
              </div>
            )}

            <button onClick={run} className="btn-secondary self-start">
              Update location again
            </button>
          </div>
        )}

        {showManualFallback && (
          <div className="flex flex-col gap-3 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
            <p className="text-sm font-medium text-neutral-700">No GPS? Enter the location instead</p>

            <div className="flex flex-col gap-1">
              <label className="text-sm text-neutral-600" htmlFor="manualAddress">
                Street address
              </label>
              <input
                id="manualAddress"
                value={manualAddress}
                onChange={(e) => setManualAddress(e.target.value)}
                placeholder="123 Main St, City, State ZIP"
                className="rounded-lg border border-neutral-300 px-3 py-2 text-base text-neutral-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-sm text-neutral-600" htmlFor="manualDetails">
                More specific? (optional)
              </label>
              <input
                id="manualDetails"
                value={manualDetails}
                onChange={(e) => setManualDetails(e.target.value)}
                placeholder="e.g. Behind Building B, north lot"
                className="rounded-lg border border-neutral-300 px-3 py-2 text-base text-neutral-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
              />
            </div>

            <button onClick={submitManual} disabled={!manualAddress.trim()} className="btn-primary self-start">
              Save location
            </button>
          </div>
        )}

        <div className="flex flex-col gap-1 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
          <label className="text-sm font-medium text-neutral-700" htmlFor="scannedBy">
            Your name / initials (optional)
          </label>
          <div className="flex gap-2">
            <input
              id="scannedBy"
              value={scannedBy}
              onChange={(e) => {
                setScannedBy(e.target.value);
                setNameSaved(false);
              }}
              placeholder="e.g. AJ"
              className="flex-1 rounded-lg border border-neutral-300 px-3 py-2 text-base text-neutral-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
            />
            {result?.scanId && (
              <button
                onClick={saveScannedBy}
                disabled={savingName || !scannedBy.trim()}
                className="btn-secondary"
              >
                {savingName ? "Saving..." : "Save"}
              </button>
            )}
          </div>
          {status === "success" && !result?.scanId && (
            <p className="text-xs text-neutral-400">
              This scan was saved offline, so the name will attach once it syncs.
            </p>
          )}
          {nameSaved && <p className="text-xs text-emerald-600">Saved to this scan.</p>}
        </div>
      </div>
    </div>
  );
}
