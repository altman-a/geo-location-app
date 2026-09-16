"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import MapLoader from "./MapLoader";
import type { AssetWithLocation } from "@/lib/assets";

function toCsvValue(v: string | number | null | undefined): string {
  const s = v == null ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function downloadCsv(assets: AssetWithLocation[]) {
  const headers = [
    "Asset ID",
    "Name",
    "Type",
    "Status",
    "Latitude",
    "Longitude",
    "Location Note",
    "Last Scanned At",
    "Last Scanned By",
    "Scan Count",
    "Notes",
  ];
  const rows = assets.map((a) => [
    a.id,
    a.name,
    a.asset_type,
    a.status,
    a.latitude ?? "",
    a.longitude ?? "",
    a.location_note ?? "",
    a.scanned_at ?? "",
    a.scanned_by ?? "",
    a.scan_count,
    a.notes,
  ]);
  const csv = [headers, ...rows].map((r) => r.map(toCsvValue).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `assets-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function DashboardClient({ assets }: { assets: AssetWithLocation[] }) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return assets;
    return assets.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q) ||
        a.asset_type.toLowerCase().includes(q)
    );
  }, [assets, query]);

  const points = filtered
    .filter((a) => a.latitude != null && a.longitude != null)
    .map((a) => ({
      id: a.id,
      name: a.name,
      latitude: a.latitude as number,
      longitude: a.longitude as number,
      label: a.scanned_at ? `Last seen ${new Date(a.scanned_at).toLocaleString()}` : undefined,
    }));

  return (
    <div className="flex flex-col gap-4">
      <MapLoader points={points} height={340} />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, ID, or type..."
          className="w-full max-w-xs rounded border border-gray-300 px-3 py-2 text-sm"
        />
        <button
          onClick={() => downloadCsv(filtered)}
          className="rounded border border-gray-300 px-3 py-2 text-sm hover:bg-gray-50"
        >
          Export CSV (Excel)
        </button>
      </div>

      <div className="overflow-x-auto rounded border border-gray-200">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-3 py-2">Name</th>
              <th className="px-3 py-2">Type</th>
              <th className="px-3 py-2">ID</th>
              <th className="px-3 py-2">Current Location</th>
              <th className="px-3 py-2">Coordinates</th>
              <th className="px-3 py-2">Last Scanned</th>
              <th className="px-3 py-2">By</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((a) => (
              <tr key={a.id} className="border-t border-gray-100 hover:bg-gray-50">
                <td className="px-3 py-2">
                  <Link href={`/assets/${a.id}`} className="font-medium text-gray-900 hover:underline">
                    {a.name}
                  </Link>
                </td>
                <td className="px-3 py-2 text-gray-600">{a.asset_type || "—"}</td>
                <td className="px-3 py-2 font-mono text-xs text-gray-500">{a.id}</td>
                <td className="px-3 py-2 text-gray-600">
                  {a.location_note ? (
                    a.latitude != null && a.longitude != null ? (
                      <a
                        className="text-blue-600 hover:underline"
                        target="_blank"
                        rel="noreferrer"
                        href={`https://www.openstreetmap.org/?mlat=${a.latitude}&mlon=${a.longitude}#map=17/${a.latitude}/${a.longitude}`}
                      >
                        {a.location_note}
                      </a>
                    ) : (
                      a.location_note
                    )
                  ) : a.latitude != null ? (
                    "Address unavailable"
                  ) : (
                    "Not scanned yet"
                  )}
                </td>
                <td className="px-3 py-2 font-mono text-xs text-gray-500">
                  {a.latitude != null && a.longitude != null
                    ? `${a.latitude.toFixed(5)}, ${a.longitude.toFixed(5)}`
                    : "—"}
                </td>
                <td className="px-3 py-2 text-gray-600">
                  {a.scanned_at ? new Date(a.scanned_at).toLocaleString() : "—"}
                </td>
                <td className="px-3 py-2 text-gray-600">{a.scanned_by || "—"}</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="px-3 py-8 text-center text-gray-400">
                  No assets match your search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
