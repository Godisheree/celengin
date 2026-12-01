import { useState } from "react";
import { Database, Download, HardDrive, ShieldCheck } from "lucide-react";
import { call, isDesktop } from "@/lib/api";

export function AkunPage() {
  const [status, setStatus] = useState("");

  async function handleExport() {
    try {
      const json = await call<string>("export_backup");
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `celengin-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setStatus("Backup diunduh. Simpan di tempat aman.");
    } catch (e) {
      setStatus(`Gagal backup: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  return (
    <div className="px-[18px] py-6 lg:max-w-[560px] lg:px-7">
      <h1 className="mb-6 text-lg font-bold tracking-tight">Data & Akun</h1>

      <div className="mb-4 rounded-2xl border border-line bg-surface p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-soft text-brand">
            <ShieldCheck className="h-6 w-6" strokeWidth={1.8} />
          </div>
          <div>
            <div className="text-sm font-semibold text-fg">Mode lokal</div>
            <div className="text-xs text-fg-muted">
              {isDesktop ? "SQLite di komputer ini" : "Pratinjau browser (data uji)"}
            </div>
          </div>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-fg-muted">
          Tidak ada login, tidak ada server. Data kamu tidak pernah keluar dari
          perangkat ini. Karena itu, backup manual penting: kalau data aplikasi
          dihapus, catatan ikut hilang.
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="flex items-center gap-3 border-b border-line-soft px-5 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface-2">
            <Database className="h-[18px] w-[18px] text-fg-soft" strokeWidth={1.8} />
          </div>
          <div className="flex-1">
            <div className="text-sm font-semibold text-fg">Penyimpanan</div>
            <div className="text-xs text-fg-muted">SQLite, satu file, tanpa layanan luar</div>
          </div>
        </div>
        <div className="flex items-center gap-3 px-5 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface-2">
            <HardDrive className="h-[18px] w-[18px] text-fg-soft" strokeWidth={1.8} />
          </div>
          <div className="flex-1">
            <div className="text-sm font-semibold text-fg">Versi</div>
            <div className="text-xs text-fg-muted">Celengin 0.1.0</div>
          </div>
        </div>
      </div>

      <button
        onClick={handleExport}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-brand px-5 py-4 text-sm font-semibold text-white transition-all hover:bg-brand-strong active:scale-[0.99]"
      >
        <Download className="h-4 w-4" />
        Unduh backup JSON
      </button>

      {status && <p className="mt-3 text-center text-xs text-fg-muted">{status}</p>}
    </div>
  );
}
