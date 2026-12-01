"use client";

import { useState, useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "@/lib/nav";
import { LogoLockup, LogoMark } from "@/components/logo";
import { TransactionForm } from "@/components/transaction-form";
import type { Transaction } from "@/lib/types";
import {
  LayoutGrid,
  ArrowLeftRight,
  BarChart3,
  PiggyBank,
  User,
  Plus,
  Settings,
  ShieldCheck,
  Check,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { ThemePicker } from "@/components/theme-picker";

interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
}

const SIDEBAR_ITEMS: NavItem[] = [
  { label: "Dashboard", to: "/dashboard", icon: LayoutGrid },
  { label: "Transaksi", to: "/dashboard/transaksi", icon: ArrowLeftRight },
  { label: "Laporan", to: "/dashboard/laporan", icon: BarChart3 },
  { label: "Anggaran", to: "/dashboard/anggaran", icon: PiggyBank },
];

const TAB_ITEMS: NavItem[] = [
  { label: "Home", to: "/dashboard", icon: LayoutGrid },
  { label: "Transaksi", to: "/dashboard/transaksi", icon: ArrowLeftRight },
  { label: "Laporan", to: "/dashboard/laporan", icon: BarChart3 },
  { label: "Akun", to: "/dashboard/akun", icon: User },
];

interface AppShellProps {
  children: ReactNode;
  userName?: string;
}

export default function AppShell({ children, userName = "Kamu" }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const firstName = userName.split(" ")[0];
  const [showForm, setShowForm] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [showToast, setShowToast] = useState(false);

  const isActive = (to: string) => {
    if (to === "/dashboard") return pathname === "/dashboard";
    return pathname.startsWith(to);
  };

  // Global event listeners for opening the form
  useEffect(() => {
    function handleOpenForm() {
      setEditingTransaction(null);
      setShowForm(true);
    }
    function handleEditTransaction(e: Event) {
      const t = (e as CustomEvent<Transaction>).detail;
      setEditingTransaction(t);
      setShowForm(true);
    }
    window.addEventListener("open-form", handleOpenForm);
    window.addEventListener("edit-transaction", handleEditTransaction);
    return () => {
      window.removeEventListener("open-form", handleOpenForm);
      window.removeEventListener("edit-transaction", handleEditTransaction);
    };
  }, []);

  function handleFormClose() {
    setShowForm(false);
    setEditingTransaction(null);
  }

  function handleSaveSuccess() {
    router.refresh();
  }

  function handleShowToast() {
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2000);
  }

  return (
    <div className="flex min-h-screen bg-bg font-sans text-fg">
      {/* Desktop sidebar */}
      <aside className="hidden w-[232px] shrink-0 flex-col border-r border-line bg-surface px-4 py-5 lg:flex h-screen sticky top-0">
        {/* Logo */}
        <div className="px-2 pb-6">
          <LogoLockup />
        </div>

        {/* Nav items */}
        <nav className="flex flex-col gap-1">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.to);
            return (
              <button
                key={item.to}
                onClick={() => router.push(item.to)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm lg-nav-item ${
                  active
                    ? "bg-brand-soft font-semibold text-brand"
                    : "text-fg-soft hover:bg-surface-2"
                }`}
              >
                <Icon
                  className="h-[18px] w-[18px]"
                  strokeWidth={active ? 2 : 1.8}
                />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Bagian bawah sidebar yang stay (Logout & Tema) */}
        <div className="mt-auto pt-4 space-y-4">
          {/* Theme picker */}
          <ThemePicker variant="sidebar" />

          {/* Status data lokal */}
          <div className="flex items-center gap-2.5 border-t border-line-soft px-2 pt-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
              <ShieldCheck className="h-[18px] w-[18px]" strokeWidth={1.8} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold">Data lokal</div>
              <div className="truncate text-xs text-fg-muted">SQLite · tanpa server</div>
            </div>
            <button
              onClick={() => router.push("/dashboard/akun")}
              className="text-fg-muted transition-colors hover:text-fg"
              aria-label="Buka pengaturan data"
            >
              <Settings className="h-[18px] w-[18px]" strokeWidth={1.7} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Desktop header */}
        <header className="hidden items-center justify-between border-b border-line bg-surface px-7 py-4 lg:flex">
          <div>
            <h1 className="text-lg font-bold tracking-tight">
              Selamat datang, {firstName}
            </h1>
            <p className="text-sm text-fg-muted">
              Ringkasan keuangan kamu bulan ini
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => window.dispatchEvent(new CustomEvent("open-form"))}
              className="flex items-center gap-2 rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-strong"
            >
              <Plus className="h-4 w-4" strokeWidth={2.4} />
              Transaksi Baru
            </button>
          </div>
        </header>

        {/* Mobile header */}
        <header className="flex items-center justify-between bg-bg px-[18px] pt-4 pb-3 lg:hidden">
          <div className="flex items-center gap-2.5">
            <LogoMark className="h-10 w-10" />
            <div>
              <div className="text-xs text-fg-muted">Halo,</div>
              <div className="-mt-0.5 text-[15px] font-semibold tracking-tight">
                {firstName}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ThemePicker variant="mobile" />
            <button
              onClick={() => router.push("/dashboard/akun")}
              className="flex h-[38px] w-[38px] items-center justify-center rounded-xl border border-line bg-surface"
            >
              <Settings className="h-[18px] w-[18px]" strokeWidth={1.7} />
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto pb-36 lg:pb-7">
          {children}
        </main>
      </div>

      {/* Mobile bottom tab bar */}
      <nav className="fixed inset-x-0 bottom-0 z-20 flex items-end justify-between border-t border-line bg-surface px-6 pt-2.5 pb-4 lg:hidden">
        {TAB_ITEMS.slice(0, 2).map((item) => (
          <TabButton
            key={item.to}
            item={item}
            active={isActive(item.to)}
            onClick={() => router.push(item.to)}
          />
        ))}
        <div className="flex w-14 flex-col items-center">
          <button
            onClick={() => window.dispatchEvent(new CustomEvent("open-form"))}
            className="-mt-7 flex h-[52px] w-[52px] items-center justify-center rounded-2xl border-[3px] border-surface bg-brand"
            style={{ boxShadow: "var(--shadow-fab)" }}
          >
            <Plus className="h-[26px] w-[26px] text-white" strokeWidth={2.3} />
          </button>
        </div>
        {TAB_ITEMS.slice(2).map((item) => (
          <TabButton
            key={item.to}
            item={item}
            active={isActive(item.to)}
            onClick={() => router.push(item.to)}
          />
        ))}
      </nav>

      {/* Global Transaction Form */}
      {showForm && (
        <TransactionForm
          transaction={editingTransaction}
          onClose={handleFormClose}
          onSuccess={handleSaveSuccess}
          onShowToast={handleShowToast}
        />
      )}

      {/* Full-screen success toast */}
      {showToast && (
        <div className="pointer-events-none fixed top-6 inset-x-0 z-[60] flex justify-center">
          <div className="flex items-center gap-2.5 rounded-2xl bg-income px-5 py-3.5 text-sm font-semibold text-white shadow-xl">
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20">
              <Check className="h-4 w-4" strokeWidth={2.5} />
            </div>
            Sukses menambah transaksi
          </div>
        </div>
      )}
    </div>
  );
}

function TabButton({
  item,
  active,
  onClick,
}: {
  item: NavItem;
  active: boolean;
  onClick: () => void;
}) {
  const Icon = item.icon;
  return (
    <button
      onClick={onClick}
      className="flex w-12 flex-col items-center gap-1"
    >
      <Icon
        className={`h-[22px] w-[22px] ${active ? "text-brand" : "text-fg-muted"}`}
        strokeWidth={1.9}
      />
      <span
        className={`text-[10px] font-medium ${active ? "text-brand" : "text-fg-muted"}`}
      >
        {item.label}
      </span>
    </button>
  );
}
