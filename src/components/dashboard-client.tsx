"use client";

import { useState, useEffect, useRef } from "react";
import { TransactionList } from "@/components/transaction-list";
import { MonthFilter } from "@/components/month-filter";
import { SummaryCards } from "@/components/summary-cards";
import { CategoryChart } from "@/components/category-chart";
import type { Transaction } from "@/lib/types";
import { useSearchParams } from "@/lib/nav";

interface DashboardClientProps {
  transactions: Transaction[];
  totalIncome: number;
  totalExpense: number;
  selectedMonth?: string;
}

export function DashboardClient({
  transactions,
  totalIncome,
  totalExpense,
  selectedMonth,
}: DashboardClientProps) {
  const searchParams = useSearchParams();
  const currentMonth = searchParams.get("bulan") || "";
  const [monthKey, setMonthKey] = useState(currentMonth);
  const prevMonth = useRef(currentMonth);

  // Re-trigger month fade animation when month changes
  useEffect(() => {
    if (prevMonth.current !== currentMonth) {
      setMonthKey(currentMonth);
      prevMonth.current = currentMonth;
    }
  }, [currentMonth]);

  function handleEdit(transaction: Transaction) {
    window.dispatchEvent(new CustomEvent("edit-transaction", { detail: transaction }));
  }

  return (
    <>
      <div key={monthKey} className="month-fade px-[18px] py-2 lg:px-7 lg:py-6">
        {/* Mobile month pills */}
        <div className="pb-4 lg:hidden">
          <MonthFilter />
        </div>

        {/* Top cards */}
        <SummaryCards
          totalIncome={totalIncome}
          totalExpense={totalExpense}
          onTypeClick={(type) => {
            window.dispatchEvent(new CustomEvent("open-form"));
            window.dispatchEvent(new CustomEvent("open-form-type", { detail: type }));
          }}
        />

        {/* Bottom: riwayat + kategori */}
        <div className="mt-4 grid gap-4 lg:mt-5 lg:grid-cols-[1.6fr_1fr]">
          {/* Riwayat */}
          <div className="-mx-[18px] rounded-t-3xl border-t border-line bg-surface px-[18px] pt-4 pb-1 lg:mx-0 lg:rounded-2xl lg:border lg:px-[18px] lg:pb-3 animate-fade-in mobile-delay-1">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold tracking-tight">Riwayat</h2>
              <span className="cursor-pointer text-xs font-medium text-brand">
                {transactions.length > 0 ? `${transactions.length} transaksi` : ""}
              </span>
            </div>
            <TransactionList
              transactions={transactions}
              onEdit={handleEdit}
            />
          </div>

          {/* Kategori (desktop only) */}
          <CategoryChart transactions={transactions} totalExpense={totalExpense} className="animate-fade-in mobile-delay-2" />
        </div>
      </div>
    </>
  );
}


