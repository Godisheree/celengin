import { useEffect, useState } from "react";

// ponytail: router hash 30 baris, ganti ke react-router kalau butuh nested layout/loader.
function currentPath(): string {
  const h = location.hash.replace(/^#/, "");
  return h.split("?")[0] || "/dashboard";
}

function subscribe(fn: () => void) {
  window.addEventListener("hashchange", fn);
  window.addEventListener("celengin:navigate", fn);
  return () => {
    window.removeEventListener("hashchange", fn);
    window.removeEventListener("celengin:navigate", fn);
  };
}

export function usePathname(): string {
  const [path, setPath] = useState(currentPath);
  useEffect(() => subscribe(() => setPath(currentPath())), []);
  return path;
}

export function useSearchParams(): URLSearchParams {
  const [params, setParams] = useState(() => new URLSearchParams(location.hash.split("?")[1] || ""));
  useEffect(() => subscribe(() => setParams(new URLSearchParams(location.hash.split("?")[1] || ""))), []);
  return params;
}

export function navigate(to: string) {
  location.hash = to.startsWith("/") ? to : `/${to}`;
}

export function useRouter() {
  return {
    push: navigate,
    replace: navigate,
    refresh: () => window.dispatchEvent(new Event("celengin:refresh")),
    back: () => history.back(),
  };
}
