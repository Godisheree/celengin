import { useEffect, useState } from "react";
import { TransaksiClient } from "@/components/transaksi-view";
import { getTransactions } from "@/lib/actions";
import type { Transaction } from "@/lib/types";
import { PageSkeleton } from "@/pages/dashboard";

export function TransaksiPage({ month, rev }: { month: string; rev: number }) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    getTransactions(month)
      .then((t) => alive && setTransactions(t))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [month, rev]);

  if (loading && transactions.length === 0) return <PageSkeleton />;
  return <TransaksiClient transactions={transactions} selectedMonth={month} />;
}
