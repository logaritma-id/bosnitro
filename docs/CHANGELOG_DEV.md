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