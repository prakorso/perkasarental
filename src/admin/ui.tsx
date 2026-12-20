import { createContext, useCallback, useContext, useEffect, useId, useState, type ReactNode } from "react";
import { Icon, type IconName } from "../components/Icon";
import type { BookingStatus, PaymentStatus, VehicleStatus, MaintStatus } from "./mock";

/* Toast (demo feedback; tidak ada data yang disimpan) */
const ToastCtx = createContext<(msg: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<string | null>(null);
  const show = useCallback((m: string) => setMsg(m), []);
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(null), 3600); return () => clearTimeout(t); }, [msg]);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      <div className="adm-toast-wrap" aria-live="polite">{msg && <div className="adm-toast"><Icon name="check" size={18} stroke={2.2} /> {msg}</div>}</div>
    </ToastCtx.Provider>
  );
}
export const DEMO = "Demo: perubahan tidak disimpan.";

export type Tone = "gray" | "red" | "green" | "amber" | "blue" | "dark";
export function Badge({ tone = "gray", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`adm-badge adm-badge--${tone}`}>{children}</span>;
}
const bookingTone: Record<BookingStatus, Tone> = {
  "New Inquiry": "blue", "Under Review": "amber", Quoted: "gray", "Waiting Payment": "amber", Confirmed: "green",
  Active: "dark", Completed: "green", Cancelled: "gray", Overdue: "red",
};
export const BookingBadge = ({ s }: { s: BookingStatus }) => <Badge tone={bookingTone[s]}>{s}</Badge>;
const payTone: Record<PaymentStatus, Tone> = { "Belum Bayar": "red", DP: "amber", Lunas: "green", Dikembalikan: "gray" };
export const PayBadge = ({ s }: { s: PaymentStatus }) => <Badge tone={payTone[s]}>{s}</Badge>;
const vehTone: Record<VehicleStatus, Tone> = { Available: "green", Reserved: "blue", Rented: "dark", Maintenance: "amber", Inactive: "gray" };
export const VehicleBadge = ({ s }: { s: VehicleStatus }) => <Badge tone={vehTone[s]}>{s}</Badge>;
const mTone: Record<MaintStatus, Tone> = { Terjadwal: "blue", Berlangsung: "amber", Selesai: "green", Terlambat: "red" };
export const MaintBadge = ({ s }: { s: MaintStatus }) => <Badge tone={mTone[s]}>{s}</Badge>;

export function Card({ title, action, children, className = "", flush = false }: { title?: string; action?: ReactNode; children: ReactNode; className?: string; flush?: boolean }) {
  return (
    <section className={`adm-card ${className}`}>
      {(title || action) && <header className="adm-card__head">{title && <h2>{title}</h2>}{action}</header>}
      <div className={flush ? "adm-card__body adm-card__body--flush" : "adm-card__body"}>{children}</div>
    </section>
  );
}

export function Kpi({ icon, label, value, delta, note }: { icon: IconName; label: string; value: string; delta?: number; note?: string }) {
  return (
    <div className="adm-kpi">
      <span className="adm-kpi__icon"><Icon name={icon} size={26} stroke={1.6} /></span>
      <div>
        <p className="adm-kpi__label">{label}</p>
        <p className="adm-kpi__value">{value}</p>
        {delta !== undefined && <p className={`adm-kpi__delta${delta < 0 ? " adm-kpi__delta--neg" : ""}`}><Icon name="trend" size={14} stroke={2} /> {delta > 0 ? "+" : ""}{String(delta).replace(".", ",")}% <span>vs bulan lalu</span></p>}
        {note && <p className="adm-kpi__note">{note}</p>}
      </div>
    </div>
  );
}

export interface Column<T> { key: string; header: string; render: (row: T) => ReactNode; align?: "right"; hideBelow?: "md" }
export function DataTable<T>({ columns, rows, rowKey, onRowClick, empty = "Tidak ada data." }: { columns: Column<T>[]; rows: T[]; rowKey: (r: T) => string; onRowClick?: (r: T) => void; empty?: string }) {
  return (
    <div className="adm-table-wrap" tabIndex={0} role="region" aria-label="Tabel data (dapat digeser)">
      <table className="adm-table">
        <thead><tr>{columns.map((c) => <th key={c.key} scope="col" className={c.align === "right" ? "is-right" : ""}>{c.header}</th>)}</tr></thead>
        <tbody>
          {rows.length === 0 && <tr><td colSpan={columns.length} className="adm-table__empty">{empty}</td></tr>}
          {rows.map((r) => (
            <tr key={rowKey(r)} className={onRowClick ? "is-click" : ""} onClick={onRowClick ? () => onRowClick(r) : undefined}>
              {columns.map((c) => <td key={c.key} data-label={c.header} className={c.align === "right" ? "is-right" : ""}>{c.render(r)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange, label }: { tabs: { id: T; label: string }[]; value: T; onChange: (id: T) => void; label: string }) {
  return (
    <div className="adm-tabs" role="tablist" aria-label={label}>
      {tabs.map((t) => (
        <button key={t.id} type="button" role="tab" aria-selected={value === t.id} className={value === t.id ? "is-on" : ""} onClick={() => onChange(t.id)}>{t.label}</button>
      ))}
    </div>
  );
}

export function Button({ variant = "primary", icon, children, ...rest }: { variant?: "primary" | "outline" | "ghost" | "danger"; icon?: IconName; children?: ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...rest} className={`adm-btn adm-btn--${variant} ${rest.className ?? ""}`}>{icon && <Icon name={icon} size={17} stroke={1.9} />}{children}</button>;
}

export function Modal({ title, onClose, children, footer, wide }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const id = useId();
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", k); return () => document.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="adm-modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`adm-modal${wide ? " adm-modal--wide" : ""}`} role="dialog" aria-modal="true" aria-labelledby={id}>
        <header><h2 id={id}>{title}</h2><button type="button" onClick={onClose} aria-label="Tutup"><Icon name="close" size={20} /></button></header>
        <div className="adm-modal__body">{children}</div>
        {footer && <footer>{footer}</footer>}
      </div>
    </div>
  );
}

/** Ikon "i" kecil; penjelasan muncul saat kursor/fokus di atasnya. */
export function Info({ text }: { text: string }) {
  return <i className="adm-info" tabIndex={0} role="note" aria-label={text} data-tip={text}>i</i>;
}
export function Field({ label, children, hint, full }: { label: string; children: ReactNode; hint?: string; full?: boolean }) {
  return <label className={`adm-field${full ? " adm-field--full" : ""}`}><span>{label}{hint && <Info text={hint} />}</span>{children}</label>;
}
/** Kotak centang ringkas dengan label satu baris. */
export function Check({ label, checked, onChange, hint, full }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string; full?: boolean }) {
  return <label className="adm-check" style={full ? { gridColumn: "1 / -1" } : undefined}><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />{label}{hint && <Info text={hint} />}</label>;
}

export function Toolbar({ children }: { children: ReactNode }) { return <div className="adm-toolbar">{children}</div>; }
export function Search({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return <label className="adm-search"><Icon name="search" size={17} /><input type="search" value={value} placeholder={placeholder} aria-label={placeholder} onChange={(e) => onChange(e.target.value)} /></label>;
}
export function Stat({ label, value, tone }: { label: string; value: string; tone?: "red" }) {
  return <div className="adm-stat"><span>{label}</span><strong className={tone === "red" ? "is-red" : ""}>{value}</strong></div>;
}
export function Dl({ items }: { items: [string, ReactNode][] }) {
  return <dl className="adm-dl">{items.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
}
