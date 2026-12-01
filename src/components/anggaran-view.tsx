"use client";

import { useMemo, useState } from "react";
import {
  CATEGORIES,
  formatRp,
  HUE_COLORS,
} from "@/lib/constants";
import type { Transaction, Budget } from "@/lib/types";
import { MonthFilter } from "@/components/month-filter";
import { upsertBudget, deleteBudget } from "@/lib/actions";
import {
  Target,
  AlertTriangle,
  CheckCircle2,
  Plus,
  Pencil,
  Trash2,
  X,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

interface AnggaranClientProps {
  transactions: Transaction[];
  budgets: Budget[];
  currentMonth: string;
}

export function AnggaranClient({
  transactions,
  budgets,
  currentMonth,
}: AnggaranClientProps) {
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [editAmount, setEditAmount] = useState("");
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [saving, setSaving] = useState(false);

  const monthLabel = useMemo(() => {
    const [y, m] = currentMonth.split("-").map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString("id-ID", {
      month: "long",
      year: "numeric",
    });
  }, [currentMonth]);

  // Budget map: category -> budget amount
  const budgetMap = useMemo(() => {
    const map = new Map<string, { id: string; amount: number }>();
    budgets.forEach((b) => {
      map.set(b.category, { id: b.id, amount: b.amount });
    });
    return map;
  }, [budgets]);

  // Spending per expense category this month
  const spendingByCategory = useMemo(() => {
    const map = new Map<string, number>();
    transactions
      .filter((t) => t.type === "expense")
      .forEach((t) => {
        map.set(t.category, (map.get(t.category) ?? 0) + t.amount);
      });

    const expenseCats = CATEGORIES.filter((c) => c.kind === "expense");

    return expenseCats.map((cat) => ({
      id: cat.id,
      label: cat.label,
      hue: cat.hue,
      spent: map.get(cat.id) ?? 0,
      budget: budgetMap.get(cat.id)?.amount ?? 0,
      budgetId: budgetMap.get(cat.id)?.id ?? null,
      hasBudget: budgetMap.has(cat.id),
    }));
  }, [transactions, budgetMap]);

  // Totals
  const totalSpent = spendingByCategory.reduce((s, c) => s + c.spent, 0);
  const totalBudget = spendingByCategory.reduce((s, c) => s + c.budget, 0);
  const totalIncome = transactions
    .filter((t) => t.type === "income")
    .reduce((s, t) => s + t.amount, 0);

  // Categories with budget or spending
  const activeCategories = spendingByCategory.filter(
    (c) => c.hasBudget || c.spent > 0
  );
  const inactiveCategories = spendingByCategory.filter(
    (c) => !c.hasBudget && c.spent === 0
  );

  // Alert categories (>= 80% budget used)
  const warningCategories = spendingByCategory.filter(
    (c) => c.hasBudget && c.budget > 0 && (c.spent / c.budget) >= 0.8
  );

  // Overall progress
  const overallPct =
    totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0;

  async function handleSaveBudget(categoryId: string) {
    const amount = parseInt(editAmount.replace(/\D/g, ""));
    if (!amount || amount <= 0) return;
    setSaving(true);
    try {
      await upsertBudget(categoryId, currentMonth, amount);
    } catch {
      alert("Gagal menyimpan budget");
    }
    setSaving(false);
    setEditingCategory(null);
    setEditAmount("");
  }

  async function handleDeleteBudget(budgetId: string) {
    if (!confirm("Hapus budget kategori ini?")) return;
    try {
      await deleteBudget(budgetId);
    } catch {
      alert("Gagal menghapus budget");
    }
  }

  function formatRupiahInput(value: string): string {
    const digits = value.replace(/\D/g, "");
    if (!digits) return "";
    return parseInt(digits).toLocaleString("id-ID");
  }

  function parseRupiahInput(value: string): number {
    return parseInt(value.replace(/\D/g, "")) || 0;
  }

  const displayCategories = showAllCategories
    ? activeCategories
    : activeCategories.slice(0, 5);

  return (
    <div className="px-[18px] py-4 lg:px-7 lg:py-6 lg:max-w-[900px]">
      {/* Month filter */}
      <div className="mb-4 lg:hidden">
        <MonthFilter basePath="/dashboard/anggaran" />
      </div>

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-lg font-bold tracking-tight">Anggaran</h1>
        <p className="text-xs text-fg-muted">{monthLabel}</p>
      </div>

      {/* Warnings */}
      {warningCategories.length > 0 && (
        <div className="mb-4 rounded-2xl border border-yellow-500/30 bg-yellow-500/10 p-4">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="h-4 w-4 text-yellow-600" />
            <span className="text-xs font-semibold text-fg">
              Peringatan Budget
            </span>
          </div>
          <div className="space-y-1">
            {warningCategories.map((cat) => {
              const pct = Math.round((cat.spent / cat.budget) * 100);
              return (
                <p key={cat.id} className="text-xs text-fg-soft">
                  <span className="font-medium">{cat.label}</span> —{" "}
                  {pct >= 100
                    ? `Melebihi budget! (Rp ${formatRp(cat.spent)} / Rp ${formatRp(cat.budget)})`
                    : `${pct}% terpakai (Rp ${formatRp(cat.spent)} / Rp ${formatRp(cat.budget)})`}
                </p>
              );
            })}
          </div>
        </div>
      )}

      {/* Overview card */}
      <div className="mb-5 rounded-2xl bg-surface-accent p-5 text-white animate-fade-up">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-dark-fg-soft" />
            <span className="text-xs font-medium tracking-wider text-dark-fg-soft">
              TOTAL ANGGARAN
            </span>
          </div>
          {totalBudget === 0 ? (
            <span className="text-[11px] text-dark-fg-muted">Belum ada budget</span>
          ) : overallPct >= 100 ? (
            <AlertTriangle className="h-4 w-4 text-yellow-400" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-green-400" />
          )}
        </div>
        {totalBudget > 0 ? (
          <>
            <div className="my-3 text-[28px] font-bold tracking-tight tnum lg:text-[32px]">
              Rp {formatRp(Math.max(totalBudget - totalSpent, 0))}
            </div>
            <div className="text-xs text-dark-fg-muted">
              sisa dari total budget Rp {formatRp(totalBudget)}
            </div>
            <div className="mt-3">
              <div className="h-2 overflow-hidden rounded-full bg-surface-accent-2">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${
                    overallPct >= 100
                      ? "bg-red-400"
                      : overallPct >= 75
                        ? "bg-yellow-400"
                        : "bg-brand"
                  }`}
                  style={{ width: `${Math.min(overallPct, 100)}%` }}
                />
              </div>
              <div className="mt-1.5 flex justify-between text-[11px] text-dark-fg-muted">
                <span>
                  Rp {formatRp(totalSpent)} terpakai ({overallPct}%)
                </span>
                <span>Rp {formatRp(totalBudget)}</span>
              </div>
            </div>
          </>
        ) : (
          <div className="my-3">
            <p className="text-sm text-dark-fg-muted">
              Set budget per kategori untuk melacak pengeluaranmu.
            </p>
            <p className="mt-1 text-xs text-dark-fg-muted/70">
              Tekan ikon + di kategori bawah untuk mulai.
            </p>
          </div>
        )}
      </div>

      {/* Quick stats */}
      <div className="mb-5 grid grid-cols-3 gap-3 animate-fade-up mobile-delay-1">
        <QuickStat label="Pemasukan" value={totalIncome} color="var(--income)" />
        <QuickStat label="Pengeluaran" value={totalSpent} color="var(--expense)" />
        <QuickStat
          label="Selisih"
          value={totalIncome - totalSpent}
          color={totalIncome - totalSpent >= 0 ? "var(--income)" : "var(--expense)"}
        />
      </div>

      {/* Category breakdown with budget */}
      <div className="rounded-2xl border border-line bg-surface p-5 animate-fade-in mobile-delay-2">
        <div className="mb-4 flex items-center gap-2">
          <Target className="h-4 w-4 text-fg-soft" />
          <h2 className="text-sm font-semibold tracking-tight">
            Anggaran per Kategori
          </h2>
        </div>

        {activeCategories.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm text-fg-muted">
              Belum ada budget atau pengeluaran bulan ini
            </p>
            <p className="mt-1 text-xs text-fg-muted">
              Set budget untuk mulai melacak pengeluaranmu
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {displayCategories.map((cat) => {
              const pct =
                cat.budget > 0 ? Math.round((cat.spent / cat.budget) * 100) : 0;
              const isEditing = editingCategory === cat.id;
              const isOver = cat.budget > 0 && cat.spent > cat.budget;

              return (
                <div key={cat.id} className="rounded-xl">
                  {/* Category header */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-[3px]"
                        style={{ background: HUE_COLORS[cat.hue] }}
                      />
                      <span className="text-[13px] font-medium">{cat.label}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {!isEditing && (
                        <>
                          <button
                            onClick={() => {
                              setEditingCategory(cat.id);
                              setEditAmount(
                                cat.budget > 0
                                  ? cat.budget.toString()
                                  : ""
                              );
                            }}
                            className="rounded-full p-1 text-fg-muted/50 transition-all hover:bg-surface-2 hover:text-fg"
                          >
                            {cat.hasBudget ? (
                              <Pencil className="h-3.5 w-3.5" />
                            ) : (
                              <Plus className="h-3.5 w-3.5" />
                            )}
                          </button>
                          {cat.budgetId && (
                            <button
                              onClick={() => handleDeleteBudget(cat.budgetId!)}
                              className="rounded-full p-1 text-fg-muted/50 transition-all hover:bg-expense-soft hover:text-expense"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  {/* Budget input (editing mode) */}
                  {isEditing && (
                    <div className="mt-2 flex items-center gap-2">
                      <span className="text-xs text-fg-muted">Rp</span>
                      <input
                        inputMode="numeric"
                        value={formatRupiahInput(editAmount)}
                        onChange={(e) => setEditAmount(e.target.value)}
                        placeholder="0"
                        autoFocus
                        className="flex-1 rounded-xl border border-line bg-surface-2 px-3 py-2 text-sm font-semibold tnum focus:border-brand focus:outline-none"
                      />
                      <button
                        onClick={() => handleSaveBudget(cat.id)}
                        disabled={saving || parseRupiahInput(editAmount) === 0}
                        className="rounded-xl bg-brand px-3 py-2 text-xs font-semibold text-white disabled:opacity-40"
                      >
                        {saving ? "..." : "Simpan"}
                      </button>
                      <button
                        onClick={() => {
                          setEditingCategory(null);
                          setEditAmount("");
                        }}
                        className="rounded-xl p-2 text-fg-muted hover:bg-surface-2"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  )}

                  {/* Budget progress */}
                  {cat.hasBudget && !isEditing && (
                    <>
                      <div className="mt-1.5 flex items-baseline justify-between">
                        <span className="text-[11px] text-fg-muted">
                          Rp {formatRp(cat.spent)}{" "}
                          <span className={isOver ? "text-expense font-medium" : ""}>
                            / Rp {formatRp(cat.budget)}
                          </span>
                        </span>
                        <span
                          className={`text-[11px] font-semibold ${
                            isOver
                              ? "text-expense"
                              : pct >= 80
                                ? "text-yellow-600"
                                : "text-fg-muted"
                          }`}
                        >
                          {pct}%
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2">
                        <div
                          className={`h-full rounded-full transition-all duration-700 ${
                            isOver
                              ? "bg-expense"
                              : pct >= 80
                                ? "bg-yellow-500"
                                : ""
                          }`}
                          style={{
                            width: `${Math.min(pct, 100)}%`,
                            background:
                              !isOver && pct < 80
                                ? HUE_COLORS[cat.hue]
                                : undefined,
                          }}
                        />
                      </div>
                      {isOver && (
                        <p className="mt-1 text-[11px] font-medium text-expense">
                          Melebihi budget Rp {formatRp(cat.spent - cat.budget)}
                        </p>
                      )}
                    </>
                  )}

                  {/* No budget set, just show spending */}
                  {!cat.hasBudget && !isEditing && cat.spent > 0 && (
                    <p className="mt-1 text-[11px] text-fg-muted">
                      Rp {formatRp(cat.spent)} terpakai —{" "}
                      <button
                        onClick={() => {
                          setEditingCategory(cat.id);
                          setEditAmount("");
                        }}
                        className="font-medium text-brand hover:underline"
                      >
                        set budget
                      </button>
                    </p>
                  )}
                </div>
              );
            })}

            {/* Show more/less */}
            {activeCategories.length > 5 && (
              <button
                onClick={() => setShowAllCategories(!showAllCategories)}
                className="flex items-center justify-center gap-1 rounded-xl border border-line-soft py-2 text-xs font-medium text-fg-muted hover:bg-surface-2"
              >
                {showAllCategories ? (
                  <>
                    <ChevronUp className="h-3.5 w-3.5" />
                    Sembunyikan
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3.5 w-3.5" />
                    Lihat semua ({activeCategories.length - 5} lainnya)
                  </>
                )}
              </button>
            )}
          </div>
        )}

        {/* Inactive categories — tap to set budget */}
        {inactiveCategories.length > 0 && (
          <div className="mt-5 border-t border-line-soft pt-4">
            <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-fg-muted">
              Belum ada budget/pengeluaran
            </p>
            <div className="flex flex-wrap gap-2">
              {inactiveCategories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => {
                    setEditingCategory(cat.id);
                    setEditAmount("");
                  }}
                  className="flex items-center gap-1 rounded-full border border-line-soft bg-surface-2 px-2.5 py-1 text-[11px] text-fg-muted transition-all hover:border-brand hover:text-brand"
                >
                  <Plus className="h-3 w-3" />
                  {cat.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Tips */}
      <div className="mt-5 rounded-2xl border border-brand/20 bg-brand-soft p-4">
        <p className="text-xs font-medium text-brand">
          💡 Tip: Atur pengeluaran supaya tidak melebihi 80% pemasukan agar bisa menabung.
        </p>
      </div>
    </div>
  );
}

function QuickStat({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className="rounded-xl border border-line bg-surface p-3 text-center">
      <p className="text-[10px] font-medium uppercase tracking-wider text-fg-muted">
        {label}
      </p>
      <p className="mt-1 text-sm font-bold tnum lg:text-base" style={{ color }}>
        Rp {formatRp(value)}
      </p>
    </div>
  );
}
