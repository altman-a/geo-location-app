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
        <h2 className="mb-2 text-sm font-semibold uppercase text-gray-500">Scan history</h2>
        <div className="overflow-x-auto rounded border border-gray-200">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-3 py-2">When</th>
                <th className="px-3 py-2">Location</th>
                <th className="px-3 py-2">Coordinates</th>
                <th className="px-3 py-2">Accuracy</th>
                <th className="px-3 py-2">By</th>
              </tr>
            </thead>
            <tbody>
              {scans.map((s) => (
                <tr key={s.id} className="border-t border-gray-100">
                  <td className="px-3 py-2">{new Date(s.scanned_at).toLocaleString()}</td>
                  <td className="px-3 py-2">
                    {s.location_note ||
                      (s.latitude != null && s.longitude != null ? "Address unavailable" : "—")}
                  </td>
                  <td className="px-3 py-2 font-mono text-xs text-gray-500">
                    {s.latitude != null && s.longitude != null
                      ? `${s.latitude.toFixed(5)}, ${s.longitude.toFixed(5)}`
                      : "—"}
                  </td>
                  <td className="px-3 py-2">{s.accuracy ? `±${Math.round(s.accuracy)} m` : "—"}</td>
                  <td className="px-3 py-2">{s.scanned_by || "—"}</td>
                </tr>
              ))}
              {scans.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-3 py-6 text-center text-gray-400">
                    Not scanned yet. Print the label below and scan it once it&apos;s on the asset.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <button
        onClick={onDelete}
        disabled={deleting}
        className="self-start rounded border border-red-300 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50"
      >
        {deleting ? "Deleting..." : "Delete asset"}
      </button>
    </div>
  );
}
