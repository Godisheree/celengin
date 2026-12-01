"use client";

import { useRouter, useSearchParams } from "@/lib/nav";
import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface MonthEntry {
  value: string;
  label: string;
  shortLabel: string;
  year: number;
  isCurrent: boolean;
}

function getMonths(): MonthEntry[] {
  const now = new Date();
  const currentValue = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const months: MonthEntry[] = [];

  for (let i = 0; i < 24; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    months.push({
      value,
      label: d.toLocaleDateString("id-ID", { month: "long", year: "numeric" }),
      shortLabel: d.toLocaleDateString("id-ID", { month: "short" }),
      year: d.getFullYear(),
      isCurrent: value === currentValue,
    });
  }

  return months;
}

export function MonthFilter({ basePath = "/dashboard" }: { basePath?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeBulan = searchParams.get("bulan") || getCurrentMonth();
  const months = getMonths();

  function goToMonth(value: string) {
    const params = new URLSearchParams(searchParams);
    if (value) params.set("bulan", value);
    else params.delete("bulan");
    router.push(`${basePath}?${params.toString()}`);
  }

  function scroll(dir: "left" | "right") {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({
        left: dir === "left" ? -200 : 200,
        behavior: "smooth",
      });
    }
  }

  return (
    <div className="space-y-2">
      {/* Nav arrows (desktop) */}
      <div className="hidden items-center justify-end gap-1 lg:flex">
        <button
          onClick={() => scroll("left")}
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-line bg-surface text-fg-soft transition-all hover:border-brand/30 hover:text-fg active:scale-90"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button
          onClick={() => scroll("right")}
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-line bg-surface text-fg-soft transition-all hover:border-brand/30 hover:text-fg active:scale-90"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable month pills */}
      <div
        ref={scrollRef}
        className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide"
        style={{ scrollSnapType: "x mandatory" }}
      >
        {months.map((m, i) => {
          const isActive = m.value === activeBulan;
          const showYearSep = i > 0 && m.year !== months[i - 1]?.year;

          return (
            <div key={m.value} className="flex shrink-0 items-center gap-1.5">
              {showYearSep && (
                <span className="mr-1 shrink-0 rounded-full bg-line-soft px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-fg-muted">
                  {m.year}
                </span>
              )}
              <button
                onClick={() => goToMonth(m.value)}
                style={{ scrollSnapAlign: "start" }}
                className={`shrink-0 rounded-full px-4 py-2 text-[13px] whitespace-nowrap transition-colors ${
                  isActive
                    ? "bg-fg font-semibold text-white"
                    : "border border-line bg-surface text-fg-soft hover:bg-surface-2"
                }`}
              >
                {m.shortLabel}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function getCurrentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}
