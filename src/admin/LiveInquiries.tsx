import { useCallback, useEffect, useState } from "react";
import { supabase } from "./supabase";
import { Badge, Button, Card, DataTable, Field, Modal, useToast, type Tone } from "./ui";
import { fmtDate, fmtRp } from "./mock";

interface Row {
  id: string; code: string; requested_vehicle: string; vehicle_id: string | null; start_date: string; end_date: string; service: "self_drive" | "with_driver";
  status: string; customer_notes: string | null; created_at: string; customers: { name: string; whatsapp: string } | null;
  quoted_amount: number | null; partner_cost_total: number | null; owner_confirmed_at: string | null; partner_paid_at: string | null;
  vehicle_blocks: { kind: string; expires_at: string | null; released_at: string | null }[];
}
interface Unit { id: string; name: string; plate: string | null; ownership: "own" | "partner"; price_per_day: number; partner_cost_per_day: number | null }
const daysOf = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000) + 1;

const STATUS: Record<string, { label: string; tone: Tone }> = {
  new_inquiry: { label: "New Inquiry", tone: "blue" }, under_review: { label: "Under Review", tone: "amber" }, quoted: { label: "Quoted", tone: "gray" },
  waiting_payment: { label: "Hold (menunggu bayar)", tone: "amber" }, confirmed: { label: "Confirmed", tone: "green" }, cancelled: { label: "Cancelled", tone: "gray" },
};
const LIST = Object.keys(STATUS);
const BLOCKING = ["waiting_payment", "confirmed"];

function explain(msg: string): string {
  if (msg.includes("vehicle_required")) return "Pilih unit dulu sebelum Hold atau Confirm.";
  const m = /unit_not_available: (\S+) \((\S+) s\/d (\S+)\)/.exec(msg);
  if (m) return `Unit sudah terisi oleh ${m[1]} (${fmtDate(m[2])} – ${fmtDate(m[3])}). Pilih unit atau tanggal lain.`;
  if (msg.includes("owner_confirmation_required")) return "Unit rekanan: centang \"Sudah dikonfirmasi pemilik unit\" di Detail Deal sebelum Confirm.";
  if (msg.includes("partner_already_paid")) return "Setoran ke pemilik sudah dicatat dibayar, unit tidak bisa diganti.";
  return "Gagal menyimpan perubahan.";
}
const fmtTime = (iso: string) => new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export function LiveInquiries() {
  const toast = useToast();
  const [rows, setRows] = useState<Row[] | null>(null); const [units, setUnits] = useState<Unit[]>([]); const [error, setError] = useState("");
  const [deal, setDeal] = useState<Row | null>(null);
  const load = useCallback(async () => {
    await supabase!.rpc("release_expired_holds"); // lepas hold kedaluwarsa (lazy)
    const [b, v] = await Promise.all([
      supabase!.from("bookings")
        .select("id, code, requested_vehicle, vehicle_id, start_date, end_date, service, status, customer_notes, created_at, quoted_amount, partner_cost_total, owner_confirmed_at, partner_paid_at, customers(name, whatsapp), vehicle_blocks(kind, expires_at, released_at)")
        .in("status", LIST).order("created_at", { ascending: false }).limit(200),
      supabase!.from("vehicles").select("id, name, plate, ownership, price_per_day, partner_cost_per_day").order("sort_order").order("created_at"),
    ]);
    if (b.error) setError("Gagal memuat inquiry."); else { setRows(b.data as unknown as Row[]); setError(""); }
    if (v.data) setUnits(v.data as Unit[]);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const log = async (r: Row, event: string, data: Record<string, unknown>) => {
    const { data: u } = await supabase!.auth.getUser();
    await supabase!.from("booking_events").insert({ booking_id: r.id, actor: u.user?.id, event, data });
  };
  const setStatus = async (r: Row, status: string) => {
    const { error: e } = await supabase!.from("bookings").update({ status }).eq("id", r.id);
    if (e) { toast(explain(e.message)); return load(); }
    await log(r, "status_changed", { from: r.status, to: status });
    toast(status === "waiting_payment" ? "Hold dipasang 24 jam. Tanggal unit diblokir." : status === "confirmed" ? "Booking dikonfirmasi. Tanggal unit diblokir." : "Status diperbarui."); void load();
  };
  const setUnit = async (r: Row, vehicle_id: string) => {
    const { error: e } = await supabase!.from("bookings").update({ vehicle_id: vehicle_id || null }).eq("id", r.id);
    if (e) { toast(explain(e.message)); return load(); }
    await log(r, "vehicle_assigned", { vehicle_id: vehicle_id || null }); toast("Unit diperbarui."); void load();
  };
  const holdInfo = (r: Row) => {
    const hb = r.vehicle_blocks.find((x) => x.kind === "hold" && !x.released_at);
    return hb?.expires_at ? `Hold s/d ${fmtTime(hb.expires_at)}` : null;
  };

  const saveDeal = async (r: Row, v: { price: string; cost: string; confirmed: boolean; paid: boolean }) => {
    const u = units.find((x) => x.id === r.vehicle_id);
    const patch: Record<string, unknown> = { quoted_amount: v.price === "" ? null : Number(v.price) };
    if (u?.ownership === "partner") {
      patch.partner_cost_total = v.cost === "" ? null : Number(v.cost);
      patch.owner_confirmed_at = v.confirmed ? (r.owner_confirmed_at ?? new Date().toISOString()) : null;
      patch.partner_paid_at = v.paid ? (r.partner_paid_at ?? new Date().toISOString()) : null;
    }
    const { error: e } = await supabase!.from("bookings").update(patch).eq("id", r.id);
    if (e) return toast(explain(e.message));
    await log(r, "deal_updated", { quoted_amount: patch.quoted_amount, partner_cost_total: patch.partner_cost_total ?? null });
    toast("Detail deal tersimpan."); setDeal(null); void load();
  };

  return (
    <Card title="Inquiry & Booking (data langsung)" action={<Button variant="outline" onClick={load}>Muat ulang</Button>} flush>
      {error && <p className="adm-pad is-red">{error}</p>}
      {rows && (
        <DataTable rows={rows} rowKey={(r) => r.id} empty="Belum ada inquiry masuk." columns={[
          { key: "c", header: "Kode", render: (r) => <strong>{r.code}</strong> },
          { key: "n", header: "Pelanggan", render: (r) => <><strong>{r.customers?.name}</strong><small className="adm-sub">{r.customers?.whatsapp}</small></> },
          { key: "v", header: "Unit", render: (r) => (
            <><select className="adm-cell-input" aria-label={`Unit ${r.code}`} value={r.vehicle_id ?? ""} onChange={(e) => setUnit(r, e.target.value)}>
              <option value="">— Pilih unit —</option>
              {units.map((u) => <option key={u.id} value={u.id}>{u.name}{u.plate ? ` · ${u.plate}` : ""}</option>)}
            </select><small className="adm-sub">Diminta: {r.requested_vehicle}</small></>) },
          { key: "d", header: "Tanggal", render: (r) => `${fmtDate(r.start_date)} – ${fmtDate(r.end_date)}` },
          { key: "s", header: "Layanan", render: (r) => (r.service === "with_driver" ? "Dengan Sopir" : "Self-drive") },
          { key: "x", header: "Catatan", render: (r) => r.customer_notes || "—" },
          { key: "st", header: "Status", render: (r) => (
            <><select className="adm-cell-input" aria-label={`Status ${r.code}`} value={r.status} onChange={(e) => setStatus(r, e.target.value)}>
              {LIST.map((s) => <option key={s} value={s}>{STATUS[s].label}</option>)}
            </select>
            {BLOCKING.includes(r.status) && <small className="adm-sub">{r.status === "confirmed" ? "Tanggal unit terblokir" : holdInfo(r) ?? "Hold"}</small>}</>) },
          { key: "dl", header: "Deal", render: (r) => <Button variant="outline" onClick={() => setDeal(r)}>Detail</Button> },
          { key: "t", header: "Masuk", render: (r) => <Badge>{fmtDate(r.created_at.slice(0, 10))}</Badge> },
        ]} />
      )}
      {deal && <DealModal row={deal} unit={units.find((x) => x.id === deal.vehicle_id)} onClose={() => setDeal(null)} onSave={(v) => saveDeal(deal, v)} />}
    </Card>
  );
}

function DealModal({ row, unit, onClose, onSave }: { row: Row; unit?: Unit; onClose: () => void; onSave: (v: { price: string; cost: string; confirmed: boolean; paid: boolean }) => void }) {
  const days = daysOf(row.start_date, row.end_date);
  const partner = unit?.ownership === "partner";
  const [price, setPrice] = useState(row.quoted_amount?.toString() ?? "");
  const [cost, setCost] = useState(row.partner_cost_total?.toString() ?? "");
  const [confirmed, setConfirmed] = useState(!!row.owner_confirmed_at);
  const [paid, setPaid] = useState(!!row.partner_paid_at);
  const margin = price !== "" && cost !== "" ? Number(price) - Number(cost) : null;
  const suggestCost = unit?.partner_cost_per_day != null ? unit.partner_cost_per_day * days : null;
  return (
    <Modal title={`Detail deal ${row.code}`} onClose={onClose} footer={<><span style={{ flex: 1 }} /><Button variant="outline" onClick={onClose}>Batal</Button><Button onClick={() => onSave({ price, cost, confirmed, paid })}>Simpan</Button></>}>
      <div className="adm-formgrid">
        <p className="adm-note" style={{ gridColumn: "1 / -1" }}>{unit?.name ?? "Unit belum dipilih"} · {days} hari ({fmtDate(row.start_date)} – {fmtDate(row.end_date)}){partner ? " · Unit rekanan" : ""}</p>
        <Field label="Harga deal ke pelanggan (Rp)" full hint={unit ? `Saran: ${fmtRp(unit.price_per_day * days)} (${days} hari × ${fmtRp(unit.price_per_day)})` : undefined}><input type="number" min={0} value={price} onChange={(e) => setPrice(e.target.value)} /></Field>
        {partner && (
          <>
            <Field label="Biaya ke pemilik unit (Rp)" full hint={suggestCost != null ? `Kosongkan agar otomatis: ${fmtRp(suggestCost)} (kesepakatan unit × hari). Isi manual bila deal ini berbeda.` : undefined}><input type="number" min={0} value={cost} onChange={(e) => setCost(e.target.value)} placeholder={suggestCost?.toString()} /></Field>
            {margin != null && <p className={`adm-margin ${margin > 0 ? "is-good" : "is-bad"}`} style={{ gridColumn: "1 / -1" }}>{margin > 0 ? `Komisi Anda: ${fmtRp(margin)}` : `Margin ${fmtRp(margin)} — harga deal tidak menutup biaya ke pemilik!`}</p>}
            <label className="adm-check" style={{ gridColumn: "1 / -1" }}><input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} /> Sudah dikonfirmasi pemilik unit (wajib sebelum Confirm)</label>
            <label className="adm-check" style={{ gridColumn: "1 / -1" }}><input type="checkbox" checked={paid} onChange={(e) => setPaid(e.target.checked)} /> Setoran ke pemilik sudah dibayar</label>
          </>
        )}
      </div>
    </Modal>
  );
}
