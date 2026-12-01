import { formatRp } from "@/lib/constants";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";

interface SummaryCardsProps {
  totalIncome: number;
  totalExpense: number;
  onTypeClick?: (type: "income" | "expense") => void;
}

export function SummaryCards({ totalIncome, totalExpense, onTypeClick }: SummaryCardsProps) {
  const balance = totalIncome - totalExpense;
  const isDeficit = balance < 0;
  // Budget = totalIncome (or 0 if no income)
  const budget = totalIncome > 0 ? totalIncome : 0;
  const usedPct = budget > 0 ? Math.round((totalExpense / budget) * 100) : 0;
  const overBudget = totalExpense > budget && budget > 0;
  const deficitAmount = isDeficit ? Math.abs(balance) : 0;

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-[1.2fr_1fr_1fr] lg:gap-4">
      {/* Saldo Card */}
      <div className={`col-span-2 flex flex-col justify-between rounded-2xl p-5 lg:col-span-1 animate-fade-up ${isDeficit ? "bg-expense text-white" : "bg-surface-accent text-white"}`}>
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium tracking-[0.08em] text-dark-fg-soft">
            {isDeficit ? "DEFISIT" : "SELISIH"}
          </span>
          <span className="rounded-full bg-surface-accent-2 px-2.5 py-1 text-[11px] text-dark-fg-muted">
            {new Date().toLocaleDateString("id-ID", {
              month: "long",
              year: "numeric",
            })}
          </span>
        </div>
        <div className={`my-3 text-[30px] font-bold tracking-tight tnum lg:my-4 lg:text-[32px] ${isDeficit ? "text-white" : ""}`}>
          Rp {formatRp(balance)}
        </div>
        <div>
          {budget > 0 ? (
            <>
              <div className="h-1.5 overflow-hidden rounded-full bg-surface-accent-2">
                <div
                  className={`h-full rounded-full transition-all ${overBudget ? "bg-expense" : "bg-brand"}`}
                  style={{ width: `${Math.min(usedPct, 100)}%` }}
                />
              </div>
              <div className="mt-2 flex justify-between text-[11px] text-dark-fg-muted">
                <span>
                  {overBudget
                    ? `${usedPct}% — melebihi pemasukan`
                    : `${usedPct}% dari pemasukan terpakai`}
                </span>
                <span>dari Rp {formatRp(budget)}</span>
              </div>
            </>
          ) : (
            <>
              <div className="h-1.5 overflow-hidden rounded-full bg-surface-accent-2">
                <div className="h-full w-full rounded-full bg-expense" />
              </div>
              <div className="mt-2 text-[11px] text-dark-fg-muted">
                <span>Tidak ada pemasukan — defisit Rp {formatRp(deficitAmount)}</span>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="animate-fade-up mobile-delay-1">
        <StatCard type="income" amount={totalIncome} onClick={() => onTypeClick?.("income")} />
      </div>
      <div className="animate-fade-up mobile-delay-2">
        <StatCard type="expense" amount={totalExpense} onClick={() => onTypeClick?.("expense")} />
      </div>
    </div>
  );
}

function StatCard({
  type,
  amount,
  onClick,
}: {
  type: "income" | "expense";
  amount: number;
  onClick?: () => void;
}) {
  const isIncome = type === "income";
  const Icon = isIncome ? ArrowUpRight : ArrowDownRight;
  const color = isIncome ? "var(--income)" : "var(--expense)";
  const soft = isIncome ? "var(--income-soft)" : "var(--expense-soft)";

  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-full cursor-pointer flex-col justify-between rounded-2xl border border-line bg-surface p-3.5 text-left transition-all duration-200 hover:scale-[1.02] hover:shadow-lg active:scale-[0.97] lg:p-[18px]"
    >
      <div className="mb-2.5 flex items-center gap-2">
        <div
          className="flex h-7 w-7 items-center justify-center rounded-lg transition-transform duration-200 group-hover:scale-110"
          style={{ background: soft }}
        >
          <Icon className="h-[15px] w-[15px]" strokeWidth={2} style={{ color }} />
        </div>
        <span className="text-[11px] font-medium tracking-[0.04em] text-fg-muted">
          {isIncome ? "PEMASUKAN" : "PENGELUARAN"}
        </span>
      </div>
      <div className="text-lg font-bold tracking-tight tnum lg:text-[23px]" style={{ color }}>
        Rp {formatRp(amount)}
      </div>
    </button>
  );
}
