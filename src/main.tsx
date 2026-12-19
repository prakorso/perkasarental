import { StrictMode, Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "@fontsource/poppins/latin-400.css";
import "@fontsource/poppins/latin-500.css";
import "@fontsource/poppins/latin-600.css";
import "@fontsource/poppins/latin-700.css";
import "./styles.css";
import { loadSiteSettings } from "./lib/siteSettings";

const isAdmin = location.pathname === "/admin" || location.pathname.startsWith("/admin/");
// Admin dimuat terpisah (code-splitting) agar tidak membebani website pelanggan.
const AdminApp = lazy(() => import("./admin/AdminApp"));

// Website pelanggan: ambil pengaturan tampilan dari dashboard sebelum render (maks 1,5 dtk, lalu pakai bawaan).
if (!isAdmin) await loadSiteSettings();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {isAdmin ? <Suspense fallback={null}><AdminApp /></Suspense> : <App />}
  </StrictMode>,
);
