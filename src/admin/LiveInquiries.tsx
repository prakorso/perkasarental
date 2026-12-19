import { useCallback, useEffect, useState } from "react";
import { supabase } from "./supabase";
import { Badge, Button, Card, DataTable, useToast, type Tone } from "./ui";
import { fmtDate } from "./mock";

interface Row {
  id: string; code: string; requested_vehicle: string; start_date: string; end_date: string; service: "self_drive" | "with_driver";
  status: string; customer_notes: string | null; created_at: string; customers: { name: string; whatsapp: string } | null;
}
const STATUS: Record<string, { label: string; tone: Tone }> = {
  new_inquiry: { label: "New Inquiry", tone: "blue" }, under_review: { label: "Under Review", tone: "amber" }, quoted: { label: "Quoted", tone: "gray" },
  cancelled: { label: "Cancelled", tone: "gray" },
};
const EDITABLE = ["new_inquiry", "under_review", "quoted", "cancelled"];

export function LiveInquiries() {
  const toast = useToast();
  const [rows, setRows] = useState<Row[] | null>(null); const [error, setError] = useState("");
  const load = useCallback(async () => {
    const { data, error: e } = await supabase!.from("bookings")
      .select("id, code, requested_vehicle, start_date, end_date, service, status, customer_notes, created_at, customers(name, whatsapp)")
      .in("status", EDITABLE).order("created_at", { ascending: false }).limit(200);
    if (e) setError("Gagal memuat inquiry."); else { setRows(data as unknown as Row[]); setError(""); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const setStatus = async (r: Row, status: string) => {
    const { error: e } = await supabase!.from("bookings").update({ status }).eq("id", r.id);
    if (e) return toast("Gagal mengubah status.");
    const { data: u } = await supabase!.auth.getUser();
    await supabase!.from("booking_events").insert({ booking_id: r.id, actor: u.user?.id, event: "status_changed", data: { from: r.status, to: status } });
    toast("Status diperbarui."); load();
  };

  return (
    <Card title="Inquiry Masuk (data langsung)" action={<Button variant="outline" onClick={load}>Muat ulang</Button>} flush>
      {error && <p className="adm-pad is-red">{error}</p>}
      {rows && (
        <DataTable rows={rows} rowKey={(r) => r.id} empty="Belum ada inquiry masuk." columns={[
          { key: "c", header: "Kode", render: (r) => <strong>{r.code}</strong> },
          { key: "n", header: "Pelanggan", render: (r) => <><strong>{r.customers?.name}</strong><small className="adm-sub">{r.customers?.whatsapp}</small></> },
          { key: "v", header: "Unit diminta", render: (r) => r.requested_vehicle },
          { key: "d", header: "Tanggal", render: (r) => `${fmtDate(r.start_date)} – ${fmtDate(r.end_date)}` },
          { key: "s", header: "Layanan", render: (r) => (r.service === "with_driver" ? "Dengan Sopir" : "Self-drive") },
          { key: "x", header: "Catatan", render: (r) => r.customer_notes || "—" },
          { key: "st", header: "Status", render: (r) => (
            <select className="adm-cell-input" aria-label={`Status ${r.code}`} value={r.status} onChange={(e) => setStatus(r, e.target.value)}>
              {EDITABLE.map((s) => <option key={s} value={s}>{STATUS[s].label}</option>)}
            </select>) },
          { key: "t", header: "Masuk", render: (r) => <Badge>{fmtDate(r.created_at.slice(0, 10))}</Badge> },
        ]} />
      )}
    </Card>
  );
}
