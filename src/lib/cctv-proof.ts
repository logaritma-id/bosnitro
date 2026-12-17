"use client";

import { cctvSnapshotUrl } from "@/lib/cctv";

/**
 * Bukti transaksi dari CCTV, dipakai saat tombol "Mulai Pengerjaan" ditekan.
 * Urutan: snapshot realtime dari jembatan di outlet -> kalau gagal, ambil frame
 * dari elemen <video> stream live yang sedang tampil.
 *
 * Tidak pernah melempar error dan tidak pernah memblokir transaksi:
 * kalau CCTV mati, hasil tetap null dan transaksi jalan seperti biasa.
 */
export async function captureTransactionProof(
  cam: string,
  videoEl?: HTMLVideoElement | null,
  timeoutMs = 1500
): Promise<string | null> {
  const url = cctvSnapshotUrl(cam);
  if (!url) return null;

  // 1) Snapshot realtime (paling akurat: detik yang sama dengan transaksi)
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    const res = await fetch(url, { signal: ctrl.signal, cache: "no-store" });
    clearTimeout(timer);
    if (res.ok) {
      const blob = await res.blob();
      if (blob.size > 0 && blob.type.startsWith("image/")) {
        return await blobToDataUrl(blob);
      }
    }
  } catch {
    // jatuh ke fallback di bawah
  }

  // 2) Fallback: frame dari stream live yang sedang tampil di halaman
  if (videoEl && videoEl.readyState >= 2 && videoEl.videoWidth > 0) {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = videoEl.videoWidth;
      canvas.height = videoEl.videoHeight;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL("image/jpeg", 0.7);
      }
    } catch {
      return null;
    }
  }

  return null;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Gagal membaca snapshot"));
    reader.readAsDataURL(blob);
  });
}