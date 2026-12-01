"use client";

import { createContext, useContext, useState, useEffect, type ReactNode } from "react";

export type Mode = "light" | "dark";
export type Accent = "emerald" | "blue" | "violet" | "amber";

export const ACCENTS: { id: Accent; label: string; color: string }[] = [
  { id: "emerald", label: "Zamrud", color: "#0e9f6e" },
  { id: "blue", label: "Biru", color: "#2563eb" },
  { id: "violet", label: "Ungu", color: "#7c3aed" },
  { id: "amber", label: "Amber", color: "#d97706" },
];

interface ThemeContextType {
  mode: Mode;
  accent: Accent;
  toggleMode: () => void;
  setAccent: (accent: Accent) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  mode: "light",
  accent: "emerald",
  toggleMode: () => {},
  setAccent: () => {},
});

function applyMode(mode: Mode) {
  document.documentElement.setAttribute("data-theme", mode);
}

function applyAccent(accent: Accent) {
  document.documentElement.setAttribute("data-accent", accent);
}

function getStoredMode(): Mode {
  try {
    const stored = localStorage.getItem("theme") as Mode | null;
    if (stored === "light" || stored === "dark") return stored;
    if (window.matchMedia("(prefers-color-scheme: dark)").matches) return "dark";
  } catch {}
  return "light";
}

function getStoredAccent(): Accent {
  try {
    const stored = localStorage.getItem("theme-accent") as Accent | null;
    if (stored === "emerald" || stored === "blue" || stored === "violet" || stored === "amber") return stored;
  } catch {}
  return "emerald";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode>("light");
  const [accent, setAccentState] = useState<Accent>("emerald");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const domMode = document.documentElement.getAttribute("data-theme") as Mode | null;
    const domAccent = document.documentElement.getAttribute("data-accent") as Accent | null;
    const resolvedMode = domMode === "dark" ? "dark" : getStoredMode();
    const resolvedAccent = domAccent || getStoredAccent();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    setMode(resolvedMode);
    setAccentState(resolvedAccent);
    applyMode(resolvedMode);
    applyAccent(resolvedAccent);
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    applyMode(mode);
    localStorage.setItem("theme", mode);
  }, [mode, mounted]);

  useEffect(() => {
    if (!mounted) return;
    applyAccent(accent);
    localStorage.setItem("theme-accent", accent);
  }, [accent, mounted]);

  function toggleMode() {
    setMode((prev) => (prev === "light" ? "dark" : "light"));
  }

  function setAccent(a: Accent) {
    setAccentState(a);
  }

  return (
    <ThemeContext.Provider value={{ mode, accent, toggleMode, setAccent }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
