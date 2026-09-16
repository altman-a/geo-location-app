"use client";

import dynamic from "next/dynamic";
import type { MapPoint } from "./AssetMap";

const AssetMap = dynamic(() => import("./AssetMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-80 items-center justify-center rounded-xl border border-slate-200 bg-white text-sm text-slate-400 shadow-sm">
      Loading map...
    </div>
  ),
});

export default function MapLoader(props: { points: MapPoint[]; height?: number }) {
  return <AssetMap {...props} />;
}
