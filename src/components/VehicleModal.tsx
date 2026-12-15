import { useEffect, useRef } from "react";
import { enabledServices } from "../lib/pricing";
import { SERVICE_LABEL, type ServiceCode, type Vehicle } from "../types";
import { ServicePrices, StartingPrice } from "./PriceBlock";
import { VehicleImage } from "./VehicleImage";

interface Props {
  v: Vehicle;
  onClose: () => void;
  onBook: (slug: string, service: ServiceCode) => void;
}

const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

export function VehicleModal({ v, onClose, onBook }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const root = ref.current!;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    root.querySelector<HTMLElement>("[data-autofocus]")?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onClose();
      if (e.key !== "Tab") return;
      const items = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => !el.hasAttribute("disabled"));
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      previous?.focus?.();
    };
  }, [onClose]);

  const services = enabledServices(v);

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" ref={ref}>
        <button type="button" className="modal-close" onClick={onClose} aria-label="Tutup" data-autofocus>
          ×
        </button>
        <div className="modal-media">
          <VehicleImage v={v} eager />
        </div>
        <div className="modal-body">
          <p className="chip chip-static">{v.category} · {v.year}</p>
          <h2 id="modal-title">{v.name}</h2>
          <p className="specs">
            {v.seats} kursi · {v.transmission} · {v.fuel}
          </p>
          <p>{v.description}</p>
          <ul className="features">
            {v.features.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          <StartingPrice v={v} />
          <ServicePrices v={v} />
          <p className="fine">Harga per hari, belum termasuk BBM, tol, parkir dan biaya lain. Total akhir dikonfirmasi admin lewat WhatsApp.</p>
          <div className="modal-actions">
            {services.length === 0 && <p className="muted">Unit ini belum tersedia untuk dipesan.</p>}
            {services.map((s) => (
              <button key={s} type="button" className="btn btn-primary" onClick={() => onBook(v.slug, s)}>
                Pesan {SERVICE_LABEL[s].toLowerCase()}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
