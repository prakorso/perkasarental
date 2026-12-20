import { useCallback, useEffect, useState } from "react";
import { supabase } from "./supabase";
import { Badge, Button, Card, DataTable, useToast, type Tone } from "./ui";
import { fmtDate } from "./mock";

interface Row {
  id: string; code: string; requested_vehicle: string; vehicle_id: string | null; start_date: string; end_date: string; service: "self_drive" | "with_driver";
  status: string; customer_notes: string | null; created_at: string; customers: { name: string; whatsapp: string } | null;
  vehicle_blocks: { kind: string; expires_at: string | null; released_at: string | null }[];
}
interface Unit { id: string; name: string; plate: string | null }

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
  return "Gagal menyimpan perubahan.";
}
const fmtTime = (iso: string) => new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export function LiveInquiries() {
  const toast = useToast();
  const [rows, setRows] = useState<Row[] | null>(null); const [units, setUnits] = useState<Unit[]>([]); const [error, setError] = useState("");
  const load = useCallback(async () => {
    await supabase!.rpc("release_expired_holds"); // lepas hold kedaluwarsa (lazy)
    const [b, v] = await Promise.all([
      supabase!.from("bookings")
        .select("id, code, requested_vehicle, vehicle_id, start_date, end_date, service, status, customer_notes, created_at, customers(name, whatsapp), vehicle_blocks(kind, expires_at, released_at)")
        .in("status", LIST).order("created_at", { ascending: false }).limit(200),
      supabase!.from("vehicles").select("id, name, plate").order("sort_order").order("created_at"),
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
          { key: "t", header: "Masuk", render: (r) => <Badge>{fmtDate(r.created_at.slice(0, 10))}</Badge> },
        ]} />
      )}
    </Card>
  );
}
