import { useEffect, useState } from "react";
import { AnggaranClient } from "@/components/anggaran-view";
import { getBudgets, getTransactions } from "@/lib/actions";
import type { Budget, Transaction } from "@/lib/types";
import { PageSkeleton } from "@/pages/dashboard";

export function AnggaranPage({ month, rev }: { month: string; rev: number }) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    Promise.all([getTransactions(month), getBudgets(month)])
      .then(([tx, b]) => {
        if (!alive) return;
        setTransactions(tx);
        setBudgets(b);
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [month, rev]);

  if (loading && transactions.length === 0 && budgets.length === 0) return <PageSkeleton />;
  return (
    <AnggaranClient transactions={transactions} budgets={budgets} currentMonth={month} />
  );
}
