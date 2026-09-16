"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import MapLoader from "./MapLoader";
import type { AssetWithLocation } from "@/lib/assets";
import {
  ASSET_STATUSES,
  STATUS_BADGE_CLASSES,
  STATUS_LABELS,
  STALE_SCAN_DAYS,
  daysSince,
  daysUntil,
  type AssetStatus,
} from "@/lib/assetStatus";

function toCsvValue(v: string | number | null | undefined): string {
  const s = v == null ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function downloadCsv(assets: AssetWithLocation[]) {
  const headers = [
    "Asset ID",
    "Name",
    "Type",
    "Quantity",
    "Status",
    "Customer",
    "Job/Site",
    "Days Deployed",
    "Next Inspection",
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
    a.quantity,
    a.status,
    a.customer_name,
    a.site_reference,
    daysSince(a.deployed_at) ?? "",
    a.next_inspection_date ?? "",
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

function needsAttention(a: AssetWithLocation): boolean {
  const stale = a.status === "deployed" && (daysSince(a.scanned_at) === null || (daysSince(a.scanned_at) as number) >= STALE_SCAN_DAYS);
  const overdue = (daysUntil(a.next_inspection_date) ?? 1) < 0;
  return stale || overdue;
}

type TileFilter = AssetStatus | "attention" | "all";

export default function DashboardClient({ assets }: { assets: AssetWithLocation[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<TileFilter>("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return assets.filter((a) => {
      if (filter === "attention" && !needsAttention(a)) return false;
      if (filter !== "all" && filter !== "attention" && a.status !== filter) return false;
      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q) ||
        a.asset_type.toLowerCase().includes(q) ||
        a.customer_name.toLowerCase().includes(q) ||
        a.site_reference.toLowerCase().includes(q)
      );
    });
  }, [assets, query, filter]);

  const points = filtered
    .filter((a) => a.latitude != null && a.longitude != null)
    .map((a) => ({
      id: a.id,
      name: a.name,
      latitude: a.latitude as number,
      longitude: a.longitude as number,
      label: a.scanned_at ? `Last seen ${new Date(a.scanned_at).toLocaleString()}` : undefined,
    }));

  const attentionCount = assets.filter(needsAttention).length;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap gap-3">
        {ASSET_STATUSES.map((s) => {
          const count = assets.filter((a) => a.status === s).length;
          const active = filter === s;
          return (
            <button
              key={s}
              onClick={() => setFilter(active ? "all" : s)}
              className={`rounded-lg border px-4 py-2.5 text-left shadow-sm transition-colors ${
                active ? "border-brand-500 bg-brand-50" : "border-neutral-300 bg-white hover:bg-neutral-50"
              }`}
            >
              <div className="text-2xl font-extrabold text-neutral-900">{count}</div>
              <div className="text-xs font-bold uppercase tracking-wide text-neutral-500">{STATUS_LABELS[s]}</div>
            </button>
          );
        })}
        <button
          onClick={() => setFilter(filter === "attention" ? "all" : "attention")}
          className={`rounded-lg border px-4 py-2.5 text-left shadow-sm transition-colors ${
            filter === "attention" ? "border-amber-500 bg-amber-50" : "border-neutral-300 bg-white hover:bg-neutral-50"
          }`}
        >
          <div className={`text-2xl font-extrabold ${filter === "attention" ? "text-amber-700" : "text-neutral-900"}`}>
            {attentionCount}
          </div>
          <div
            className={`text-xs font-bold uppercase tracking-wide ${filter === "attention" ? "text-amber-700" : "text-neutral-500"}`}
          >
            Needs Attention
          </div>
        </button>
      </div>

      <MapLoader points={points} height={340} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-xs">
          <svg
            viewBox="0 0 20 20"
            fill="currentColor"
            className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"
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
            placeholder="Search by name, ID, type, or customer..."
            className="w-full rounded-lg border border-neutral-300 py-2 pl-8 pr-3 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
          />
        </div>
        <div className="flex items-center gap-2">
          {filter !== "all" && (
            <button onClick={() => setFilter("all")} className="text-sm text-neutral-500 hover:text-neutral-700">
              Clear filters
            </button>
          )}
          <button onClick={() => downloadCsv(filtered)} className="btn-secondary">
            Export CSV (Excel)
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-neutral-300 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-neutral-50 text-xs font-semibold uppercase tracking-wide text-neutral-500">
              <tr>
                <th className="whitespace-nowrap px-4 py-3">Name</th>
                <th className="whitespace-nowrap px-4 py-3">Status</th>
                <th className="whitespace-nowrap px-4 py-3">Customer / Site</th>
                <th className="whitespace-nowrap px-4 py-3">Type</th>
                <th className="whitespace-nowrap px-4 py-3">Qty</th>
                <th className="whitespace-nowrap px-4 py-3">Current Location</th>
                <th className="whitespace-nowrap px-4 py-3">Coordinates</th>
                <th className="whitespace-nowrap px-4 py-3">Last Scanned</th>
                <th className="whitespace-nowrap px-4 py-3">By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {filtered.map((a) => {
                const status = a.status as AssetStatus;
                const attention = needsAttention(a);
                return (
                  <tr key={a.id} className="hover:bg-brand-50/40">
                    <td className="whitespace-nowrap px-4 py-3">
                      <Link href={`/assets/${a.id}`} className="font-medium text-brand-700 hover:underline">
                        {a.name}
                      </Link>
                      <div className="font-mono text-xs text-neutral-400">{a.id}</div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${STATUS_BADGE_CLASSES[status] ?? "bg-neutral-100 text-neutral-700"}`}
                        >
                          {STATUS_LABELS[status] ?? a.status}
                        </span>
                        {attention && (
                          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold uppercase text-amber-800">
                            Needs attention
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="max-w-[220px] truncate px-4 py-3 text-neutral-600">
                      {a.customer_name || a.site_reference ? (
                        <>
                          <div className="truncate font-medium text-neutral-800">{a.customer_name || "—"}</div>
                          {a.site_reference && <div className="truncate text-xs text-neutral-500">{a.site_reference}</div>}
                          {a.status === "deployed" && (
                            <div className="truncate text-xs text-neutral-400">{daysSince(a.deployed_at) ?? 0} days on site</div>
                          )}
                        </>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-neutral-600">{a.asset_type || "—"}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-neutral-600">{a.quantity}</td>
                    <td className="max-w-[220px] truncate px-4 py-3 text-neutral-600">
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
                        <span className="text-neutral-400">Not scanned yet</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-neutral-500">
                      {a.latitude != null && a.longitude != null
                        ? `${a.latitude.toFixed(5)}, ${a.longitude.toFixed(5)}`
                        : "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-neutral-600">
                      {a.scanned_at ? new Date(a.scanned_at).toLocaleString() : "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-neutral-600">{a.scanned_by || "—"}</td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-neutral-400">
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
