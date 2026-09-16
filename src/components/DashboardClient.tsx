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
    <div className="flex flex-col gap-5">
      <MapLoader points={points} height={340} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-xs">
          <svg
            viewBox="0 0 20 20"
            fill="currentColor"
            className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          >
            <path
              fillRule="evenodd"
              d="M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM2 9a7 7 0 1 1 12.45 4.39l3.58 3.58a.75.75 0 1 1-1.06 1.06l-3.58-3.58A7 7 0 0 1 2 9Z"
              clipRule="evenodd"
            />
          </svg>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, ID, or type..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-8 pr-3 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
          />
        </div>
        <button
          onClick={() => downloadCsv(filtered)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
        >
          Export CSV (Excel)
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Current Location</th>
                <th className="px-4 py-3">Coordinates</th>
                <th className="px-4 py-3">Last Scanned</th>
                <th className="px-4 py-3">By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((a) => (
                <tr key={a.id} className="hover:bg-brand-50/40">
                  <td className="px-4 py-3">
                    <Link href={`/assets/${a.id}`} className="font-medium text-brand-700 hover:underline">
                      {a.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{a.asset_type || "—"}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">{a.id}</td>
                  <td className="px-4 py-3 text-slate-600">
                    {a.location_note ? (
                      a.latitude != null && a.longitude != null ? (
                        <a
                          className="text-brand-600 hover:underline"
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
                      <span className="text-slate-400">Not scanned yet</span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">
                    {a.latitude != null && a.longitude != null
                      ? `${a.latitude.toFixed(5)}, ${a.longitude.toFixed(5)}`
                      : "—"}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {a.scanned_at ? new Date(a.scanned_at).toLocaleString() : "—"}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{a.scanned_by || "—"}</td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                    No assets match your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
