import { invoke } from "@tauri-apps/api/core";

export type TxType = "income" | "expense";

export interface Transaction {
  id: string;
  type: TxType;
  amount: number;
  category: string;
  note: string | null;
  transaction_date: string;
  created_at: string;
}

export interface NewTransaction {
  type: TxType;
  amount: number;
  category: string;
  note?: string | null;
  transaction_date: string;
}

export interface Budget {
  id: string;
  category: string;
  month: string;
  amount: number;
}

const inTauri = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

// ponytail: mock localStorage hanya untuk `npm run dev` di browser tanpa Tauri.
// Hapus kalau dev lewat `cargo tauri dev` sudah jadi default.
const MOCK_KEY = "celengin.mock.v1";

interface MockDb {
  transactions: Transaction[];
  budgets: Budget[];
}

function mockRead(): MockDb {
  try {
    return JSON.parse(localStorage.getItem(MOCK_KEY) || "") as MockDb;
  } catch {
    return { transactions: [], budgets: [] };
  }
}

function mockWrite(db: MockDb) {
  localStorage.setItem(MOCK_KEY, JSON.stringify(db));
}

function monthOf(date: string) {
  return date.slice(0, 7);
}

async function mock<T>(cmd: string, args: Record<string, unknown>): Promise<T> {
  const db = mockRead();
  const now = new Date().toISOString();
  switch (cmd) {
    case "list_transactions": {
      const month = args.month as string | null;
      const list = month ? db.transactions.filter((t) => monthOf(t.transaction_date) === month) : db.transactions;
      return [...list].sort((a, b) =>
        b.transaction_date.localeCompare(a.transaction_date) || b.created_at.localeCompare(a.created_at),
      ) as T;
    }
    case "add_transaction": {
      const data = args.data as NewTransaction;
      const rec: Transaction = { ...data, id: crypto.randomUUID(), note: data.note || null, created_at: now };
      db.transactions.push(rec);
      mockWrite(db);
      return rec as T;
    }
    case "update_transaction": {
      const data = args.data as NewTransaction;
      const id = args.id as string;
      db.transactions = db.transactions.map((t) => (t.id === id ? { ...t, ...data, note: data.note || null } : t));
      mockWrite(db);
      return true as T;
    }
    case "delete_transaction": {
      const id = args.id as string;
      const before = db.transactions.length;
      db.transactions = db.transactions.filter((t) => t.id !== id);
      mockWrite(db);
      return (db.transactions.length < before) as T;
    }
    case "list_budgets":
      return db.budgets.filter((b) => b.month === args.month) as T;
    case "set_budget": {
      const { category, month, amount } = args as { category: string; month: string; amount: number };
      const found = db.budgets.find((b) => b.category === category && b.month === month);
      if (found) found.amount = amount;
      else db.budgets.push({ id: crypto.randomUUID(), category, month, amount });
      mockWrite(db);
      return undefined as T;
    }
    case "delete_budget": {
      db.budgets = db.budgets.filter((b) => b.id !== args.id);
      mockWrite(db);
      return true as T;
    }
    case "export_backup":
      return JSON.stringify({ app: "celengin", version: 1, ...db }, null, 2) as T;
    default:
      throw new Error(`command tidak dikenal: ${cmd}`);
  }
}

export function call<T>(cmd: string, args: Record<string, unknown> = {}): Promise<T> {
  return inTauri ? invoke<T>(cmd, args) : mock<T>(cmd, args);
}

export const isDesktop = inTauri;

export function currentMonth(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function notifyChange() {
  window.dispatchEvent(new Event("celengin:refresh"));
}
