"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function NewAssetForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [assetType, setAssetType] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/assets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, assetType, notes, quantity: Number(quantity) || 1 }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to create asset");
        return;
      }
      router.push(`/assets/${data.asset.id}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="flex max-w-md flex-col gap-4 rounded-xl border border-neutral-200 bg-white p-6 shadow-sm"
    >
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-neutral-700">Asset name *</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Roll-off Dumpster 42"
          required
          className="rounded-lg border border-neutral-300 px-3 py-2 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-neutral-700">Type</label>
          <input
            value={assetType}
            onChange={(e) => setAssetType(e.target.value)}
            placeholder="e.g. Dumpster, Trailer, Generator"
            className="rounded-lg border border-neutral-300 px-3 py-2 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-neutral-700">Quantity</label>
          <input
            type="number"
            min={1}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="rounded-lg border border-neutral-300 px-3 py-2 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
          />
        </div>
      </div>
      <p className="-mt-2 text-xs text-neutral-500">
        Leave at 1 for individually tracked equipment (dumpsters, trailers). Use a higher number to
        consolidate identical bulk items (gloves, tools) as one line - the QR label covers the whole batch,
        not each unit.
      </p>
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-neutral-700">Notes</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          className="rounded-lg border border-neutral-300 px-3 py-2 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
        />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button type="submit" disabled={loading || !name.trim()} className="btn-primary self-start">
        {loading ? "Creating..." : "Create Asset & Print Label"}
      </button>
    </form>
  );
}
