/**
 * Konfigurasi CCTV untuk dashboard Al-Kahfi.
 *
 * Env yang dipakai (lihat .env.cctv.example):
 *   NEXT_PUBLIC_CCTV_CAMERAS = "kasir:Kasir,dapur:Dapur,pintu:Pintu Masuk"
 *   NEXT_PUBLIC_CCTV_BASE    = "https://cctv.alkahfi.logaritma.id"  (opsional; kalau kosong pakai proxy /api/cctv)
 *   NEXT_PUBLIC_CCTV_TOKEN   = "token-proxy"                         (opsional, hanya untuk mode proxy)
 *   CCTV_MTX_URL / CCTV_USER / CCTV_PASS                             (server-only, dipakai proxy)
 */

export type CctvCam = { id: string; label: string };

const DEFAULT_CAMERAS = "kasir:Kasir";

/** Daftar kamera yang ditampilkan di dashboard. */
export function getCctvCameras(): CctvCam[] {
  const raw = process.env.NEXT_PUBLIC_CCTV_CAMERAS || DEFAULT_CAMERAS;
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((entry) => {
      const [idRaw, labelRaw] = entry.split(":");
      const id = (idRaw || "").trim();
      const label = (labelRaw || "").trim() || id.charAt(0).toUpperCase() + id.slice(1);
      return { id, label };
    })
    .filter((c) => c.id.length > 0);
}

/** Apakah CCTV sudah dikonfigurasi (biar UI bisa kasih pesan jelas, bukan "offline" terus). */
export function cctvConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_CCTV_CAMERAS);
}

/**
 * URL playlist HLS untuk satu kamera.
 * - Kalau NEXT_PUBLIC_CCTV_BASE diisi  -> browser ambil langsung dari media server.
 * - Kalau kosong (default)             -> lewat proxy Next.js /api/cctv (kredensial tetap di server).
 */
export function cctvPlaylistUrl(cam: string): string {
  const base = process.env.NEXT_PUBLIC_CCTV_BASE;
  if (base) {
    return `${base.replace(/\/+$/, "")}/${encodeURIComponent(cam)}/index.m3u8`;
  }
  const token = process.env.NEXT_PUBLIC_CCTV_TOKEN;
  const q = token ? `?t=${encodeURIComponent(token)}` : "";
  return `/api/cctv/${encodeURIComponent(cam)}/index.m3u8${q}`;
}

/**
 * URL proxy snapshot realtime satu kamera (jembatan di outlet).
 * null kalau CCTV belum dikonfigurasi.
 */
export function cctvSnapshotUrl(cam: string): string | null {
  if (!cctvConfigured()) return null;
  const token = process.env.NEXT_PUBLIC_CCTV_TOKEN;
  const q = token ? `?t=${encodeURIComponent(token)}` : "";
  return `/api/cctv-snapshot/${encodeURIComponent(cam)}${q}`;
}
