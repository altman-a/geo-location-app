"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import MapLoader from "./MapLoader";
import AssetEditForm from "./AssetEditForm";
import type { Asset, AssetStatus, Scan } from "@/lib/assets";
import {
  STATUS_BADGE_CLASSES,
  STATUS_LABELS,
  STALE_SCAN_DAYS,
  LEASE_WARNING_DAYS,
  daysSince,
  daysUntil,
} from "@/lib/assetStatus";

export default function AssetDetailClient({ asset, scans }: { asset: Asset; scans: Scan[] }) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const [editing, setEditing] = useState(false);

  const geoScans = scans.filter(
    (s): s is Scan & { latitude: number; longitude: number } => s.latitude != null && s.longitude != null
  );
  const points = geoScans.map((s) => ({
    id: s.id,
    name: asset.name,
    latitude: s.latitude,
    longitude: s.longitude,
    label: new Date(s.scanned_at).toLocaleString(),
  }));
  const latest = points.length ? [points[0]] : [];

  const status = asset.status as AssetStatus;
  const dwellDays = daysSince(asset.deployed_at);
  const lastScanDays = daysSince(scans[0]?.scanned_at ?? null);
  const inspectionDays = daysUntil(asset.next_inspection_date);
  const leaseDays = daysUntil(asset.lease_end_date);
  const isStale = status === "deployed" && (lastScanDays === null || lastScanDays >= STALE_SCAN_DAYS);
  const inspectionOverdue = inspectionDays !== null && inspectionDays < 0;
  const leaseOverdue = status === "deployed" && leaseDays !== null && leaseDays < 0;
  const leaseEndingSoon =
    status === "deployed" && leaseDays !== null && leaseDays >= 0 && leaseDays <= LEASE_WARNING_DAYS;

  async function onDelete() {
    if (!confirm(`Delete "${asset.name}" and its scan history? This can't be undone.`)) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/assets/${asset.id}`, { method: "DELETE" });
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
      {editing ? (
        <AssetEditForm asset={asset} onDone={() => setEditing(false)} />
      ) : (
        <div className="surface flex flex-col gap-3 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${STATUS_BADGE_CLASSES[status]}`}>
              {STATUS_LABELS[status] ?? status}
            </span>
            {isStale && (
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold uppercase text-amber-800">
                Not scanned in {lastScanDays === null ? "a while" : `${lastScanDays}d`}
              </span>
            )}
            {inspectionOverdue && (
              <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-bold uppercase text-red-700">
                Inspection overdue
              </span>
            )}
            {leaseOverdue && (
              <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-bold uppercase text-red-700">
                Lease overdue by {Math.abs(leaseDays as number)}d
              </span>
            )}
            {!leaseOverdue && leaseEndingSoon && (
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold uppercase text-amber-800">
                Lease ends {leaseDays === 0 ? "today" : `in ${leaseDays}d`}
              </span>
            )}
            <button onClick={() => setEditing(true)} className="btn-secondary ml-auto">
              Edit Details
            </button>
          </div>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-3 lg:grid-cols-6">
            <div>
              <dt className="text-neutral-500">Customer</dt>
              <dd className="font-medium text-neutral-900">{asset.customer_name || "—"}</dd>
            </div>
            <div>
              <dt className="text-neutral-500">Job / Site</dt>
              <dd className="font-medium text-neutral-900">{asset.site_reference || "—"}</dd>
            </div>
            <div>
              <dt className="text-neutral-500">Quantity</dt>
              <dd className="font-medium text-neutral-900">{asset.quantity}</dd>
            </div>
            <div>
              <dt className="text-neutral-500">Days Deployed</dt>
              <dd className="font-medium text-neutral-900">{dwellDays ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-neutral-500">Next Inspection</dt>
              <dd className="font-medium text-neutral-900">
                {asset.next_inspection_date
                  ? new Date(asset.next_inspection_date).toLocaleDateString()
                  : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-neutral-500">Lease Ends</dt>
              <dd className={`font-medium ${leaseOverdue ? "text-red-600" : "text-neutral-900"}`}>
                {asset.lease_end_date ? new Date(asset.lease_end_date).toLocaleDateString() : "—"}
              </dd>
            </div>
          </dl>
          {asset.notes && <p className="text-sm text-neutral-600">{asset.notes}</p>}
        </div>
      )}

      <MapLoader points={latest.length ? latest : points} height={300} />

      <div>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-500">Scan history</h2>
        <div className="surface overflow-hidden">
          <div className="max-h-[480px] overflow-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="table-sticky-head text-xs font-semibold uppercase tracking-wide text-neutral-500 shadow-[0_1px_0_rgba(0,0,0,0.06)]">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3">When</th>
                  <th className="whitespace-nowrap px-4 py-3">Photo</th>
                  <th className="whitespace-nowrap px-4 py-3">Location</th>
                  <th className="whitespace-nowrap px-4 py-3">Coordinates</th>
                  <th className="whitespace-nowrap px-4 py-3">Accuracy</th>
                  <th className="whitespace-nowrap px-4 py-3">By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {scans.map((s, i) => (
                  <tr key={s.id} className={`transition-colors hover:bg-brand-50/60 ${i % 2 === 1 ? "bg-neutral-50/70" : "bg-white"}`}>
                    <td className="whitespace-nowrap px-4 py-3 text-neutral-700">{new Date(s.scanned_at).toLocaleString()}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {s.photo_path ? (
                        <a href={`/api/uploads/${s.photo_path}`} target="_blank" rel="noreferrer">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={`/api/uploads/${s.photo_path}`}
                            alt="Scan photo"
                            className="h-10 w-10 rounded object-cover"
                          />
                        </a>
                      ) : (
                        <span className="text-neutral-300">—</span>
                      )}
                    </td>
                    <td className="max-w-[220px] truncate px-4 py-3 text-neutral-600">
                      {s.location_note ||
                        (s.latitude != null && s.longitude != null ? "Address unavailable" : "—")}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-neutral-500">
                      {s.latitude != null && s.longitude != null
                        ? `${s.latitude.toFixed(5)}, ${s.longitude.toFixed(5)}`
                        : "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-neutral-600">
                      {s.accuracy ? `±${Math.round(s.accuracy)} m` : "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-neutral-600">{s.scanned_by || "—"}</td>
                  </tr>
                ))}
                {scans.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-neutral-400">
                      Not scanned yet. Print the label below and scan it once it&apos;s on the asset.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <button onClick={onDelete} disabled={deleting} className="btn-danger self-start">
        {deleting ? "Deleting..." : "Delete Asset"}
      </button>
    </div>
  );
}
