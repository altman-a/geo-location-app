"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";

// Default Leaflet marker icons reference image files that bundlers don't
// resolve automatically; point them at the CDN copies instead.
const markerIcon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

export type MapPoint = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  label?: string;
};

export default function AssetMap({
  points,
  height = 320,
}: {
  points: MapPoint[];
  height?: number;
}) {
  if (points.length === 0) {
    return (
      <div
        className="flex items-center justify-center rounded-xl border border-dashed border-neutral-300 bg-white text-sm text-neutral-400 shadow-sm"
        style={{ height }}
      >
        No location data yet
      </div>
    );
  }

  const center: [number, number] =
    points.length === 1
      ? [points[0].latitude, points[0].longitude]
      : [
          points.reduce((s, p) => s + p.latitude, 0) / points.length,
          points.reduce((s, p) => s + p.longitude, 0) / points.length,
        ];

  return (
    <div style={{ height }} className="overflow-hidden rounded-xl border border-neutral-200 shadow-sm">
      <MapContainer center={center} zoom={points.length === 1 ? 15 : 11} style={{ height: "100%", width: "100%" }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {points.map((p) => (
          <Marker key={p.id} position={[p.latitude, p.longitude]} icon={markerIcon}>
            <Popup>
              <strong>{p.name}</strong>
              {p.label ? <div>{p.label}</div> : null}
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
