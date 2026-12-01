import {
  Car,
  Utensils,
  ShoppingBag,
  Zap,
  Coins,
  GraduationCap,
  Clapperboard,
  Smartphone,
  Receipt,
  Package,
  Wallet,
  Gift,
  Store,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type Hue =
  | "blue"
  | "amber"
  | "emerald"
  | "violet"
  | "rose"
  | "teal"
  | "orange"
  | "sky"
  | "slate";

export interface CategoryMeta {
  id: string;
  label: string;
  icon: LucideIcon;
  hue: Hue;
  kind: "expense" | "income";
}

export const CATEGORIES: CategoryMeta[] = [
  { id: "makan", label: "Makan & Minum", icon: Utensils, hue: "amber", kind: "expense" },
  { id: "belanja", label: "Belanja", icon: ShoppingBag, hue: "rose", kind: "expense" },
  { id: "listrik", label: "Listrik & Air", icon: Zap, hue: "sky", kind: "expense" },
  { id: "transport", label: "Transportasi", icon: Car, hue: "blue", kind: "expense" },
  { id: "uang-saku", label: "Uang Saku", icon: Coins, hue: "rose", kind: "expense" },
  { id: "pendidikan", label: "Pendidikan", icon: GraduationCap, hue: "violet", kind: "expense" },
  { id: "hiburan", label: "Hiburan", icon: Clapperboard, hue: "orange", kind: "expense" },
  { id: "pulsa", label: "Pulsa & Internet", icon: Smartphone, hue: "teal", kind: "expense" },
  { id: "cicilan", label: "Cicilan", icon: Receipt, hue: "slate", kind: "expense" },
  { id: "lainnya-out", label: "Lainnya", icon: Package, hue: "slate", kind: "expense" },
  { id: "gaji", label: "Gaji", icon: Wallet, hue: "emerald", kind: "income" },
  { id: "bonus", label: "Bonus", icon: Gift, hue: "orange", kind: "income" },
  { id: "usaha", label: "Usaha", icon: Store, hue: "violet", kind: "income" },
  { id: "lainnya-in", label: "Lainnya", icon: Package, hue: "slate", kind: "income" },
];

// Backward compat: income/expense arrays for form
export const FORM_CATEGORIES = {
  income: CATEGORIES.filter((c) => c.kind === "income").map((c) => ({
    value: c.id,
    label: c.label,
    icon: c.icon,
  })),
  expense: CATEGORIES.filter((c) => c.kind === "expense").map((c) => ({
    value: c.id,
    label: c.label,
    icon: c.icon,
  })),
};

export function getCategory(id: string): CategoryMeta {
  return CATEGORIES.find((c) => c.id === id) ?? {
    id,
    label: id,
    icon: Package,
    hue: "slate" as Hue,
    kind: "expense" as const,
  };
}

// Backward compat helpers
export function getCategoryLabel(type: "income" | "expense", value: string) {
  const found = CATEGORIES.find((c) => c.id === value);
  return found ? found.label : value;
}

export function getCategoryIcon(type: "income" | "expense", value: string) {
  const found = CATEGORIES.find((c) => c.id === value);
  return found ? found.icon : Package;
}

export function formatRp(value: number): string {
  const abs = new Intl.NumberFormat("id-ID").format(Math.abs(value));
  return value < 0 ? `-${abs}` : abs;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("id-ID").format(Math.abs(amount));
}

export function formatDateLabel(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const day = date.getDate();
  const month = [
    "JAN", "FEB", "MAR", "APR", "MEI", "JUN",
    "JUL", "AGU", "SEP", "OKT", "NOV", "DES",
  ][date.getMonth()];
  return `${day} ${month} ${date.getFullYear()}`;
}

export function formatDateShort(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(y, m - 1, d));
}

// Hue to CSS var mapping for icons/backgrounds
export function hueColor(hue: Hue) {
  return `var(--cat-${hue})`;
}

export function hueColorSoft(hue: Hue) {
  return `var(--cat-${hue}-soft)`;
}

export const HUE_COLORS: Record<Hue, string> = {
  blue: "#4f6fb5",
  amber: "#c98a3c",
  emerald: "#15a05f",
  violet: "#7c6bb0",
  rose: "#c95f7a",
  teal: "#3c9b96",
  orange: "#cf7b46",
  sky: "#4596b5",
  slate: "#6b7785",
};
