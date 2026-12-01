"use client";

import { useState } from "react";
import { deleteTransaction } from "@/lib/actions";
import {
  getCategory,
  formatRp,
  formatDateLabel,
  hueColor,
  hueColorSoft,
} from "@/lib/constants";
import type { Transaction } from "@/lib/types";
import { Trash2, Pencil, MoreHorizontal } from "lucide-react";

interface TransactionListProps {
  transactions: Transaction[];
  onEdit: (transaction: Transaction) => void;
}

export function TransactionList({ transactions, onEdit }: TransactionListProps) {
  if (transactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-surface-2">
          <span className="text-4xl opacity-40">📋</span>
        </div>
        <p className="mt-4 text-sm font-semibold text-fg-soft">
          Belum ada transaksi
        </p>
        <p className="mt-1 max-w-[200px] text-xs text-fg-muted">
          Tap tombol + untuk menambah transaksi pertamamu
        </p>
      </div>
    );
  }

  // Group transactions by date
  const grouped = transactions.reduce<Record<string, Transaction[]>>(
    (acc, t) => {
      const date = t.transaction_date;
      if (!acc[date]) acc[date] = [];
      acc[date].push(t);
      return acc;
    },
    {}
  );

  return (
    <div className="space-y-5">
      {Object.entries(grouped)
        .sort(([a], [b]) => b.localeCompare(a))
        .map(([date, txns]) => {
          const dayTotal = txns.reduce(
            (sum, t) =>
              sum + (t.type === "income" ? t.amount : -t.amount),
            0
          );
          return (
            <div key={date}>
              {/* Date header */}
              <div className="mb-1.5 flex items-center justify-between">
                <p className="text-[11px] font-medium text-fg-muted">
                  {formatDateLabel(date)}
                </p>
                <p
                  className={`text-[11px] font-medium ${
                    dayTotal >= 0 ? "text-income" : "text-expense"
                  }`}
                >
                  {dayTotal >= 0 ? "+" : ""}
                  Rp {formatRp(dayTotal)}
                </p>
              </div>

              {/* Transactions */}
              <div>
                {txns.map((t) => (
                  <TransactionRow key={t.id} transaction={t} onEdit={onEdit} />
                ))}
              </div>
            </div>
          );
        })}
    </div>
  );
}

function TransactionRow({
  transaction,
  onEdit,
}: {
  transaction: Transaction;
  onEdit: (t: Transaction) => void;
}) {
  const [showMenu, setShowMenu] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const isIncome = transaction.type === "income";
  const cat = getCategory(transaction.category);
  const Icon = cat.icon;

  async function handleDelete() {
    if (!confirm("Yakin hapus transaksi ini?")) return;
    setDeleting(true);
    try {
      await deleteTransaction(transaction.id);
    } catch {
      alert("Gagal menghapus transaksi");
    }
    setDeleting(false);
  }

  return (
    <div className="group relative flex items-center gap-3 border-b border-line-soft py-2.5 last:border-0">
      {/* Category icon */}
      <div
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
        style={{
          color: hueColor(cat.hue),
          background: hueColorSoft(cat.hue),
        }}
      >
        <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} />
      </div>

      {/* Info */}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{cat.label}</p>
        {transaction.note ? (
          <p className="mt-0.5 truncate text-xs text-fg-muted">
            {transaction.note}
          </p>
        ) : (
          <p className="mt-0.5 text-[11px] italic text-fg-muted/60">
            Tanpa catatan
          </p>
        )}
      </div>

      {/* Amount */}
      <div className="shrink-0 text-right">
        <p
          className="text-sm font-semibold tnum"
          style={{ color: isIncome ? "var(--income)" : "var(--expense)" }}
        >
          {isIncome ? "+" : "−"}Rp {formatRp(transaction.amount)}
        </p>
      </div>

      {/* Actions menu */}
      <div className="relative shrink-0">
        <button
          onClick={() => setShowMenu(!showMenu)}
          className="rounded-full p-1.5 text-fg-muted/50 lg:opacity-0 transition-all hover:bg-surface-2 hover:text-fg lg:group-hover:opacity-100"
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
        {showMenu && (
          <>
            <div
              className="fixed inset-0 z-[90]"
              onClick={() => setShowMenu(false)}
            />
            <div className="absolute right-0 top-10 z-[100] w-40 overflow-hidden rounded-2xl border border-line bg-surface shadow-xl">
              <button
                onClick={() => {
                  onEdit(transaction);
                  setShowMenu(false);
                }}
                className="flex w-full items-center gap-2.5 px-4 py-3 text-sm text-fg transition-colors hover:bg-surface-2"
              >
                <Pencil className="h-4 w-4" />
                Edit
              </button>
              <button
                onClick={() => {
                  handleDelete();
                  setShowMenu(false);
                }}
                disabled={deleting}
                className="flex w-full items-center gap-2.5 px-4 py-3 text-sm text-expense transition-colors hover:bg-expense-soft disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
                {deleting ? "Menghapus..." : "Hapus"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
