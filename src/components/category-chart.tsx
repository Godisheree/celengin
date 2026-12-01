"use client";

import { useMemo } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { getCategory, formatRp, HUE_COLORS } from "@/lib/constants";
import type { Transaction } from "@/lib/types";

interface CategoryChartProps {
  transactions: Transaction[];
  totalExpense: number;
  className?: string;
}

export function CategoryChart({ transactions, totalExpense, className = "" }: CategoryChartProps) {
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

  if (expenseByCat.length === 0) {
    return (
      <div className={`hidden rounded-2xl border border-line bg-surface p-[18px] lg:flex lg:flex-col lg:items-center lg:justify-center ${className}`}>
        <p className="text-sm text-fg-muted">Belum ada pengeluaran</p>
      </div>
    );
  }

  return (
    <div className={`hidden rounded-2xl border border-line bg-surface p-[18px] lg:flex lg:flex-col ${className}`}>
      <h2 className="mb-3 text-sm font-semibold tracking-tight">
        Pengeluaran per Kategori
      </h2>
      <div className="my-1 flex items-center justify-center">
        <div className="relative" style={{ width: 150, height: 150 }}>
          <ResponsiveContainer width={150} height={150}>
            <PieChart>
              <Pie
                data={expenseByCat}
                dataKey="value"
                innerRadius={44}
                outerRadius={64}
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
            <span className="text-[13px] font-bold tnum">
              Rp {formatRp(totalExpense)}
            </span>
          </div>
        </div>
      </div>
      <div className="mt-2 flex flex-col gap-2.5">
        {expenseByCat.map((d) => (
          <div key={d.id} className="flex items-center gap-2.5">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-[3px]"
              style={{ background: HUE_COLORS[d.hue] }}
            />
            <span className="flex-1 truncate text-[13px]">{d.name}</span>
            <span className="text-[13px] font-semibold text-fg-soft tnum">
              Rp {formatRp(d.value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
