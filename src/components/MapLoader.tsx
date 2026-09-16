"use client";

import dynamic from "next/dynamic";
import type { MapPoint } from "./AssetMap";

const AssetMap = dynamic(() => import("./AssetMap"), {
  ssr: false,
  loading: () => (
    <div className="surface flex h-80 items-center justify-center text-sm text-neutral-400">
      Loading map...
    </div>
  ),
});

export default function MapLoader(props: { points: MapPoint[]; height?: number }) {
  return <AssetMap {...props} />;
}
