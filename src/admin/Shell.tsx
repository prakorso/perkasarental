import { useEffect, useState, type ReactNode } from "react";
import { brand } from "../config/brand";
import { BrandMark } from "../components/BrandMark";
import { Icon, type IconName } from "../components/Icon";
import { Link, useLocation } from "./router";
import { notifications } from "./mock";
import { useRentalState } from "./rentalStore";
import { supabase } from "./supabase";

interface NavItem { to: string; label: string; icon: IconName; badge?: number; match?: string[] }
export const NAV: { group: string; items: NavItem[] }[] = [
  { group: "Beranda", items: [{ to: "/admin", label: "Dashboard", icon: "home" }] },
  { group: "Operasional", items: [
    { to: "/admin/booking", label: "Inquiry & Booking", icon: "inbox" },
    { to: "/admin/kalender", label: "Kalender Unit", icon: "calendar" },
    { to: "/admin/unit", label: "Unit & Inventory", icon: "boxes" },
    { to: "/admin/pelanggan", label: "Pelanggan", icon: "users" },
    { to: "/admin/serah-terima", label: "Serah Terima", icon: "clipboard" },
    { to: "/admin/perawatan", label: "Perawatan", icon: "wrench" },
  ] },
  { group: "Keuangan", items: [
    { to: "/admin/keuangan/transaksi", label: "Transaksi", icon: "receipt" },
    { to: "/admin/keuangan/laporan", label: "Laporan Keuangan", icon: "chart" },
    { to: "/admin/keuangan/biaya", label: "Biaya Operasional", icon: "wallet" },
  ] },
  { group: "Marketing", items: [{ to: "/admin/marketing", label: "Marketing & Analytics", icon: "trend" }] },
  { group: "Pengaturan", items: [
    { to: "/admin/harga", label: "Harga & Layanan", icon: "tag" },
    { to: "/admin/pengguna", label: "Pengguna", icon: "user" },
    { to: "/admin/pengaturan", label: "Pengaturan Umum", icon: "gear" },
  ] },
];

const isActive = (path: string, to: string) => (to === "/admin" ? path === "/admin" : path === to || path.startsWith(to + "/"));

export function Shell({ children }: { children: ReactNode }) {
  const { path } = useLocation();
  const { rentals } = useRentalState();
  const newInquiries = rentals.filter((r) => r.status === "new_inquiry" || r.status === "under_review").length;
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", k); return () => document.removeEventListener("keydown", k);
  }, [open]);

  return (
    <div className="adm">
      <a className="skip" href="#adm-main">Lewati ke konten</a>
      <aside id="adm-sidebar" className={`adm-side${open ? " is-open" : ""}`} aria-label="Sidebar">
        <div className="adm-side__brand"><Link to="/admin" aria-label={`${brand.brandName} — Dashboard`}><BrandMark inverse /></Link></div>
        <nav aria-label="Navigasi admin">
          {NAV.map((g) => (
            <div key={g.group} className="adm-nav-group">
              <p>{g.group}</p>
              <ul>
                {g.items.map((i) => (
                  <li key={i.to}>
                    <Link to={i.to} aria-current={isActive(path, i.to) ? "page" : undefined}>
                      <Icon name={i.icon} size={20} stroke={1.6} /><span>{i.label}</span>
                      {(i.to === "/admin/booking" ? newInquiries : i.badge) ? <b className="adm-nav-badge">{i.to === "/admin/booking" ? newInquiries : i.badge}</b> : null}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <a className="adm-side__site" href="/"><Icon name="back" size={16} /> Lihat website</a>
        {supabase && <button type="button" className="adm-side__site adm-side__out" onClick={() => supabase!.auth.signOut()}><Icon name="logout" size={16} /> Keluar</button>}
      </aside>
      {open && <div className="adm-backdrop" onClick={() => setOpen(false)} />}
      <div className="adm-main">
        <div className="adm-mobilebar">
          <button type="button" aria-label="Buka menu" aria-expanded={open} aria-controls="adm-sidebar" onClick={() => setOpen(true)}><Icon name="menu" size={22} /></button>
          <BrandMark />
          <HeaderTools />
        </div>
        <main id="adm-main" tabIndex={-1}>{children}</main>
      </div>
    </div>
  );
}

/** Lonceng + akun (+ rentang tanggal). Di HP/tablet tampil di bar atas, bukan di tiap judul halaman. */
export function HeaderTools({ full = false }: { full?: boolean }) {
  const [bell, setBell] = useState(false);
  return (
    <div className={`adm-tools${full ? " adm-tools--head" : " adm-tools--bar"}`}>
          <span className="adm-datepill"><Icon name="calendar" size={18} /> 1 Jan 2027 – 31 Jan 2027</span>
          <div className="adm-bellwrap">
            <button type="button" className="adm-iconbtn" aria-label="Notifikasi" aria-expanded={bell} onClick={() => setBell((b) => !b)}>
              <Icon name="bell" size={20} /><i className="adm-dot" />
            </button>
            {bell && (
              <div className="adm-pop" role="dialog" aria-label="Notifikasi">
                <h2>Notifikasi</h2>
                <ul>{notifications.map((n) => <li key={n.title}><Link to={n.to} onClick={() => setBell(false)}><strong>{n.title}</strong><span>{n.text}</span></Link></li>)}</ul>
              </div>
            )}
          </div>
          <div className="adm-user"><span className="adm-avatar" aria-hidden="true">O</span><span><strong>Nama Owner</strong><small>Owner</small></span></div>
    </div>
  );
}

export function PageHeader({ title, subtitle, actions, back }: { title: string; subtitle?: string; actions?: ReactNode; back?: { to: string; label: string } }) {
  return (
    <header className="adm-head">
      <div className="adm-head__row">
        <div>
          {back && <Link to={back.to} className="adm-back"><Icon name="back" size={15} /> {back.label}</Link>}
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <HeaderTools full />
      </div>
      {actions && <div className="adm-head__actions">{actions}</div>}
    </header>
  );
}
