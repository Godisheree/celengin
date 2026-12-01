"use client";

import { useMemo } from "react";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import {
  getCategory,
  formatRp,
  HUE_COLORS,
} from "@/lib/constants";
import type { Transaction } from "@/lib/types";
import { MonthFilter } from "@/components/month-filter";
import {
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  BarChart3,
  Download,
} from "lucide-react";

interface LaporanClientProps {
  transactions: Transaction[];
  selectedMonth?: string;
}

export function LaporanClient({ transactions, selectedMonth }: LaporanClientProps) {
  const stats = useMemo(() => {
    const totalIncome = transactions
      .filter((t) => t.type === "income")
      .reduce((s, t) => s + t.amount, 0);
    const totalExpense = transactions
      .filter((t) => t.type === "expense")
      .reduce((s, t) => s + t.amount, 0);
    return { totalIncome, totalExpense, balance: totalIncome - totalExpense };
  }, [transactions]);

  // Expense by category
  const expenseByCat = useMemo(() => {
    const map = new Map<string, number>();
    transactions
      .filter((t) => t.type === "expense")
      .forEach((t) => {
        map.set(t.category, (map.get(t.category) ?? 0) + t.amount);
      });
    return Array.from(map.entries())
      .map(([id, value]) => {
        const cat = getCategory(id);
        return { id, name: cat.label, value, hue: cat.hue };
      })
      .sort((a, b) => b.value - a.value);
  }, [transactions]);

  // Weekly trend for selected month
  const weeklyTrend = useMemo(() => {
    if (!selectedMonth) {
      const now = new Date();
      selectedMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    }
    const [year, monthNum] = selectedMonth.split("-").map(Number);
    const lastDay = new Date(year, monthNum, 0).getDate();

    const weeks: { key: string; label: string; income: number; expense: number }[] = [];
    let weekStart = 1;
    let weekNum = 1;

    while (weekStart <= lastDay) {
      const weekEnd = Math.min(weekStart + 6, lastDay);
      weeks.push({
        key: `${weekStart}-${weekEnd}`,
        label: `${weekStart}-${weekEnd}`,
        income: 0,
        expense: 0,
      });
      weekStart = weekEnd + 1;
      weekNum++;
    }

    transactions.forEach((t) => {
      const day = parseInt(t.transaction_date.split("-")[2]);
      const week = weeks.find((w) => {
        const [start, end] = w.key.split("-").map(Number);
        return day >= start && day <= end;
      });
      if (week) {
        if (t.type === "income") week.income += t.amount;
        else week.expense += t.amount;
      }
    });

    return weeks;
  }, [transactions, selectedMonth]);

  // Top spending categories
  const topCategories = expenseByCat.slice(0, 5);

  const hasData = transactions.length > 0;

  function handleExportCSV() {
    if (transactions.length === 0) return;

    // Header CSV
    const headers = ["Tanggal", "Tipe", "Kategori", "Jumlah (Rp)", "Catatan"];
    const rows = transactions.map((t) => [
      t.transaction_date,
      t.type === "income" ? "Pemasukan" : "Pengeluaran",
      getCategory(t.category).label,
      t.amount,
      t.note || "-",
    ]);

    // Tambahkan baris total di bawah
    rows.push([]);
    rows.push(["Total Pemasukan", "", "", stats.totalIncome, ""]);
    rows.push(["Total Pengeluaran", "", "", stats.totalExpense, ""]);
    rows.push(["Selisih", "", "", stats.balance, ""]);

    const csvContent =
      "\uFEFF" + // BOM untuk Excel agar mengenali UTF-8
      [headers, ...rows]
        .map((e) => e.map((val) => `"${String(val).replace(/"/g, '""')}"`).join(","))
        .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    
    const fileName = `Laporan_Keuangan_${selectedMonth || "Semua"}.csv`;
    link.setAttribute("download", fileName);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div className="px-[18px] py-4 lg:px-7 lg:py-6 lg:max-w-[1120px]">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold tracking-tight">Laporan</h1>
          <p className="text-xs text-fg-muted">
            Analisa pemasukan & pengeluaran kamu
          </p>
        </div>
        {hasData && (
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
        <MonthFilter basePath="/dashboard/laporan" />
      </div>

      {!hasData ? (
        <div className="flex min-h-[40vh] flex-col items-center justify-center text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-surface-2">
            <BarChart3 className="h-8 w-8 text-fg-muted/50" strokeWidth={1.5} />
          </div>
          <p className="text-sm font-semibold text-fg-soft">
            Belum ada data transaksi
          </p>
          <p className="mt-1 text-xs text-fg-muted">
            Tambahkan transaksi untuk melihat laporan
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Summary cards */}
          <div className="grid grid-cols-3 gap-3">
            <div className="animate-fade-up">
              <SummaryCard
                label="Total Pemasukan"
                value={stats.totalIncome}
                icon={ArrowUpRight}
                color="var(--income)"
                softColor="var(--income-soft)"
              />
            </div>
            <div className="animate-fade-up mobile-delay-1">
              <SummaryCard
                label="Total Pengeluaran"
                value={stats.totalExpense}
                icon={ArrowDownRight}
                color="var(--expense)"
                softColor="var(--expense-soft)"
              />
            </div>
            <div className="animate-fade-up mobile-delay-2">
              <SummaryCard
                label="Selisih"
                value={stats.balance}
                icon={stats.balance >= 0 ? TrendingUp : TrendingDown}
                color={stats.balance >= 0 ? "var(--income)" : "var(--expense)"}
                softColor={stats.balance >= 0 ? "var(--income-soft)" : "var(--expense-soft)"}
              />
            </div>
          </div>

          {/* Charts row */}
          <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
            {/* Pie chart - expense by category */}
            <div className="rounded-2xl border border-line bg-surface p-5 animate-fade-in mobile-delay-1">
              <h2 className="mb-4 text-sm font-semibold tracking-tight">
                Pengeluaran per Kategori
              </h2>
              {expenseByCat.length > 0 ? (
                <>
                  <div className="flex justify-center">
                    <div className="relative" style={{ width: 180, height: 180 }}>
                      <ResponsiveContainer width={180} height={180}>
                        <PieChart>
                          <Pie
                            data={expenseByCat}
                            dataKey="value"
                            innerRadius={52}
                            outerRadius={80}
                            paddingAngle={2}
                            stroke="none"
                            startAngle={90}
                            endAngle={-270}
                          >
                            {expenseByCat.map((d) => (
                              <Cell key={d.id} fill={HUE_COLORS[d.hue]} />
                            ))}
                          </Pie>
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-[10px] text-fg-muted">Total</span>
                        <span className="text-[14px] font-bold tnum">
                          Rp {formatRp(stats.totalExpense)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-col gap-2">
                    {expenseByCat.map((d) => (
                      <div key={d.id} className="flex items-center gap-2.5">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-[3px]"
                          style={{ background: HUE_COLORS[d.hue] }}
                        />
                        <span className="flex-1 truncate text-[13px]">
                          {d.name}
                        </span>
                        <span className="text-[13px] font-semibold text-fg-soft tnum">
                          {Math.round((d.value / stats.totalExpense) * 100)}%
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p className="py-8 text-center text-sm text-fg-muted">
                  Belum ada pengeluaran
                </p>
              )}
            </div>

            {/* Bar chart - monthly trend */}
            <div className="rounded-2xl border border-line bg-surface p-5 animate-fade-in mobile-delay-2">
              <h2 className="mb-4 text-sm font-semibold tracking-tight">
                Tren Mingguan
              </h2>
              <div className="h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={weeklyTrend}
                    margin={{ top: 5, right: 5, left: -20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-soft)" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: "#8b938d" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: "#8b938d" }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v: number) =>
                        v >= 1000 ? `${Math.round(v / 1000)}k` : String(v)
                      }
                    />
                    <Tooltip
                      content={({ active, payload, label }) => {
                        if (!active || !payload?.length) return null;
                        return (
                          <div className="rounded-xl border border-line bg-surface px-3 py-2 text-xs shadow-lg">
                            <p className="mb-1 font-semibold">{label}</p>
                            {payload.map((p) => (
                              <p
                                key={p.dataKey as string}
                                style={{ color: p.color }}
                              >
                                {p.dataKey === "income" ? "Masuk" : "Keluar"}:
                                Rp {formatRp(p.value as number)}
                              </p>
                            ))}
                          </div>
                        );
                      }}
                    />
                    <Bar
                      dataKey="income"
                      fill="var(--income)"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={28}
                    />
                    <Bar
                      dataKey="expense"
                      fill="var(--expense)"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={28}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              {/* Legend */}
              <div className="mt-3 flex justify-center gap-5">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-[3px] bg-income" />
                  <span className="text-[11px] text-fg-muted">Pemasukan</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-[3px] bg-expense" />
                  <span className="text-[11px] text-fg-muted">Pengeluaran</span>
                </div>
              </div>
            </div>
          </div>

          {/* Top categories */}
          {topCategories.length > 0 && (
            <div className="rounded-2xl border border-line bg-surface p-5 animate-fade-in mobile-delay-2">
              <h2 className="mb-4 text-sm font-semibold tracking-tight">
                Top 5 Pengeluaran
              </h2>
              <div className="flex flex-col gap-3">
                {topCategories.map((d, i) => {
                  const pct = Math.round(
                    (d.value / stats.totalExpense) * 100
                  );
                  return (
                    <div key={d.id} className="flex items-center gap-3">
                      <span className="w-5 text-center text-xs font-bold text-fg-muted">
                        {i + 1}
                      </span>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[13px] font-medium">
                            {d.name}
                          </span>
                          <span className="text-[13px] font-semibold text-fg-soft tnum">
                            Rp {formatRp(d.value)}
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-2">
                          <div
                            className="h-full rounded-full transition-all duration-700"
                            style={{
                              width: `${pct}%`,
                              background: HUE_COLORS[d.hue],
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function SummaryCard({
  label,
  value,
  icon: Icon,
  color,
  softColor,
}: {
  label: string;
  value: number;
  icon: typeof TrendingUp;
  color: string;
  softColor: string;
}) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <div className="mb-2 flex items-center gap-2">
        <div
          className="flex h-7 w-7 items-center justify-center rounded-lg"
          style={{ background: softColor }}
        >
          <Icon className="h-[14px] w-[14px]" strokeWidth={2} style={{ color }} />
        </div>
        <span className="text-[10px] font-medium uppercase tracking-wider text-fg-muted">
          {label}
        </span>
      </div>
      <div
        className="text-lg font-bold tracking-tight tnum lg:text-xl"
        style={{ color }}
      >
        {value < 0 ? "−" : ""}Rp {formatRp(value)}
      </div>
    </div>
  );
}
