import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { PageHeader } from "../Shell";
import { Badge, Button, Card, DataTable, Field, Kpi, Modal, Tabs, useToast, DEMO } from "../ui";
import { Donut, LineChart } from "../charts";
import { Icon } from "../../components/Icon";
import { Link, navigate, useLocation } from "../router";
import { articles, campaigns, fmtDate, fmtNum, fmtRp, seo, sitePages, sources, trafficSeries, type Article } from "../mock";

type MTab = "overview" | "seo" | "campaign" | "website";
const TABS: { id: MTab; label: string }[] = [{ id: "overview", label: "Overview" }, { id: "seo", label: "SEO" }, { id: "campaign", label: "Campaign" }, { id: "website", label: "Website" }];
const pct = (a: number, b: number) => (b ? `${((a / b) * 100).toFixed(1).replace(".", ",")}%` : "—");

export function Marketing() {
  const { query } = useLocation();
  const raw = query.get("tab");
  const tab: MTab = TABS.some((t) => t.id === raw) ? (raw as MTab) : "overview";
  return (
    <>
      <PageHeader title="Marketing & Analytics" subtitle="Pantau performa website, traffic, SEO, dan campaign rental." />
      <Tabs label="Bagian marketing" value={tab} onChange={(t) => navigate(`/admin/marketing?tab=${t}`)} tabs={TABS} />
      {tab === "overview" && <Overview />}
      {tab === "seo" && <Seo />}
      {tab === "campaign" && <Campaign />}
      {tab === "website" && <Website />}
      <p className="adm-foot">Data contoh. Integrasi analytics (GA4, GTM, Meta Pixel, Search Console) akan dikerjakan terpisah setelah frontend disetujui.</p>
    </>
  );
}

function Overview() {
  const totalT = trafficSeries.traffic.reduce((a, b) => a + b, 0), totalL = trafficSeries.leads.reduce((a, b) => a + b, 0);
  return (
    <>
      <div className="adm-grid adm-grid--4">
        <Kpi icon="users" label="Total Traffic Website" value={fmtNum(14320)} delta={36} />
        <Kpi icon="trend" label="Total Leads (Form)" value="428" delta={42} />
        <Kpi icon="calendar" label="Booking Terkonfirmasi" value="86" delta={28} />
        <Kpi icon="chart" label="Conversion Rate" value="6,0%" delta={1.2} />
      </div>
      <div className="adm-grid adm-grid--main">
        <Card title="Tren Traffic & Leads"><LineChart label={`Traffic ${fmtNum(totalT)} dan leads ${totalL} selama Januari`} labels={trafficSeries.labels} series={[{ name: "Traffic", color: "#a5a7ab", values: trafficSeries.traffic }, { name: "Leads", color: "#c8101e", values: trafficSeries.leads.map((v) => v * 12) }]} /></Card>
        <Card title="Sumber Traffic"><Donut data={sources} center="14.320" sub="Traffic" /></Card>
      </div>
      <Card title="Halaman Terbaik" flush><PagesTable rows={sitePages.filter((p) => p.traffic > 0).slice(0, 5)} compact /></Card>
    </>
  );
}

function Seo() {
  const toast = useToast();
  const [del, setDel] = useState<Article | null>(null);
  return (
    <>
      <div className="adm-grid adm-grid--5">
        <Kpi icon="users" label="Organic Traffic" value={fmtNum(seo.organic)} delta={seo.organicDelta} />
        <Kpi icon="search" label="Total Keyword" value={String(seo.keywords)} delta={seo.keywordsDelta} />
        <Kpi icon="chart" label="Rata-rata Posisi" value={String(seo.position).replace(".", ",")} note={`naik ${String(seo.positionDelta).replace(".", ",")} posisi`} />
        <Kpi icon="trend" label="Klik Pencarian" value={fmtNum(seo.clicks)} />
        <Kpi icon="eye" label="Impresi Pencarian" value={fmtNum(seo.impressions)} />
      </div>
      <Card title="Organic Traffic"><LineChart label="Organic traffic Januari" labels={trafficSeries.labels} series={[{ name: "Organic", color: "#c8101e", values: seo.series }]} /></Card>
      <Card title="Artikel SEO" action={<Button icon="plus" onClick={() => navigate("/admin/marketing/artikel/baru")}>Buat Artikel</Button>} flush>
        <DataTable rows={articles} rowKey={(a) => a.id} columns={[
          { key: "t", header: "Artikel", render: (a) => <span className="adm-artcell"><span className="adm-thumb"><Icon name="image" size={18} /></span><span><strong>{a.title}</strong><small className="adm-sub">/blog/{a.slug}</small></span></span> },
          { key: "s", header: "Status", render: (a) => <Badge tone={a.status === "Terbit" ? "green" : "gray"}>{a.status}</Badge> },
          { key: "d", header: "Tanggal", render: (a) => fmtDate(a.date) },
          { key: "x", header: "Aksi", align: "right", render: (a) => <span className="adm-rowact"><Button variant="outline" icon="edit" aria-label={`Edit ${a.title}`} onClick={() => navigate(`/admin/marketing/artikel/${a.id}`)}>Edit</Button><Button variant="ghost" icon="trash" aria-label={`Hapus ${a.title}`} onClick={() => setDel(a)} /></span> },
        ]} />
      </Card>
      {del && <Modal title="Hapus artikel?" onClose={() => setDel(null)} footer={<><Button variant="outline" onClick={() => setDel(null)}>Batal</Button><Button variant="danger" onClick={() => { setDel(null); toast(DEMO); }}>Hapus</Button></>}><p>“{del.title}” akan dihapus dari daftar.</p></Modal>}
    </>
  );
}

function Campaign() {
  return (
    <Card title="Performa Campaign" flush>
      <DataTable rows={campaigns} rowKey={(c) => c.name} columns={[
        { key: "n", header: "Campaign", render: (c) => <strong>{c.name}</strong> }, { key: "s", header: "Sumber", render: (c) => <Badge>{c.source}</Badge> },
        { key: "t", header: "Traffic", align: "right", render: (c) => fmtNum(c.traffic) }, { key: "l", header: "Leads", align: "right", render: (c) => c.leads },
        { key: "b", header: "Booking", align: "right", render: (c) => c.bookings }, { key: "p", header: "Biaya", align: "right", render: (c) => (c.spend ? fmtRp(c.spend) : "—") },
      ]} />
    </Card>
  );
}

function PagesTable({ rows, compact }: { rows: typeof sitePages; compact?: boolean }) {
  return <DataTable rows={rows} rowKey={(p) => p.url} columns={[
    ...(compact ? [] : [{ key: "t", header: "Judul Halaman", render: (p: (typeof sitePages)[number]) => <strong>{p.title}</strong> }]),
    { key: "u", header: "URL", render: (p) => <code>{p.url}</code> }, { key: "tr", header: "Traffic", align: "right" as const, render: (p) => fmtNum(p.traffic) },
    { key: "l", header: "Leads", align: "right" as const, render: (p) => p.leads }, { key: "c", header: "Konversi", align: "right" as const, render: (p) => pct(p.leads, p.traffic) },
    ...(compact ? [] : [{ key: "s", header: "Status", render: (p: (typeof sitePages)[number]) => <Badge tone={p.status === "Terbit" ? "green" : "gray"}>{p.status}</Badge> }]),
  ]} />;
}
function Website() { return <Card title="Halaman Website" flush><PagesTable rows={sitePages} /></Card>; }

/* ---------- Editor artikel ---------- */
const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
function md(src: string): ReactNode[] {
  const inline = (t: string) => t.split(/(\*\*[^*]+\*\*|_[^_]+_)/g).map((p, i) => p.startsWith("**") ? <strong key={i}>{p.slice(2, -2)}</strong> : p.startsWith("_") && p.length > 2 ? <em key={i}>{p.slice(1, -1)}</em> : p);
  const out: ReactNode[] = []; let list: string[] = [];
  const flush = () => { if (list.length) { out.push(<ul key={`l${out.length}`}>{list.map((l, i) => <li key={i}>{inline(l)}</li>)}</ul>); list = []; } };
  src.split("\n").forEach((ln, i) => {
    if (ln.startsWith("- ")) return void list.push(ln.slice(2));
    flush();
    if (ln.startsWith("## ")) out.push(<h2 key={i}>{inline(ln.slice(3))}</h2>);
    else if (ln.trim()) out.push(<p key={i}>{inline(ln)}</p>);
  });
  flush(); return out;
}

export function ArticleEditor({ id }: { id: string }) {
  const toast = useToast();
  const a = id === "baru" ? undefined : articles.find((x) => x.id === id);
  const [f, setF] = useState({ title: a?.title ?? "", slug: a?.slug ?? "", metaTitle: a?.metaTitle ?? "", metaDesc: a?.metaDesc ?? "", content: a?.content ?? "", status: a?.status ?? "Draft" });
  const [slugTouched, setSlugTouched] = useState(!!a);
  const [thumb, setThumb] = useState<string>(""); const [preview, setPreview] = useState(false); const [del, setDel] = useState(false);
  const ta = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (!slugTouched) setF((s) => ({ ...s, slug: slugify(s.title) })); }, [f.title, slugTouched]);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((s) => ({ ...s, [k]: v }));
  const rendered = useMemo(() => md(f.content), [f.content]);
  const wrap = (before: string, after = "") => {
    const el = ta.current; if (!el) return;
    const { selectionStart: s, selectionEnd: e, value } = el;
    set("content", value.slice(0, s) + before + (value.slice(s, e) || "teks") + after + value.slice(e)); el.focus();
  };
  if (id !== "baru" && !a) return <><PageHeader title="Artikel tidak ditemukan" back={{ to: "/admin/marketing?tab=seo", label: "Marketing & Analytics" }} /><Card>ID {id} tidak ada pada data contoh.</Card></>;
  const missing = !f.title.trim() || !f.slug.trim();
  const save = (publish: boolean) => { if (missing) { toast("Judul dan slug wajib diisi."); return; } set("status", publish ? "Terbit" : "Draft"); toast(publish ? `Artikel diterbitkan. ${DEMO}` : `Draft disimpan. ${DEMO}`); };

  return (
    <>
      <PageHeader title={a ? "Edit Artikel" : "Buat Artikel"} subtitle="Tulis artikel SEO tanpa menyentuh kode." back={{ to: "/admin/marketing?tab=seo", label: "Marketing & Analytics" }}
        actions={<><Badge tone={f.status === "Terbit" ? "green" : "gray"}>{f.status}</Badge></>} />
      <div className="adm-grid adm-grid--detail">
        <div className="adm-stack">
          <Card title="Konten">
            <Field label="Judul artikel" full><input value={f.title} onChange={(e) => set("title", e.target.value)} placeholder="Judul yang jelas dan mengandung kata kunci" /></Field>
            <Field label="URL slug" full hint={`Alamat: /blog/${f.slug || "…"}`}><input value={f.slug} onChange={(e) => { setSlugTouched(true); set("slug", slugify(e.target.value)); }} /></Field>
            <div className="adm-editor">
              <div className="adm-editor__bar" role="toolbar" aria-label="Format teks">
                <button type="button" onClick={() => wrap("**", "**")} aria-label="Tebal"><b>B</b></button>
                <button type="button" onClick={() => wrap("_", "_")} aria-label="Miring"><i>I</i></button>
                <button type="button" onClick={() => wrap("\n## ", "\n")}>H2</button>
                <button type="button" onClick={() => wrap("\n- ", "\n")}>• Daftar</button>
                <span style={{ flex: 1 }} />
                <button type="button" className={preview ? "is-on" : ""} aria-pressed={preview} onClick={() => setPreview((p) => !p)}><Icon name="eye" size={16} /> Pratinjau</button>
              </div>
              {preview ? <div className="adm-editor__preview">{rendered.length ? rendered : <p className="adm-note">Belum ada isi.</p>}</div>
                : <textarea ref={ta} className="adm-editor__area" rows={14} value={f.content} onChange={(e) => set("content", e.target.value)} aria-label="Isi artikel" placeholder="Tulis isi artikel…" />}
            </div>
          </Card>
        </div>
        <div className="adm-stack">
          <Card title="Thumbnail">
            <label className="adm-thumbup">{thumb ? <img src={thumb} alt="Pratinjau thumbnail" /> : <><Icon name="image" size={28} /><span>Pilih gambar</span></>}
              <input type="file" accept="image/*" hidden onChange={(e) => { const fl = e.target.files?.[0]; if (fl) setThumb(URL.createObjectURL(fl)); }} /></label>
            <p className="adm-note">Pratinjau lokal; tidak diunggah.</p>
          </Card>
          <Card title="SEO">
            <Field label={`Meta title (${f.metaTitle.length}/60)`} full><input value={f.metaTitle} maxLength={70} onChange={(e) => set("metaTitle", e.target.value)} /></Field>
            <Field label={`Meta description (${f.metaDesc.length}/160)`} full><textarea className="adm-textarea" rows={3} maxLength={180} value={f.metaDesc} onChange={(e) => set("metaDesc", e.target.value)} /></Field>
            <div className="adm-serp"><small>example.com › blog › {f.slug || "…"}</small><strong>{f.metaTitle || f.title || "Judul artikel"}</strong><span>{f.metaDesc || "Deskripsi akan tampil di hasil pencarian."}</span></div>
          </Card>
          <Card title="Publikasi">
            <Button variant="outline" onClick={() => save(false)}>Simpan Draft</Button>
            <Button onClick={() => save(true)}>Terbitkan</Button>
            {a && <Button variant="danger" icon="trash" onClick={() => setDel(true)}>Hapus Artikel</Button>}
          </Card>
        </div>
      </div>
      {del && <Modal title="Hapus artikel?" onClose={() => setDel(false)} footer={<><Button variant="outline" onClick={() => setDel(false)}>Batal</Button><Button variant="danger" onClick={() => { setDel(false); toast(DEMO); navigate("/admin/marketing?tab=seo"); }}>Hapus</Button></>}><p>Artikel ini akan dihapus.</p></Modal>}
      <p className="adm-foot"><Link className="adm-link" to="/admin/marketing?tab=seo">← Kembali ke daftar artikel</Link></p>
    </>
  );
}
