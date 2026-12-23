import { useMemo, useState } from "react";
import { Badge, Button, Card, DataTable, Field, Info, Kpi, Modal, useToast } from "../ui";
import { BarChart, Donut } from "../charts";
import { Link } from "../router";
import { supabase } from "../supabase";
import { useRentalState, type Rental } from "../rentalStore";
import { unitName } from "../RentalForms";
import { fromMs } from "../../lib/rental";
import { fmtDate, fmtRp } from "../mock";
import { EXPENSE_CATS, METHOD_LABEL, OWING_STATUSES, PAY_LABEL, addMonths, billedOf, monthOf, paidOf, signed, sumByMonth, useFinance, type Expense, type Method, type PayType } from "../financeData";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const monthLabel = (ym: string) => `${MONTHS[+ym.slice(5) - 1]} ${ym.slice(0, 4)}`;
const today = () => fromMs(Date.now()).slice(0, 10);
type Fin = ReturnType<typeof useFinance>;

export function FinanceLive({ tab }: { tab: "transaksi" | "laporan" | "biaya" }) {
  const fin = useFinance(true);
  if (fin.error) return <p className="adm-foot" role="alert">Gagal memuat data keuangan. Muat ulang halaman.</p>;
  return tab === "transaksi" ? <Transactions fin={fin} /> : tab === "laporan" ? <Reports fin={fin} /> : <Expenses fin={fin} />;
}

/* ---------- Transaksi ---------- */
function Transactions({ fin }: { fin: Fin }) {
  const toast = useToast(); const { rentals, customers } = useRentalState();
  const [type, setType] = useState(""); const [modal, setModal] = useState<{ bookingId: string } | null>(null);
  const cname = (r?: Rental) => customers.find((c) => c.id === r?.customerId)?.name ?? "—";
  const byId = (id: string) => rentals.find((r) => r.id === id);
  const month = today().slice(0, 7);
  const inMonth = fin.payments.filter((p) => monthOf(p.paid_on) === month);
  const incoming = inMonth.filter((p) => p.type !== "refund").reduce((s, p) => s + p.amount, 0);
  const refunds = inMonth.filter((p) => p.type === "refund").reduce((s, p) => s + p.amount, 0);
  const owing = useMemo(() => rentals.filter((r) => OWING_STATUSES.includes(r.status)).map((r) => ({ r, due: billedOf(r) - paidOf(fin.payments, r.id) })).filter((x) => x.due > 0), [rentals, fin.payments]);
  const rows = fin.payments.filter((p) => !type || p.type === type);

  return (
    <>
      <div className="adm-grid adm-grid--3">
        <div className="adm-stat"><span>Pemasukan bulan ini</span><strong>{fmtRp(incoming)}</strong></div>
        <div className="adm-stat"><span>Refund bulan ini</span><strong>{fmtRp(refunds)}</strong></div>
        <div className="adm-stat"><span>Sewa belum lunas</span><strong className={owing.length ? "is-red" : ""}>{owing.length} · {fmtRp(owing.reduce((s, x) => s + x.due, 0))}</strong></div>
      </div>
      {owing.length > 0 && (
        <Card title="Belum Lunas" flush>
          <DataTable rows={owing} rowKey={(x) => x.r.id} columns={[
            { key: "b", header: "Booking", render: (x) => <strong>{x.r.code}</strong> }, { key: "c", header: "Pelanggan", render: (x) => cname(x.r) },
            { key: "u", header: "Unit", render: (x) => unitName(x.r) },
            { key: "t", header: "Tagihan", align: "right", render: (x) => fmtRp(billedOf(x.r)) },
            { key: "d", header: "Sisa", align: "right", render: (x) => <strong className="is-red">{fmtRp(x.due)}</strong> },
            { key: "a", header: "", render: (x) => <Button variant="outline" onClick={() => setModal({ bookingId: x.r.id })}>Catat bayar</Button> },
          ]} />
        </Card>
      )}
      <Card flush>
        <div className="adm-pad adm-between">
          <Field label="Jenis"><select value={type} onChange={(e) => setType(e.target.value)}><option value="">Semua jenis</option>{(Object.keys(PAY_LABEL) as PayType[]).map((s) => <option key={s} value={s}>{PAY_LABEL[s]}</option>)}</select></Field>
          <Button icon="plus" onClick={() => setModal({ bookingId: "" })}>Catat Pembayaran</Button>
        </div>
        {fin.loading ? <p className="adm-sub adm-pad">Memuat…</p> : (
          <DataTable rows={rows} rowKey={(p) => p.id} empty="Belum ada pembayaran tercatat." columns={[
            { key: "i", header: "ID", render: (p) => <strong>{p.code}</strong> }, { key: "d", header: "Tanggal", render: (p) => fmtDate(p.paid_on) },
            { key: "b", header: "Booking", render: (p) => <Link className="adm-link" to="/admin/booking">{byId(p.booking_id)?.code ?? "—"}</Link> },
            { key: "c", header: "Pelanggan", render: (p) => cname(byId(p.booking_id)) },
            { key: "t", header: "Jenis", render: (p) => PAY_LABEL[p.type] }, { key: "m", header: "Metode", render: (p) => METHOD_LABEL[p.method] },
            { key: "a", header: "Jumlah", align: "right", render: (p) => <span className={p.type === "refund" ? "is-red" : ""}>{fmtRp(signed(p))}</span> },
          ]} />
        )}
      </Card>
      <p className="adm-foot">Pembayaran dilakukan offline (saat serah-terima atau pengembalian) dan dicatat admin di sini. Catatan tidak bisa dihapus; koreksi dengan Refund.</p>
      {modal && <PayModal initialBooking={modal.bookingId} fin={fin} rentals={rentals} cname={cname} onClose={() => setModal(null)} onSaved={() => { setModal(null); toast("Pembayaran dicatat."); void fin.reload(); }} />}
    </>
  );
}

function PayModal({ initialBooking, fin, rentals, cname, onClose, onSaved }: { initialBooking: string; fin: Fin; rentals: Rental[]; cname: (r?: Rental) => string; onClose: () => void; onSaved: () => void }) {
  const eligible = rentals.filter((r) => !["new_inquiry", "under_review", "quoted", "cancelled"].includes(r.status));
  const due = (id: string) => { const r = rentals.find((x) => x.id === id); return r ? Math.max(billedOf(r) - paidOf(fin.payments, id), 0) : 0; };
  const [f, setF] = useState({ booking: initialBooking, type: "sewa" as PayType, method: "tunai" as Method, amount: initialBooking ? String(due(initialBooking) || "") : "", paid_on: today(), note: "" });
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  async function save() {
    const amount = Number(f.amount);
    if (!f.booking) return setErr("Pilih booking.");
    if (!Number.isInteger(amount) || amount <= 0) return setErr("Jumlah harus angka bulat lebih dari 0.");
    setBusy(true); setErr("");
    const { error } = await supabase!.from("payments").insert({ booking_id: f.booking, type: f.type, method: f.method, amount, paid_on: f.paid_on, note: f.note.trim() || null });
    setBusy(false);
    if (error) return setErr("Gagal menyimpan pembayaran. Coba lagi.");
    onSaved();
  }
  return (
    <Modal title="Catat Pembayaran" onClose={onClose} footer={<><Button variant="outline" onClick={onClose}>Batal</Button><Button disabled={busy} onClick={save}>Simpan</Button></>}>
      <div className="adm-formgrid">
        <Field label="Booking" full><select value={f.booking} onChange={(e) => setF({ ...f, booking: e.target.value, amount: String(due(e.target.value) || "") })}><option value="">Pilih booking…</option>{eligible.map((r) => <option key={r.id} value={r.id}>{r.code} · {cname(r)} · {unitName(r)}</option>)}</select></Field>
        <Field label="Jenis"><select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as PayType })}>{(Object.keys(PAY_LABEL) as PayType[]).map((s) => <option key={s} value={s}>{PAY_LABEL[s]}</option>)}</select></Field>
        <Field label="Metode"><select value={f.method} onChange={(e) => setF({ ...f, method: e.target.value as Method })}>{(Object.keys(METHOD_LABEL) as Method[]).map((s) => <option key={s} value={s}>{METHOD_LABEL[s]}</option>)}</select></Field>
        <Field label="Jumlah (Rp)"><input type="number" min={1} value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></Field>
        <Field label="Tanggal"><input type="date" value={f.paid_on} max={today()} onChange={(e) => setF({ ...f, paid_on: e.target.value })} /></Field>
        <Field label="Catatan" full><textarea className="adm-textarea" rows={2} maxLength={500} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
      </div>
      {f.booking && <p className="adm-sub">Sisa tagihan booking ini: <strong>{fmtRp(due(f.booking))}</strong></p>}
      {err && <p className="field__error" role="alert">{err}</p>}
    </Modal>
  );
}

/* ---------- Laporan ---------- */
function Reports({ fin }: { fin: Fin }) {
  const month = today().slice(0, 7); const months = Array.from({ length: 6 }, (_, i) => addMonths(month, i - 5));
  const d = useMemo(() => {
    const rev = sumByMonth(fin.payments, (p) => p.paid_on, signed);
    const exp = sumByMonth(fin.expenses, (e) => e.spent_on, (e) => e.amount);
    const mnt = sumByMonth(fin.maint, (m) => m.start_date, (m) => m.cost);
    const revenue = months.map((m) => rev[m] ?? 0); const expense = months.map((m) => (exp[m] ?? 0) + (mnt[m] ?? 0));
    const cats = [...EXPENSE_CATS.map((c) => ({ label: c, value: fin.expenses.filter((e) => e.category === c && monthOf(e.spent_on) === month).reduce((s, e) => s + e.amount, 0) })), { label: "Perawatan", value: mnt[month] ?? 0 }].filter((x) => x.value > 0);
    return { revenue, expense, cats };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fin.payments, fin.expenses, fin.maint, month]);
  const rev = d.revenue[5], exp = d.expense[5], pr = d.revenue[4], pe = d.expense[4];
  const delta = (a: number, b: number) => (b > 0 ? Math.round(((a - b) / b) * 1000) / 10 : undefined);
  const profit = rev - exp, pprofit = pr - pe;
  return (
    <>
      <div className="adm-grid adm-grid--4">
        <Kpi icon="wallet" label="Pemasukan" value={fmtRp(rev)} delta={delta(rev, pr)} />
        <Kpi icon="receipt" label="Biaya (termasuk perawatan)" value={fmtRp(exp)} delta={delta(exp, pe)} />
        <Kpi icon="chart" label="Laba Kotor" value={fmtRp(profit)} delta={pprofit > 0 ? delta(profit, pprofit) : undefined} />
        <Kpi icon="car" label="Margin Kotor" value={rev > 0 ? `${Math.round((profit / rev) * 100)}%` : "—"} />
      </div>
      <div className="adm-grid adm-grid--main">
        <Card title="Kinerja Bulanan"><BarChart label="Pemasukan dan biaya 6 bulan" labels={months.map((m) => MONTHS[+m.slice(5) - 1])} format={(n) => `${Math.round(n / 1e5) / 10} jt`} series={[{ name: "Pemasukan", color: "#e2010f", values: d.revenue }, { name: "Biaya", color: "#171717", values: d.expense }]} /></Card>
        <Card title={`Komposisi Biaya (${monthLabel(month)})`}>{d.cats.length ? <Donut center={fmtRp(exp)} sub="Total biaya" data={d.cats.map((e, k) => ({ ...e, color: ["#e2010f", "#ee8d93", "#171717", "#8a8c90", "#cfd0d3", "#5b8def", "#2e9e5b"][k % 7] }))} /> : <p className="adm-sub">Belum ada biaya bulan ini.</p>}</Card>
      </div>
      <Card title={`Rincian ${monthLabel(month)}`} flush>
        <DataTable rows={[{ k: "Pemasukan (setelah refund)", v: rev }, ...d.cats.map((c) => ({ k: `Biaya: ${c.label}`, v: -c.value })), { k: "Laba kotor", v: profit }]} rowKey={(r) => r.k} columns={[{ key: "k", header: "Pos", render: (r) => r.k }, { key: "v", header: "Jumlah", align: "right", render: (r) => <strong>{fmtRp(r.v)}</strong> }]} />
      </Card>
      <p className="adm-foot">Dasar kas: pemasukan dihitung dari pembayaran yang dicatat (dikurangi refund) pada tanggal bayar. Biaya = Biaya Operasional + perawatan berstatus Selesai (menurut tanggal mulai). Bukan laporan pajak/akuntansi resmi.</p>
    </>
  );
}

/* ---------- Biaya ---------- */
function Expenses({ fin }: { fin: Fin }) {
  const toast = useToast();
  const [cat, setCat] = useState(""); const [edit, setEdit] = useState<{ id: string | null; f: { spent_on: string; category: string; amount: string; method: Method; vehicle_id: string; notes: string } } | null>(null);
  const [units, setUnits] = useState<{ id: string; name: string; plate: string | null }[]>([]);
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const rows = fin.expenses.filter((e) => !cat || e.category === cat);
  const loadUnits = async () => { if (!units.length) { const { data } = await supabase!.from("vehicles").select("id,name,plate").order("sort_order"); setUnits(data ?? []); } };
  const unitOf = (id: string | null) => (id ? units.find((u) => u.id === id) : undefined);
  const open = (e?: Expense) => { void loadUnits(); setErr(""); setEdit({ id: e?.id ?? null, f: { spent_on: e?.spent_on ?? today(), category: e?.category ?? EXPENSE_CATS[0], amount: e ? String(e.amount) : "", method: e?.method ?? "tunai", vehicle_id: e?.vehicle_id ?? "", notes: e?.notes ?? "" } }); };
  if (!units.length && fin.expenses.some((e) => e.vehicle_id)) void loadUnits();
  async function save() {
    if (!edit) return; const f = edit.f; const amount = Number(f.amount);
    if (!Number.isInteger(amount) || amount <= 0) return setErr("Jumlah harus angka bulat lebih dari 0.");
    setBusy(true); setErr("");
    const row = { spent_on: f.spent_on, category: f.category, amount, method: f.method, vehicle_id: f.vehicle_id || null, notes: f.notes.trim() || null };
    const { error } = edit.id ? await supabase!.from("expenses").update(row).eq("id", edit.id) : await supabase!.from("expenses").insert(row);
    setBusy(false);
    if (error) return setErr("Gagal menyimpan biaya. Coba lagi.");
    toast("Biaya disimpan."); setEdit(null); void fin.reload();
  }
  const set = (k: string, v: string) => setEdit((e) => (e ? { ...e, f: { ...e.f, [k]: v } } : e));
  return (
    <>
      <Card flush>
        <div className="adm-pad adm-between">
          <Field label="Kategori"><select value={cat} onChange={(e) => setCat(e.target.value)}><option value="">Semua kategori</option>{EXPENSE_CATS.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Button icon="plus" onClick={() => open()}>Catat Biaya</Button>
        </div>
        {fin.loading ? <p className="adm-sub adm-pad">Memuat…</p> : (
          <DataTable rows={rows} rowKey={(e) => e.id} onRowClick={open} empty="Belum ada biaya tercatat." columns={[
            { key: "d", header: "Tanggal", render: (e) => fmtDate(e.spent_on) }, { key: "c", header: "Kategori", render: (e) => <Badge>{e.category}</Badge> },
            { key: "v", header: "Unit terkait", render: (e) => unitOf(e.vehicle_id)?.plate ?? unitOf(e.vehicle_id)?.name ?? "—" }, { key: "m", header: "Metode", render: (e) => METHOD_LABEL[e.method] },
            { key: "n", header: "Catatan", render: (e) => e.notes || "—" }, { key: "a", header: "Jumlah", align: "right", render: (e) => fmtRp(e.amount) },
          ]} />
        )}
      </Card>
      <p className="adm-foot">Biaya perawatan dicatat di menu Perawatan dan otomatis masuk Laporan Keuangan (tidak perlu dicatat dua kali).</p>
      {edit && (
        <Modal title={edit.id ? "Ubah Biaya" : "Catat Biaya Operasional"} onClose={() => setEdit(null)} footer={<><Button variant="outline" onClick={() => setEdit(null)}>Batal</Button><Button disabled={busy} onClick={save}>Simpan</Button></>}>
          <div className="adm-formgrid">
            <Field label="Tanggal"><input type="date" value={edit.f.spent_on} max={today()} onChange={(e) => set("spent_on", e.target.value)} /></Field>
            <Field label="Kategori"><select value={edit.f.category} onChange={(e) => set("category", e.target.value)}>{EXPENSE_CATS.map((c) => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Jumlah (Rp)"><input type="number" min={1} value={edit.f.amount} onChange={(e) => set("amount", e.target.value)} /></Field>
            <Field label="Metode pembayaran"><select value={edit.f.method} onChange={(e) => set("method", e.target.value)}>{(Object.keys(METHOD_LABEL) as Method[]).map((s) => <option key={s} value={s}>{METHOD_LABEL[s]}</option>)}</select></Field>
            <Field label="Unit terkait (opsional)" full><select value={edit.f.vehicle_id} onChange={(e) => set("vehicle_id", e.target.value)}><option value="">— Tidak terkait unit —</option>{units.map((u) => <option key={u.id} value={u.id}>{u.name}{u.plate ? ` · ${u.plate}` : ""}</option>)}</select></Field>
            <Field label="Catatan" full><textarea className="adm-textarea" rows={2} maxLength={500} value={edit.f.notes} onChange={(e) => set("notes", e.target.value)} /></Field>
          </div>
          {err && <p className="field__error" role="alert">{err}</p>}
          <Info text="Untuk biaya perawatan/servis, gunakan menu Perawatan." />
        </Modal>
      )}
    </>
  );
}
