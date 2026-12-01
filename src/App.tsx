import { useEffect, useState } from "react";
import AppShell from "@/components/app-shell";
import { usePathname, useSearchParams } from "@/lib/nav";
import { currentMonth } from "@/lib/api";
import { DashboardPage } from "@/pages/dashboard";
import { TransaksiPage } from "@/pages/transaksi";
import { LaporanPage } from "@/pages/laporan";
import { AnggaranPage } from "@/pages/anggaran";
import { AkunPage } from "@/pages/akun";

export default function App() {
  const pathname = usePathname();
  const params = useSearchParams();
  const month = params.get("bulan") || currentMonth();
  const [rev, setRev] = useState(0);

  useEffect(() => {
    const bump = () => setRev((r) => r + 1);
    window.addEventListener("celengin:refresh", bump);
    return () => window.removeEventListener("celengin:refresh", bump);
  }, []);

  useEffect(() => {
    if (!location.hash) location.hash = "/dashboard";
  }, []);

  let page: React.ReactNode;
  switch (pathname) {
    case "/dashboard/transaksi":
      page = <TransaksiPage month={month} rev={rev} />;
      break;
    case "/dashboard/laporan":
      page = <LaporanPage month={month} rev={rev} />;
      break;
    case "/dashboard/anggaran":
      page = <AnggaranPage month={month} rev={rev} />;
      break;
    case "/dashboard/akun":
      page = <AkunPage />;
      break;
    default:
      page = <DashboardPage month={month} rev={rev} />;
  }

  return <AppShell>{page}</AppShell>;
}
