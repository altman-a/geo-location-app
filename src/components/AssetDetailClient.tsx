"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import MapLoader from "./MapLoader";
import type { Scan } from "@/lib/assets";

export default function AssetDetailClient({
  assetId,
  assetName,
  scans,
}: {
  assetId: string;
  assetName: string;
  scans: Scan[];
}) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  const geoScans = scans.filter(
    (s): s is Scan & { latitude: number; longitude: number } => s.latitude != null && s.longitude != null
  );
  const points = geoScans.map((s) => ({
    id: s.id,
    name: assetName,
    latitude: s.latitude,
    longitude: s.longitude,
    label: new Date(s.scanned_at).toLocaleString(),
  }));
  const latest = points.length ? [points[0]] : [];

  async function onDelete() {
    if (!confirm(`Delete "${assetName}" and its scan history? This can't be undone.`)) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/assets/${assetId}`, { method: "DELETE" });
      if (res.ok) {
        router.push("/");
        router.refresh();
      }
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <MapLoader points={latest.length ? latest : points} height={300} />

      <div>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Scan history</h2>
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">When</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Coordinates</th>
                  <th className="px-4 py-3">Accuracy</th>
                  <th className="px-4 py-3">By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {scans.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3 text-slate-700">{new Date(s.scanned_at).toLocaleString()}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {s.location_note ||
                        (s.latitude != null && s.longitude != null ? "Address unavailable" : "—")}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">
                      {s.latitude != null && s.longitude != null
                        ? `${s.latitude.toFixed(5)}, ${s.longitude.toFixed(5)}`
                        : "—"}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {s.accuracy ? `±${Math.round(s.accuracy)} m` : "—"}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{s.scanned_by || "—"}</td>
                  </tr>
                ))}
                {scans.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                      Not scanned yet. Print the label below and scan it once it&apos;s on the asset.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <button
        onClick={onDelete}
        disabled={deleting}
        className="self-start rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
      >
        {deleting ? "Deleting..." : "Delete asset"}
      </button>
    </div>
  );
}
