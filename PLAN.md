# Celengin — rencana rewrite ke Rust

Aplikasi catat keuangan, 100% lokal. Core di Rust, UI tetap React/TypeScript
(bagian non-Rust boleh bahasa lain).

## Bentuk aplikasi

Desktop app Tauri v2, bukan PWA. Alasan: butuh akses file (SQLite, backup),
OCR lokal, dan kamera; browser tidak bisa semua itu tanpa server.

```
celengin/
  src/                 UI React + Vite + Tailwind (reuse komponen lama)
  src-tauri/           Rust
    src/main.rs        entry, builder Tauri
    src/commands.rs    IPC: list/add/update/delete, budget, wallet, backup
    src/db.rs          rusqlite (bundled), migrasi, query
    src/domain.rs      validasi nominal, tipe, kategori
    src/ocr.rs         tesseract (leptess) → teks mentah
    src/parser.rs      teks → {total, tanggal, merchant, items}
    src/import.rs      CSV mutasi bank, dedupe by hash
    src/backup.rs      export/import JSON
  src-tauri/migrations/ 001_init.sql
```

## Skema SQLite

```sql
wallets(id TEXT PK, name TEXT, kind TEXT, opening_balance INTEGER, archived INTEGER)
transactions(id TEXT PK, wallet_id TEXT FK, type TEXT, amount INTEGER,
             category TEXT, note TEXT, tx_date TEXT, source TEXT,
             hash TEXT UNIQUE, created_at TEXT)
budgets(id TEXT PK, category TEXT, month TEXT, amount INTEGER,
        UNIQUE(category, month))
receipts(id TEXT PK, transaction_id TEXT FK, image_path TEXT, ocr_text TEXT,
         confidence REAL, created_at TEXT)
meta(key TEXT PK, value TEXT)   -- schema_version
```
Nominal disimpan sebagai integer rupiah (tanpa float). `hash` dipakai dedupe
CSV dan struk.

## Fase

0. Scaffold Tauri v2 + pindah UI ke Vite (Next.js dibuang: butuh SSR, kita
   offline desktop). Router: satu state hash-router, 4 halaman.
1. DB + command layer + form manual. Semua CRUD lewat Rust, UI nol localStorage.
2. Multi dompet: saldo per dompet, transfer antar dompet (2 baris + 1 pasangan).
3. Anggaran + alert 80% (notif lokal via Tauri notification).
4. Import CSV mutasi + dedupe hash.
5. OCR struk: kamera → leptess → parser → form konfirmasi wajib.
6. Backup/restore JSON + export CSV.

Fase 1 harus lulus tes dulu sebelum fase 3 ke atas. Fase 5 (OCR) bergantung
pada libtesseract di mesin user.

## Keputusan terbuka

- OCR: `leptess` (butuh `sudo apt install libtesseract-dev tesseract-ocr-ind`)
  vs `tesseract.js` di UI (tanpa sudo, lebih lambat) vs `ocrs` (pure Rust,
  akurasi struk belum terbukti).
- Nama & logo final.
- Item-level struk: disimpan detail atau hanya total per transaksi.
