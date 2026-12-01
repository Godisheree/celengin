import { call, notifyChange, type Budget, type NewTransaction, type Transaction } from "@/lib/api";

export async function addTransaction(data: NewTransaction): Promise<void> {
  await call("add_transaction", { data });
  notifyChange();
}

export async function updateTransaction(id: string, data: NewTransaction): Promise<void> {
  await call("update_transaction", { id, data });
  notifyChange();
}

export async function deleteTransaction(id: string): Promise<void> {
  await call("delete_transaction", { id });
  notifyChange();
}

export async function getTransactions(month?: string): Promise<Transaction[]> {
  return call<Transaction[]>("list_transactions", { month: month ?? null });
}

export async function getBudgets(month: string): Promise<Budget[]> {
  return call<Budget[]>("list_budgets", { month });
}

export async function upsertBudget(category: string, month: string, amount: number): Promise<void> {
  await call("set_budget", { category, month, amount });
  notifyChange();
}

export async function deleteBudget(id: string): Promise<void> {
  await call("delete_budget", { id });
  notifyChange();
}
