import { useState } from "react";
import { BrandMark } from "./BrandMark";
import { Icon } from "./Icon";
import { scrollToId } from "../lib/scroll";

export const NAV_ITEMS = [
  { id: "beranda", label: "Beranda" },
  { id: "unit", label: "Unit" },
  { id: "cara-sewa", label: "Cara Sewa" },
  { id: "tentang-kami", label: "Tentang Kami" },
] as const;

export function Header({ activeId }: { activeId: string }) {
  const [open, setOpen] = useState(false);
  const go = (id: string) => (e: React.MouseEvent) => { e.preventDefault(); setOpen(false); scrollToId(id); };

  return (
    <header className="header">
      <div className="container header__inner">
        <a className="header__brand" href="#beranda" onClick={go("beranda")} aria-label="Ke beranda"><BrandMark /></a>

        <nav id="main-nav" className={`nav${open ? " nav--open" : ""}`} aria-label="Navigasi utama">
          <ul>
            {NAV_ITEMS.map((n) => (
              <li key={n.id}>
                <a href={`#${n.id}`} onClick={go(n.id)} aria-current={activeId === n.id ? "true" : undefined}>{n.label}</a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="header__actions">
          <a className="btn btn--primary btn--sm" href="#sewa" onClick={go("sewa")}>
            Sewa Sekarang <Icon name="arrow" size={16} stroke={2} />
          </a>
          <button type="button" className="menu-btn" aria-expanded={open} aria-controls="main-nav"
            aria-label={open ? "Tutup menu" : "Buka menu"} onClick={() => setOpen((o) => !o)}>
            <Icon name={open ? "close" : "menu"} size={22} />
          </button>
        </div>
      </div>
    </header>
  );
}
