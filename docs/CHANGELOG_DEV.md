# CHANGELOG DEV — POS Kasir Al-Kahfi

Catatan perubahan yang dikerjakan oleh `alkahfi_dev`. Semua entri berisi ringkasan perubahan, file terdampak, dan hasil uji lokal.

---

## 2026-xx — Fitur Monitoring Stok Gudang Pusat: tambah aksi Edit & Hapus

**Branch:** `feat/gudang-stok-edit-hapus` (turunan `dev`)

### Ringkasan perubahan
1. **Kolom Aksi pada tabel Master Data Produk & Stok (gudang pusat)** kini punya dua tombol eksplisit per baris:
   - `Edit` (ikon pensil) → membuka modal edit produk yang sudah ada, dengan data baris terisi.
   - `Hapus` (ikon sampah) → membuka modal konfirmasi hapus.
2. **Modal konfirmasi hapus** (`z-60`, di atas modal produk): menampilkan nama produk + barcode, tombol `Batal` dan `Ya, Hapus`, serta status `Menghapus...` saat proses berjalan (anti double-click).
3. **Handler terpusat `handleDeleteProduct`**: hapus ke Supabase (`products.delete().eq('id', id)`) → cek `error` → update state `products` + `saveProducts()` (yang otomatis broadcast `DB_UPDATE` ke kasir) → tutup modal → reset form.
4. **Banner notifikasi** di tab Produk & Stok: sukses (hijau) / gagal (merah) dengan pesan error asli dari Supabase, auto-hilang 4 detik, bisa ditutup manual. Menggantikan `alert()` / `confirm()` bawaan browser pada alur hapus.
5. **Tombol Hapus di dalam modal edit produk** diarahkan ke modal konfirmasi yang sama (satu alur hapus, tidak ada duplikasi logika).
6. **Label "Gudang Pusat"** ditambahkan di judul tab agar jelas bahwa tabel ini adalah master stok pusat.
7. Helper `openEditProduct()` menormalkan tipe data (`Number()` untuk harga/hpp/stok) supaya aman saat Supabase mengembalikan string numerik.

### File terdampak
- `src/app/owner/page.tsx` — state baru (`productToDelete`, `deletingProduct`, `productToast`), handler `openEditProduct` + `handleDeleteProduct`, kolom Aksi tabel, modal konfirmasi hapus, banner notifikasi, dan konstanta `EMPTY_PRODUCT_FORM`.
- `docs/CHANGELOG_DEV.md` — dokumen ini (baru).

### Hasil uji lokal
| Uji | Hasil |
| --- | --- |
| `npx tsc --noEmit` | ⚠️ OOM: `FATAL ERROR: Zone Allocation failed` (Node v24.18.0 + TS 5.9.3). **Terbukti pre-existing** — hasil sama saat file dikembalikan ke versi `main` via `git stash`. |
| `npx eslint src/app/owner/page.tsx` | ⚠️ OOM sama seperti di atas (pre-existing, bukan dari perubahan ini). |
| `npm run build` | ✅ **PASS** — `next build` (Next 16.4.0 Turbopack): `✓ Compiled successfully in 2.4min`, `Finished TypeScript in 31.8s` tanpa error, 10 route tergenerate. |
| Smoke test browser (`localhost:3001/owner`, Next dev milik repo ini) | ✅ **PASS** — lihat tabel di bawah |

### Detail smoke test (dev server lokal)
| Skenario | Hasil |
| --- | --- |
| Tab Produk & Stok menampilkan badge "Gudang Pusat" | ✅ tampil |
| Setiap baris punya tombol `Edit` + `Hapus` | ✅ 14 baris, tombol sejajar rapi, tidak terpotong (dicek via screenshot viewport 1440x1200) |
| Klik `Edit` pada "Cairan Tubles" | ✅ modal "Edit Produk" terbuka dengan data terisi: nama, barcode `8992761654321`, harga 35000, HPP 15000, stok 11 |
| Klik `Hapus` pada baris terakhir | ✅ modal konfirmasi muncul: `Hapus Produk? — Cairan Tubles akan dihapus dari data gudang pusat (barcode: ...)` |
| Klik `Batal` | ✅ modal tertutup, tidak ada perubahan data |
| Uji tulis-hapus nyata: buat produk uji `ZZ TEST DEV HAPUS` lalu hapus via tombol `Hapus` | ✅ banner sukses `Produk "ZZ TEST DEV HAPUS" berhasil dihapus dari gudang pusat.`, baris hilang, dan **tetap hilang setelah reload** (terhapus di Supabase) |
| Integritas data | ✅ 14 produk asli utuh, hanya produk uji yang terhapus |

### Catatan teknis dari smoke test
- Alur **simpan** produk (tambah/edit) masih memakai `alert()` bawaan browser yang memblokir thread halaman; ini kode lama dan **tidak diubah** pada pekerjaan ini. Alur hapus sudah bebas dialog blokir (pakai banner).

### Catatan untuk `alkahfi_sec` (bukan perubahan status)
- `src/app/owner/page.tsx` masih menyimpan owner PIN master dan URL Supabase sebagai nilai literal di source. PIN tersebut sudah ada sebelumnya; tidak diubah pada pekerjaan ini, tapi perlu ditinjau untuk dipindah ke environment variable + validasi server-side.

### Langkah lanjutan yang disarankan
- Tambah pencarian/filter (`Stok Menipis`, kategori) di tab gudang pusat.
- Riwayat mutasi stok (masuk/keluar) supaya penghapusan & penyesuaian stok terekam.
- Pindahkan hapus produk ke API route dengan service role + audit log (agar bisa dicek siapa yang menghapus).

---

## 2026-12-17 — RESTORE fitur Daily/Monthly Report + Ceklist SPV (merge clone `scratch\bosnitro`)

### Akar masalah (bukan penghapusan)
Fitur laporan harian/bulanan, matriks, dan ceklist SPV **tidak pernah ada di repo yang live** (`F:\pos-kasir`).
Fitur itu dibangun di clone repo terpisah: `C:\Users\USER\.gemini\antigravity\scratch\bosnitro` (60 commit), yang
bercabang dari commit `659773f` dan **tidak pernah di-push ke origin** (`logaritma-id/bosnitro`).

Dua garis histori:
- `F:\pos-kasir` : `659773f` → `a434bfd` (CCTV) → `0b0be43` (fix printer BLE) → `8cbf36a` (Edit/Hapus gudang pusat)
- `scratch\bosnitro` : `659773f` → 20 commit (landing page, matriks 1-31, incentive engine, P&L, **SPV Expense & Checklist**, **Warehouse Stock & Mutation**, **Marketing Promo**, Excel export, Cek Bocor, operator resmi, dll)

### Yang dikerjakan
Merge kedua garis di branch **`feat/restore-report-spv`** (bukan `main`), dengan kebijakan:
- `src/app/owner/page.tsx` → dasar versi scratch (modul laporan), lalu **disisipkan ulang** integrasi CCTV (`LiveGrid`) + aksi Edit/Hapus gudang pusat.
- `src/app/kasir/page.tsx` → dasar versi scratch (menu SPV), lalu **disisipkan ulang** CCTV (`LivePlayer`, `captureTransactionProofAsync`), `printTestPage`, dan ikon `ClipboardList`.
- `src/lib/print.ts` → **dipertahankan versi `pos-kasir`** (fix BLE characteristic + diagnostik printer).
- Semua file CCTV (`api/cctv*`, `lib/cctv*`, `components/CCTV/*`, `docs/cctv.md`) tetap dari `pos-kasir`.
- Tidak ada tabel/kolom Supabase baru: SPV menyimpan ke tabel `transactions` yang sudah ada dengan
  `payment_status = 'SPV_EXPENSE' | 'SPV_CHECKLIST'` (payload JSON di `payment_method`), dan omzet owner hanya
  menghitung `payment_status = 'COMPLETED'` sehingga data SPV tidak mengotori pendapatan.

### Fitur yang kembali tampil
| Modul | Lokasi UI | Isi |
| --- | --- | --- |
| `SpvExpenseChecklistModal` | Kasir → tombol **"Pengeluaran & Ceklist SPV"** | Input pengeluaran/nota, ceklist harian & kondisi outlet, kirim ke Supabase |
| `OwnerOperationalModules` | Owner → tab **Karyawan & Shift** | Rekap kehadiran 1-31 + Excel, insentif SPV/operator, bagi hasil shift malam, P&L operasional |
| `OwnerMatrixReports` | Owner → tab **Laporan Keuangan** | Matriks monitoring bulanan 1-31, perbandingan harian antar-outlet, P&L bulanan, three-month comparison |
| `OwnerStockMarketingModules` | Owner → tab **Karyawan & Shift** / **CRM** | Warehouse Stock & Mutasi (drop ke outlet) + program Marketing/WhatsApp promo |
| `lib/alkahfi-rules.ts` | dipakai modul di atas | Aturan bisnis 4 outlet, target harian, gaji, infaq 2.5% |
| `api/audit-alert` | route baru | Alert audit anti-fraud (Cek Bocor) |

### File terdampak
- Diubah: `src/app/owner/page.tsx`, `src/app/kasir/page.tsx`, `src/lib/localDb.ts`, `src/lib/print.ts`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/status/page.tsx`, `package.json`, `package-lock.json`, `.gitignore`
- Ditambah (dari garis scratch): `src/components/OwnerMatrixReports.tsx` (1796 baris), `src/components/OwnerOperationalModules.tsx` (938), `src/components/OwnerStockMarketingModules.tsx` (680), `src/components/SpvExpenseChecklistModal.tsx` (488), `src/lib/alkahfi-rules.ts` (326), `src/app/api/audit-alert/route.ts`
- Dipertahankan dari garis pos-kasir: seluruh file CCTV + `docs/cctv.md` + `docs/CHANGELOG_DEV.md`

### Hasil uji lokal
| `npm run build` (setelah merge) | ✅ **PASS** — `✓ Compiled successfully in 15.0s`, `Finished TypeScript in 8.7s`, 11 route termasuk `/api/audit-alert` baru, `EXIT=0` |
| UI owner — tab **Karyawan & Shift** | ✅ muncul: "Sistem Incentive Otomatis Al-Kahfi", "Bagi Hasil Jam 19.00 – Tutup (30%:70%)", "Matriks Monitoring Absensi Operator Otomatis (Tgl 1–31)", KPI otomatis, log absensi wajah |
| UI owner — tab **Laporan Keuangan** | ✅ muncul: "Rekapitulasi Pendapatan vs Biaya Operasional & Infaq 2,5%", "Monitoring Pendapatan & Nitrogen Bulanan (Tanggal 1–31)", filter periode 1–5 tahun |
| UI owner — tab **CRM Pelanggan** | ✅ muncul: "Modul Marketing & Broadcast Promo WhatsApp" |
| UI owner — tab **Produk & Stok** | ✅ **dua modul berdampingan**: "Master Data Produk & Stok / Gudang Pusat" (Edit + Hapus tetap ada) **dan** "Monitoring Stok Gudang Pusat & Mutasi Drop ke Cabang" |
| Kasir | ✅ gerbang login menampilkan **6 operator resmi** (M. Iqbal, Eko, Ega, Damar, Pardi, M. Farhan/SPV) + pilihan cabang rolling & role shift. Tombol **"Pengeluaran & Ceklist SPV"** dirender khusus role **Supervisor** (terverifikasi di source: `operator.role === "Supervisor" \|\| shiftRole === "Supervisor"` → modal `SpvExpenseChecklistModal`) |
| Perbaikan encoding | ✅ 7 karakter mojibake (`1â€“31`, `â€¢`) di `OwnerMatrixReports.tsx` dibetulkan jadi `1–31`, `•` |

### Catatan penting
- **Next.js 16.4.0 memunculkan security advisory** (`SecurityFatalError` di `next build`/`next dev`). Sifatnya *nudge* dari Next, bukan error kode: build pertama berhenti setelah kompilasi+prerender sukses, dan **retry langsung sukses `EXIT=0`**. Disarankan upgrade Next.js (belum dijalankan, menunggu keputusan Kang Baim).
- `scripts/test_telegram_bot.mjs` (modifikasi lama di working tree) **tidak** ikut di-commit.
- Remote lokal `scratchrepo` ditambahkan di repo ini hanya untuk keperluan fetch/merge (path ke `C:\Users\USER\.gemini\antigravity\scratch\bosnitro`), tidak di-push.

---

## 2026-12-17 (lanjutan) — Edit & Hapus ITEM pada kartu "Monitoring Stok Gudang Pusat & Mutasi Drop ke Cabang"

Koreksi sasaran: aksi Edit/Hapus yang diminta Kang Baim adalah pada **tabel stok gudang pusat**
(`WarehouseStockCard`), bukan tabel Master Produk. Sebelumnya (`8cbf36a`) aksi Edit/Hapus ditambahkan ke
tabel Master Data Produk & Stok — itu tetap dipertahankan.

### Yang ditambahkan (`src/components/OwnerStockMarketingModules.tsx`)
- Kolom **Aksi** baru di tabel gudang pusat dengan tombol **Edit** (biru) dan **Hapus** (merah) per baris material.
- **Modal Edit Item Gudang Pusat**: ubah Nama Material, Satuan, Stok Gudang Pusat, dan Min. Stok (batas restok).
- **Modal konfirmasi Hapus**: menyebut nama + stok + satuan item; riwayat mutasi tidak ikut terhapus.
- Semua perubahan disimpan lewat `persistWarehouse()` → localStorage `alkahfi_warehouse_stock` **dan** sinkron ke
  Supabase (`transactions`, `payment_status = SYSTEM_CONFIG_WAREHOUSE`) sehingga semua perangkat owner ikut ter-update.
- Bila item yang dihapus sedang dipilih di form Mutasi, pilihan otomatis dipindah ke item pertama yang tersisa.
- Banner notifikasi sukses/gagal (auto-hilang 4 detik) di atas tabel.

### Hasil uji lokal
| Uji | Hasil |
| --- | --- |
| `npm run build` (retry sekali karena nudge Next) | ✅ **PASS** — `Compiled 10.3s`, `Finished TypeScript 4.0s`, `EXIT=0` |
| Kolom **AKSI** di tabel gudang pusat | ✅ header AKSI + tombol Edit & Hapus di **8 baris** (TABUNG NITROGEN CADANGAN … TUTUP PENTIL), tidak terpotong (cek screenshot) |
| Tambah item uji `ZZ TEST GUDANG` lalu **Edit** → stok 7, min stok 9 | ✅ modal Edit Item Gudang Pusat muncul, tersimpan: baris jadi `7 … Perlu Restok`, banner "Item \"ZZ TEST GUDANG\" berhasil diperbarui." |
| **Hapus** item uji → modal konfirmasi | ✅ modal "Hapus Item Gudang?" menyebut `ZZ TEST GUDANG (7 Pcs)`, tombol Batal / Ya, Hapus |
| Konfirmasi hapus + reload | ✅ baris uji hilang, tetap hilang setelah reload (tersimpan di localStorage + Supabase `SYSTEM_CONFIG_WAREHOUSE`) |
| Integritas data | ✅ 8 material asli utuh, hanya item uji yang terhapus |
