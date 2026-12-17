# CCTV Live di `/kasir` & `/owner` — cara kerja & cara pasang

Dokumen ini menjelaskan integrasi kamera CCTV Al-Kahfi (Hikvision) ke aplikasi POS ini.
Pemasangan sisi kamera/NVR + media server ada di `F:\Hermes-Work\cctv-alkahfi\README.md`.

## Alur

```
NVR Hikvision --RTSP--> MediaMTX (mini PC di outlet) --HLS (port 8888)--> /api/cctv (proxy Next.js) --> browser
                                ▲                                              atau langsung ke cctv.alkahfi.logaritma.id
                                └── Cloudflare Tunnel / Tailscale
```

Kenapa tidak langsung RTSP ke browser: browser tidak bisa memutar RTSP, dan halaman web bawaan NVR
butuh plugin ActiveX/IE. Jadi MediaMTX yang menjembatani.

Kenapa HLS, bukan WebRTC: situs ini di Vercel dan stream harus lewat tunnel/domain. WebRTC
butuh UDP yang tidak tembus Cloudflare Tunnel. HLS lewat TCP, delay ±5–10 detik — cukup untuk
pengawasan. (Kalau nanti mau sub-detik, jalankan MediaMTX di VPS publik + TURN, bukan lewat tunnel.)

## Yang sudah terpasang di kode

| File | Fungsi |
|---|---|
| `src/lib/cctv.ts` | daftar kamera dari env + pembentuk URL playlist |
| `src/app/api/cctv/[...path]/route.ts` | proxy HLS: ambil dari MediaMTX pakai Basic auth server-side, tulis ulang playlist agar segmen juga lewat proxy |
| `src/components/CCTV/LivePlayer.tsx` | pemutar 1 kamera (hls.js, status: live/offline/denied, retry otomatis 8s, double-click fullscreen) |
| `src/components/CCTV/LiveGrid.tsx` | grid semua kamera |
| `src/app/owner/page.tsx` | tab **Audit CCTV & Log Fraud Telegram** → tombol **Live CCTV** |
| `src/app/kasir/page.tsx` | tombol **CCTV Live** di header → panel mengambang kamera kasir |

Kredensial kamera **tidak pernah** masuk bundle browser pada mode proxy (default).

## Konfigurasi

Copy `.env.cctv.example` → `.env.local` untuk lokal, dan isi di Vercel (Project → Settings →
Environment Variables, Production + Preview):

| Env | Contoh | Keterangan |
|---|---|---|
| `NEXT_PUBLIC_CCTV_CAMERAS` | `kasir:Kasir,dapur:Dapur` | id = nama path di `mediamtx.yml` |
| `NEXT_PUBLIC_CCTV_BASE` | `https://cctv.alkahfi.logaritma.id` | opsional; kosong = pakai proxy |
| `NEXT_PUBLIC_CCTV_TOKEN` | `acak-32-karakter` | opsional; harus sama dengan `CCTV_TOKEN` |
| `CCTV_MTX_URL` | `https://cctv.alkahfi.logaritma.id` | server-only |
| `CCTV_USER` / `CCTV_PASS` | `alkahfi` / `•••` | user read-only MediaMTX |
| `CCTV_TOKEN` | `acak-32-karakter` | server-only, gerbang proxy |

Contoh produksi (Vercel):

```
NEXT_PUBLIC_CCTV_CAMERAS=kasir:Kasir,dapur:Dapur,pintu:Pintu Masuk
CCTV_MTX_URL=https://cctv.alkahfi.logaritma.id
CCTV_USER=alkahfi
CCTV_PASS=<password read-only MediaMTX>
CCTV_TOKEN=<token acak>
NEXT_PUBLIC_CCTV_TOKEN=<token acak yang sama>
```

Setelah env diubah, **redeploy** (env `NEXT_PUBLIC_*` dibaca saat build).

## Uji cepat

```bash
# 1. MediaMTX + proxy: playlist harus 200 dan berisi URI /api/cctv/...
curl -u alkahfi:PASS http://127.0.0.1:8888/kasir/index.m3u8 | head

# 2. Lewat app
curl "http://localhost:3000/api/cctv/kasir/index.m3u8?t=$CCTV_TOKEN" | head

# 3. Di browser: /owner → PIN → tab Audit CCTV → Live CCTV
```

## Kalau kamera offline

| Tampilan | Arti |
|---|---|
| `offline` + retry | MediaMTX tidak punya stream: NVR mati, channel salah, atau `sourceOnDemand` belum siap. Cek `curl -u user:pass http://<mtx>:9997/v3/paths/list` |
| `akses ditolak` | 401/403: `CCTV_USER`/`CCTV_PASS` salah, atau `?t=` tidak cocok dengan `CCTV_TOKEN` |
| `belum disetel` | `NEXT_PUBLIC_CCTV_CAMERAS` kosong — env belum masuk build |
| Gambar hitam tapi `LIVE` | kamera mengirim H.265 — ubah sub-stream ke H.264 |

## Bukti transaksi dalam bentuk gambar (sudah terpasang di kode)

Kasir menekan **Mulai Pengerjaan** → aplikasi menyimpan baris transaksi → **ESP32 membuka katup
nitrogen** → tepat setelah itu CCTV mengambil gambar. Titik pengambilan bukti:

| Jenis transaksi | Waktu pengambilan |
|---|---|
| Ada nitrogen (ESP32 + solenoid) | **±1,2 detik setelah perintah katup dikirim** — yang terekam adalah aktivitas saat katup terbuka, bukan ruang sebelum tombol ditekan |
| Transaksi biasa | langsung saat tombol ditekan |

Satu gambar per transaksi, disimpan ke kolom `snapshot_url`, dan **tidak pernah memblokir kasir**
(gambar di-update setelah baris transaksi tersimpan; kalau CCTV mati, transaksi tetap jalan tanpa gambar).

Urutan percobaan pengambilan:

1. **Snapshot realtime** — `GET /api/cctv-snapshot/<kamera>` → server memanggil jembatan di outlet
   (`CCTV_SNAPSHOT_URL`), yang mengambil foto dari kamera via ISAPI
   (`/ISAPI/Streaming/channels/101/picture`). Timeout di klien 1,5 detik.
2. **Fallback** — kalau jembatan tidak merespons, aplikasi mengambil frame dari elemen `<video>`
   stream live yang sedang tampil di halaman (±8–15 detik tertinggal).
   ⚠️ Fallback ini hanya bekerja kalau panel **CCTV Live** di halaman kasir sedang terbuka; kalau
   tidak, tidak ada gambar. Jadi jalur realtime (langkah 1) adalah yang sebenarnya diandalkan.
3. Kalau keduanya gagal, transaksi **tetap jalan** tanpa gambar.

Yang perlu disiapkan di outlet untuk langkah 1: jembatan kecil (Raspberry Pi/NVR/PC) yang bisa
menghubungi kamera di jaringan lokal dan menyajikan endpoint snapshot, mis.

```bash
# contoh jembatan minimal di Pi: proxy ISAPI kamera
# (bisa pakai nginx/simple script yang meneruskan ke http://<ip-kamera>/ISAPI/Streaming/channels/101/picture)
```
Lalu isi env `CCTV_SNAPSHOT_URL=http://<jembatan>:8080/snapshot`, `CCTV_SNAPSHOT_USER`,
`CCTV_SNAPSHOT_PASS`.

Status kode: `src/app/api/cctv-snapshot/[cam]/route.ts`, `src/lib/cctv-proof.ts`, dan
`captureTransactionProofAsync()` di `src/app/kasir/page.tsx` sudah lolos `tsc` + `eslint` +
`next build`.

## Catatan keamanan

1. `/kasir` dan `/owner` saat ini digerbangi **PIN di sisi klien** (sessionStorage), artinya kode
   halaman bisa dibaca siapa pun. Karena itu proxy CCTV sebaiknya diberi `CCTV_TOKEN`, dan
   sebaiknya juga dipasang **Cloudflare Access** di domain CCTV.
2. Jangan aktifkan port-forward NVR. Hanya MediaMTX yang boleh menghadap internet.
3. Pakai akun MediaMTX read-only untuk dashboard, akun terpisah untuk publish.
4. Kalau butuh gerbang sungguhan (bukan PIN klien), langkah berikutnya: login server-side
   (Supabase session / cookie httpOnly) + middleware yang memeriksa cookie itu di `/api/cctv/*`.