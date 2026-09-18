"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import FormField from "./FormField";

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
    <form onSubmit={onSubmit} className="surface flex max-w-md flex-col gap-4 p-6">
      <FormField label="Asset name *">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Roll-off Dumpster 42"
          required
          className="field"
        />
      </FormField>
      <div className="grid grid-cols-2 gap-4">
        <FormField label="Type">
          <input
            value={assetType}
            onChange={(e) => setAssetType(e.target.value)}
            placeholder="e.g. Dumpster, Trailer, Generator"
            className="field"
          />
        </FormField>
        <FormField label="Quantity">
          <input
            type="number"
            min={1}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="field"
          />
        </FormField>
      </div>
      <p className="-mt-2 text-xs text-neutral-500">
        Leave at 1 for individually tracked equipment (dumpsters, trailers). Use a higher number to
        consolidate identical bulk items (gloves, tools) as one line - the QR label covers the whole batch,
        not each unit.
      </p>
      <FormField label="Notes">
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className="field" />
      </FormField>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button type="submit" disabled={loading || !name.trim()} className="btn-primary self-start">
        {loading ? "Creating..." : "Create Asset & Print Label"}
      </button>
    </form>
  );
}
