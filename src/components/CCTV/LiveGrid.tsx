"use client";

import { useState } from "react";
import { RefreshCw, Video } from "lucide-react";
import LivePlayer from "./LivePlayer";
import { getCctvCameras } from "@/lib/cctv";

/**
 * Grid CCTV live untuk dashboard owner.
 * Kolom menyesuaikan jumlah kamera (1–2 kamera besar, 3–4 dua kolom, dst).
 */
export default function LiveGrid({ title = "Live CCTV Al-Kahfi" }: { title?: string }) {
  const cameras = getCctvCameras();
  const [reloadKey, setReloadKey] = useState(0);

  const cols =
    cameras.length <= 1
      ? "grid-cols-1"
      : cameras.length <= 4
        ? "grid-cols-1 sm:grid-cols-2"
        : "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3";

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between bg-white p-3 rounded-xl border shadow-sm">
        <div className="flex items-center space-x-2">
          <Video size={16} className="text-red-600" />
          <h3 className="font-bold text-gray-800 text-sm">{title}</h3>
          <span className="text-[10px] font-bold px-2 py-0.5 bg-red-100 text-red-700 rounded-full">
            {cameras.length} kamera
          </span>
        </div>
        <button
          onClick={() => setReloadKey((k) => k + 1)}
          className="flex items-center space-x-1.5 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded-lg text-xs font-bold text-gray-700 transition-all"
          title="Muat ulang semua stream"
        >
          <RefreshCw size={13} />
          <span>Refresh</span>
        </button>
      </div>

      <div className={`grid ${cols} gap-3`}>
        {cameras.map((cam) => (
          <LivePlayer
            key={`${cam.id}-${reloadKey}`}
            cam={cam.id}
            label={cam.label}
            className="aspect-video w-full border border-gray-200 shadow-sm"
          />
        ))}
      </div>

      <p className="text-[11px] text-gray-500">
        Double-click gambar untuk layar penuh. Delay ±5–10 detik (HLS). Kalau kotak hitam &quot;offline&quot;:
        pastikan mini PC di lokasi menyala dan NVR mengirim stream.
      </p>
    </div>
  );
}