import { useEffect } from "react";
import { Shell } from "./Shell";
import { ToastProvider, useToast } from "./ui";
import { onRentalError, startRentalSync } from "./rentalStore";
import { useLocation, Link } from "./router";
import { Dashboard } from "./pages/Dashboard";
import { Bookings, BookingDetail } from "./pages/Bookings";
import { CalendarPage } from "./pages/CalendarPage";
import { Inventory, VehicleDetail, VehicleForm } from "./pages/Inventory";
import { LiveInventory } from "./LiveInventory";
import { Customers } from "./pages/Customers";
import { MaintenancePage } from "./pages/Maintenance";
import { Finance } from "./pages/Finance";
import { Marketing, ArticleEditor } from "./pages/Marketing";
import { PricingPage, UsersPage, GeneralSettings } from "./pages/Settings";
import { AuthGate } from "./Auth";
import { backendConfigured } from "./supabase";
import "./admin.css";

/** Memuat data alur sewa dari database dan menampilkan galat simpan. Tidak ada efek bila mode lokal. */
function RentalSync() {
  const toast = useToast();
  useEffect(() => { const a = startRentalSync(); const b = onRentalError(toast); return () => { a(); b(); }; }, [toast]);
  return null;
}

function Route() {
  const { path } = useLocation();
  const p = path.replace(/^\/admin/, "").split("/").filter(Boolean);
  const [a, b, c] = p;
  if (!a) return <Dashboard />;
  if (a === "booking") return b ? <BookingDetail id={b} /> : <Bookings />;
  if (a === "kalender") return <CalendarPage />;
  if (a === "unit" && backendConfigured) return <LiveInventory />;
  if (a === "unit") return !b ? <Inventory /> : b === "baru" ? <VehicleForm /> : c === "edit" ? <VehicleForm id={b} /> : <VehicleDetail id={b} />;
  if (a === "pelanggan") return <Customers />;
  if (a === "perawatan") return <MaintenancePage />;
  if (a === "keuangan") return <Finance tab={b === "laporan" ? "laporan" : b === "biaya" ? "biaya" : "transaksi"} />;
  if (a === "marketing") return b === "artikel" && c ? <ArticleEditor id={c} /> : <Marketing />;
  if (a === "harga") return <PricingPage />;
  if (a === "pengguna") return <UsersPage />;
  if (a === "pengaturan") return <GeneralSettings />;
  return <div className="adm-card" style={{ padding: 32 }}><h1>Halaman tidak ditemukan</h1><p><Link className="adm-link" to="/admin">Kembali ke Dashboard</Link></p></div>;
}

export default function AdminApp() {
  useEffect(() => {
    const m = document.createElement("meta"); m.name = "robots"; m.content = "noindex,nofollow"; document.head.appendChild(m);
    const prev = document.title; document.title = "Admin Rental (Demo)";
    return () => { m.remove(); document.title = prev; };
  }, []);
  const app = <ToastProvider><RentalSync /><Shell><Route /></Shell></ToastProvider>;
  return backendConfigured ? <AuthGate>{app}</AuthGate> : app;
}
