import { StrictMode, Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "@fontsource/sora/latin-600.css";
import "@fontsource/sora/latin-700.css";
import "@fontsource/sora/latin-800.css";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "./styles.css";
import { loadSiteSettings } from "./lib/siteSettings";
import { loadCatalog } from "./lib/catalog";

const isAdmin = location.pathname === "/admin" || location.pathname.startsWith("/admin/");
const isForm = location.pathname === "/form-sewa" || location.pathname.startsWith("/form-sewa/");
const RentalForm = lazy(() => import("./components/RentalForm").then((m) => ({ default: m.RentalForm })));
// Admin dimuat terpisah (code-splitting) agar tidak membebani website pelanggan.
const AdminApp = lazy(() => import("./admin/AdminApp"));

// Website pelanggan: ambil pengaturan tampilan dari dashboard sebelum render (maks 1,5 dtk, lalu pakai bawaan).
if (!isAdmin) await Promise.all([loadSiteSettings(), loadCatalog()]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {isAdmin ? <Suspense fallback={null}><AdminApp /></Suspense> : isForm ? <Suspense fallback={null}><RentalForm /></Suspense> : <App />}
  </StrictMode>,
);
