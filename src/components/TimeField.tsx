import { Icon } from "./Icon";

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTES = ["00", "15", "30", "45"];

/** Pilih jam: dua pilihan ringkas (jam 00–23, menit). Daftar berhenti di ujung, tidak berputar. Nilai "HH:mm" atau "". */
export function TimeField({ value, onChange, id, invalid, disabled }: { value: string; onChange: (v: string) => void; id?: string; invalid?: boolean; disabled?: boolean }) {
  const [h, m] = value ? value.split(":") : ["", ""];
  const set = (nh: string, nm: string) => onChange(nh ? `${nh}:${nm || "00"}` : "");
  return (
    <div className="timefield">
      <div className="select"><select id={id} disabled={disabled} aria-label="Jam" aria-invalid={invalid || undefined} value={h} onChange={(e) => set(e.target.value, m)}><option value="">Jam</option>{HOURS.map((x) => <option key={x}>{x}</option>)}</select><Icon name="chevron" size={16} /></div>
      <span aria-hidden="true">:</span>
      <div className="select"><select aria-label="Menit" aria-invalid={invalid || undefined} value={h ? m : ""} disabled={!h || disabled} onChange={(e) => set(h, e.target.value)}>{MINUTES.map((x) => <option key={x}>{x}</option>)}</select><Icon name="chevron" size={16} /></div>
    </div>
  );
}
