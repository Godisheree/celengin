"use client";

import { useState, useRef, useEffect } from "react";
import { useTheme, ACCENTS, type Accent } from "@/hooks/use-theme";
import { Sun, Moon, ChevronDown, Check } from "lucide-react";

export function ThemePicker({ variant = "sidebar" }: { variant?: "sidebar" | "mobile" }) {
  const { mode, accent, toggleMode, setAccent } = useTheme();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  const panelProps = { mode, accent, toggleMode, setAccent, onClose: () => setOpen(false) };

  if (variant === "mobile") {
    return (
      <div ref={ref} className="relative">
        <button
          onClick={() => setOpen(!open)}
          className="flex h-[38px] w-[38px] items-center justify-center rounded-xl border border-line bg-surface"
        >
          {mode === "dark" ? (
            <Moon className="h-[18px] w-[18px]" strokeWidth={1.7} />
          ) : (
            <Sun className="h-[18px] w-[18px]" strokeWidth={1.7} />
          )}
        </button>
        {open && <PickerPanel {...panelProps} position="below" align="right" />}
      </div>
    );
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-fg-soft hover:bg-surface-2 lg-nav-item"
      >
        {mode === "dark" ? (
          <Moon className="h-[18px] w-[18px]" strokeWidth={1.8} />
        ) : (
          <Sun className="h-[18px] w-[18px]" strokeWidth={1.8} />
        )}
        <span className="flex-1 text-left">{mode === "dark" ? "Mode Gelap" : "Mode Terang"}</span>
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <PickerPanel {...panelProps} position="above" align="left" />}
    </div>
  );
}

function PickerPanel({
  mode,
  accent,
  toggleMode,
  setAccent,
  onClose,
  position,
  align = "left",
}: {
  mode: "light" | "dark";
  accent: Accent;
  toggleMode: () => void;
  setAccent: (a: Accent) => void;
  onClose: () => void;
  position: "above" | "below";
  align?: "left" | "right";
}) {
  const posClass = position === "above"
    ? "bottom-full mb-2"
    : "top-full mt-2";
  const alignClass = align === "right" ? "right-0" : "left-0";

  return (
    <div className={`absolute ${alignClass} ${posClass} z-50 w-56 rounded-2xl border border-line bg-surface p-3 shadow-xl animate-slide-up`}>
      {/* Mode toggle */}
      <div className="mb-3 flex rounded-xl bg-surface-2 p-1">
        <button
          onClick={toggleMode}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-all ${
            mode === "light" ? "bg-surface text-fg shadow-sm" : "text-fg-muted"
          }`}
        >
          <Sun className="h-3.5 w-3.5" />
          Terang
        </button>
        <button
          onClick={toggleMode}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-all ${
            mode === "dark" ? "bg-surface text-fg shadow-sm" : "text-fg-muted"
          }`}
        >
          <Moon className="h-3.5 w-3.5" />
          Gelap
        </button>
      </div>

      {/* Accent colors */}
      <p className="mb-2 px-1 text-[10px] font-bold uppercase tracking-wider text-fg-muted">
        Warna Tema
      </p>
      <div className="grid grid-cols-2 gap-1.5">
        {ACCENTS.map((a) => {
          const isActive = accent === a.id;
          return (
            <button
              key={a.id}
              onClick={() => {
                setAccent(a.id);
                onClose();
              }}
              className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-medium transition-all active:scale-95 ${
                isActive
                  ? "bg-brand-soft text-brand"
                  : "text-fg-soft hover:bg-surface-2"
              }`}
            >
              <span
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
                style={{ background: a.color }}
              >
                {isActive && <Check className="h-3 w-3 text-white" strokeWidth={3} />}
              </span>
              {a.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
