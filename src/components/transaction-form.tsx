"use client";

import { useState, useEffect } from "react";
import { addTransaction, updateTransaction } from "@/lib/actions";
import { FORM_CATEGORIES } from "@/lib/constants";
import type { Transaction } from "@/lib/types";
import { X, Check } from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface TransactionFormProps {
  transaction?: Transaction | null;
  onClose: () => void;
  onSuccess?: () => void;
  onShowToast?: () => void;
}

function formatRupiah(num: number): string {
  if (!num) return "";
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export function TransactionForm({ transaction, onClose, onSuccess, onShowToast }: TransactionFormProps) {
  const [type, setType] = useState<"income" | "expense">(
    transaction?.type || "expense"
  );
  const [rawAmount, setRawAmount] = useState(
    transaction?.amount?.toString() || ""
  );
  const [category, setCategory] = useState(transaction?.category || "");
  const [note, setNote] = useState(transaction?.note || "");
  const [date, setDate] = useState(
    transaction?.transaction_date || new Date().toISOString().split("T")[0]
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Listen for pre-selected type from dashboard cards
  useEffect(() => {
    function handleTypeSelect(e: Event) {
      const type = (e as CustomEvent).detail as "income" | "expense";
      setType(type);
      setCategory("");
    }
    window.addEventListener("open-form-type", handleTypeSelect);
    return () => window.removeEventListener("open-form-type", handleTypeSelect);
  }, []);

  const categories = FORM_CATEGORIES[type];
  const displayAmount = rawAmount ? formatRupiah(parseInt(rawAmount)) : "";

  function handleAmountChange(value: string) {
    const digits = value.replace(/\D/g, "");
    if (digits === "") {
      setRawAmount("");
      return;
    }
    setRawAmount(String(parseInt(digits)));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const amount = parseInt(rawAmount);
    if (!rawAmount || isNaN(amount) || amount <= 0) {
      setError("Jumlah harus lebih dari 0");
      setLoading(false);
      return;
    }

    const data = {
      type,
      amount,
      category,
      note: note || null,
      transaction_date: date,
    };

    try {
      if (transaction?.id) {
        await updateTransaction(transaction.id, data);
      } else {
        await addTransaction(data);
      }
      onShowToast?.();
      onSuccess?.();
      setRawAmount("");
      setCategory("");
      setNote("");
      setDate(new Date().toISOString().split("T")[0]);
      setType("expense");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan transaksi");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 sm:items-center">
      <div className="animate-slide-up relative w-full max-w-md max-h-[92vh] overflow-y-auto rounded-t-3xl bg-surface shadow-2xl sm:m-4 sm:rounded-3xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between bg-surface px-6 pt-6 pb-4">
          <div>
            <h2 className="text-xl font-bold text-fg">
              {transaction ? "Edit Transaksi" : "Transaksi Baru"}
            </h2>
            <p className="mt-0.5 text-xs text-fg-muted">
              {new Date().toLocaleDateString("id-ID", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-2 text-fg-muted transition-all hover:bg-surface-2 hover:text-fg active:scale-90"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 px-6 pb-8">
          {/* Type Toggle */}
          <div className="flex rounded-2xl bg-surface-2 p-1.5">
            <button
              type="button"
              onClick={() => {
                setType("expense");
                setCategory("");
              }}
              className={`flex-1 rounded-xl py-3 text-sm font-semibold transition-all duration-300 ${
                type === "expense"
                  ? "bg-expense text-white shadow-md"
                  : "text-fg-soft hover:text-fg"
              }`}
            >
              Pengeluaran
            </button>
            <button
              type="button"
              onClick={() => {
                setType("income");
                setCategory("");
              }}
              className={`flex-1 rounded-xl py-3 text-sm font-semibold transition-all duration-300 ${
                type === "income"
                  ? "bg-income text-white shadow-md"
                  : "text-fg-soft hover:text-fg"
              }`}
            >
              Pemasukan
            </button>
          </div>

          {/* Amount Display */}
          <div
            className={`rounded-2xl p-5 text-center transition-all duration-300 ${
              type === "expense"
                ? "border border-line bg-expense-soft"
                : "border border-line bg-income-soft"
            }`}
          >
            <span className="text-xs font-medium uppercase tracking-wider text-fg-muted">
              Jumlah Rupiah
            </span>
            <div className="mt-2 flex items-center justify-center gap-2">
              <span
                className={`text-xl font-bold ${
                  type === "expense" ? "text-expense" : "text-income"
                }`}
              >
                Rp
              </span>
              <input
                inputMode="numeric"
                value={displayAmount}
                onChange={(e) => handleAmountChange(e.target.value)}
                placeholder="0"
                autoFocus
                className={`w-full bg-transparent text-center text-3xl font-bold tracking-wide placeholder-fg-muted/30 focus:outline-none sm:text-4xl ${
                  type === "expense" ? "text-expense" : "text-income"
                }`}
                style={{ letterSpacing: "0.02em" }}
              />
            </div>
            {rawAmount && parseInt(rawAmount) >= 1000 && (
              <p className="mt-2 text-xs text-fg-muted">
                ({parseInt(rawAmount).toLocaleString("id-ID")} rupiah)
              </p>
            )}
          </div>

          {/* Category */}
          <div>
            <label className="mb-2.5 block text-sm font-semibold text-fg">
              Kategori
            </label>
            <div className="grid grid-cols-3 gap-2">
              {categories.map((cat: { value: string; label: string; icon: LucideIcon }) => {
                const isActive = category === cat.value;
                const Icon = cat.icon;
                return (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => setCategory(cat.value)}
                    className={`relative flex flex-col items-center gap-1.5 rounded-2xl px-2 py-3 text-xs font-medium transition-all duration-200 active:scale-95 ${
                      isActive
                        ? type === "income"
                          ? "bg-income text-white shadow-md"
                          : "bg-expense text-white shadow-md"
                        : "bg-surface-2 text-fg-soft hover:bg-line-soft border border-transparent hover:border-line"
                    }`}
                  >
                    <Icon className="h-5 w-5" strokeWidth={1.8} />
                    <span className="text-center text-[11px] leading-tight line-clamp-2">
                      {cat.label}
                    </span>
                    {isActive && (
                      <span className="absolute top-1 right-1">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date */}
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-fg">
              Tanggal
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="w-full rounded-2xl border border-line bg-surface px-4 py-3 text-sm text-fg transition-all focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
            {date && (
              <p className="mt-1.5 text-xs text-fg-muted">
                {new Date(date).toLocaleDateString("id-ID", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </p>
            )}
          </div>

          {/* Note */}
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-fg">
              Catatan{" "}
              <span className="font-normal text-fg-muted">(opsional)</span>
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contoh: makan siang bareng temen"
              className="w-full rounded-2xl border border-line bg-surface px-4 py-3 text-sm text-fg placeholder-fg-muted/60 transition-all focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
          </div>

          {/* Error */}
          {error && (
            <div className="rounded-xl border border-expense/20 bg-expense-soft px-4 py-3 text-sm text-expense">
              {error}
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading || !rawAmount || !category}
            className={`w-full rounded-2xl py-4 text-sm font-bold text-white transition-all duration-300 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none ${
              type === "expense"
                ? "bg-expense hover:bg-expense/90"
                : "bg-income hover:bg-income/90"
            }`}
          >
            {loading
              ? "Menyimpan..."
              : transaction
                ? "Simpan Perubahan"
                : "Tambah Transaksi"}
          </button>
        </form>
      </div>
    </div>
  );
}
