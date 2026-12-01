import { useEffect, useState } from "react";
import { DashboardClient } from "@/components/dashboard-client";
import { getTransactions } from "@/lib/actions";
import type { Transaction } from "@/lib/types";

export function DashboardPage({ month, rev }: { month: string; rev: number }) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    getTransactions(month)
      .then((t) => alive && setTransactions(t))
      .catch(() => alive && setTransactions([]))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [month, rev]);

  const totalIncome = transactions
    .filter((t) => t.type === "income")
    .reduce((s, t) => s + t.amount, 0);
  const totalExpense = transactions
    .filter((t) => t.type === "expense")
    .reduce((s, t) => s + t.amount, 0);

  if (loading && transactions.length === 0) return <PageSkeleton />;

  return (
    <DashboardClient
      transactions={transactions}
      totalIncome={totalIncome}
      totalExpense={totalExpense}
      selectedMonth={month}
    />
  );
}

export function PageSkeleton() {
  return (
    <div className="animate-pulse px-[18px] py-6 lg:px-7">
      <div className="h-24 rounded-2xl bg-surface-2" />
      <div className="mt-4 h-40 rounded-2xl bg-surface-2" />
    </div>
  );
}
