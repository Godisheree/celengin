"use client";

import { useState, useMemo } from "react";
import { TransactionList } from "@/components/transaction-list";
import { MonthFilter } from "@/components/month-filter";
import {
  CATEGORIES,
  formatRp,
  getCategory,
} from "@/lib/constants";
import type { Transaction } from "@/lib/types";
import { Search, X, Download } from "lucide-react";

interface TransaksiClientProps {
  transactions: Transaction[];
  selectedMonth?: string;
}

type FilterType = "all" | "income" | "expense";

export function TransaksiClient({ transactions, selectedMonth }: TransaksiClientProps) {
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<FilterType>("all");
  const [filterCategory, setFilterCategory] = useState("");

  const filtered = useMemo(() => {
    let result = [...transactions];

    // Filter by type
    if (filterType !== "all") {
      result = result.filter((t) => t.type === filterType);
    }

    // Filter by category
    if (filterCategory) {
      result = result.filter((t) => t.category === filterCategory);
    }

    // Filter by search
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (t) =>
          t.note?.toLowerCase().includes(q) ||
          getCategory(t.category).label.toLowerCase().includes(q)
      );
    }

    return result;
  }, [transactions, filterType, filterCategory, search]);

  // Stats
  const totalIncome = filtered
    .filter((t) => t.type === "income")
    .reduce((s, t) => s + t.amount, 0);
  const totalExpense = filtered
    .filter((t) => t.type === "expense")
    .reduce((s, t) => s + t.amount, 0);

  const categoriesForFilter = filterType === "income"
    ? CATEGORIES.filter((c) => c.kind === "income")
    : filterType === "expense"
      ? CATEGORIES.filter((c) => c.kind === "expense")
      : CATEGORIES;

  function handleEdit(t: Transaction) {
    window.dispatchEvent(new CustomEvent("edit-transaction", { detail: t }));
  }

  function handleExportCSV() {
    if (filtered.length === 0) return;

    // Header CSV
    const headers = ["Tanggal", "Tipe", "Kategori", "Jumlah (Rp)", "Catatan"];
    const rows = filtered.map((t) => [
      t.transaction_date,
      t.type === "income" ? "Pemasukan" : "Pengeluaran",
      getCategory(t.category).label,
      t.amount,
      t.note || "-",
    ]);

    // Tambahkan baris total di bawah
    rows.push([]);
    rows.push(["Total Pemasukan", "", "", totalIncome, ""]);
    rows.push(["Total Pengeluaran", "", "", totalExpense, ""]);
    rows.push(["Selisih", "", "", totalIncome - totalExpense, ""]);

    const csvContent =
      "\uFEFF" + // BOM untuk Excel agar mengenali UTF-8
      [headers, ...rows]
        .map((e) => e.map((val) => `"${String(val).replace(/"/g, '""')}"`).join(","))
        .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    
    const fileName = `Laporan_Transaksi_${selectedMonth || "Semua"}.csv`;
    link.setAttribute("download", fileName);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div className="px-[18px] py-4 lg:px-7 lg:py-6 lg:max-w-[900px]">
      {/* Header */}
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold tracking-tight">Transaksi</h1>
          <p className="text-xs text-fg-muted">{transactions.length} total transaksi</p>
        </div>
        {filtered.length > 0 && (
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-fg-soft hover:bg-surface-2 active:scale-95 transition-all duration-200"
          >
            <Download className="h-3.5 w-3.5" />
            Ekspor CSV
          </button>
        )}
      </div>

      {/* Month filter */}
      <div className="mb-4 lg:hidden">
        <MonthFilter basePath="/dashboard/transaksi" />
      </div>

      {/* Search & Filter */}
      <div className="mb-5 space-y-3 animate-fade-up">
        {/* Search bar */}
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari transaksi..."
            className="w-full rounded-xl border border-line bg-surface py-2.5 pl-10 pr-4 text-sm text-fg placeholder-fg-muted/60 transition-all focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-fg-muted hover:text-fg"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Filter chips */}
        <div className="flex flex-wrap gap-2">
          {/* Type filter */}
          {(["all", "income", "expense"] as FilterType[]).map((type) => (
            <button
              key={type}
              onClick={() => {
                setFilterType(type);
                setFilterCategory("");
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                filterType === type
                  ? "bg-fg text-white"
                  : "border border-line bg-surface text-fg-soft hover:bg-surface-2"
              }`}
            >
              {type === "all" ? "Semua" : type === "income" ? "Pemasukan" : "Pengeluaran"}
            </button>
          ))}

          {/* Separator */}
          <div className="h-6 w-px bg-line-soft" />

          {/* Category filter */}
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-fg-soft transition-colors focus:border-brand focus:outline-none"
          >
            <option value="">Semua Kategori</option>
            {categoriesForFilter.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>

          {/* Clear filters */}
          {(filterType !== "all" || filterCategory) && (
            <button
              onClick={() => {
                setFilterType("all");
                setFilterCategory("");
              }}
              className="flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium text-expense hover:bg-expense-soft"
            >
              <X className="h-3 w-3" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Stats summary */}
      <div className="mb-4 flex gap-4 text-xs">
        <span className="font-medium text-income">
          +Rp {formatRp(totalIncome)} masuk
        </span>
        <span className="font-medium text-expense">
          −Rp {formatRp(totalExpense)} keluar
        </span>
        <span className="ml-auto font-semibold text-fg">
          = Rp {formatRp(totalIncome - totalExpense)}
        </span>
      </div>

      {/* Transaction list */}
      <div className="rounded-2xl border border-line bg-surface px-[18px] py-3 animate-fade-in mobile-delay-1">
        <TransactionList transactions={filtered} onEdit={handleEdit} />
      </div>
    </div>
  );
}
