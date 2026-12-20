import { useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { brand } from "../config/brand";
import { BrandMark } from "../components/BrandMark";
import { supabase } from "./supabase";

type State = { kind: "loading" } | { kind: "recovery" } | { kind: "out" } | { kind: "denied" } | { kind: "in"; session: Session };

export function AuthGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    const sb = supabase!;
    const check = async (session: Session | null) => {
      const keep = (next: State) => setState((cur) => (cur.kind === "recovery" ? cur : next));
      if (!session) return keep({ kind: "out" });
      const { data, error } = await sb.rpc("is_admin");
      keep(!error && data === true ? { kind: "in", session } : { kind: "denied" });
    };
    sb.auth.getSession().then(({ data }) => check(data.session));
    const { data: sub } = sb.auth.onAuthStateChange((e, s) => {
      // tautan "atur ulang kata sandi" dari email: minta kata sandi baru dulu, jangan langsung masuk
      if (e === "PASSWORD_RECOVERY") return setState({ kind: "recovery" });
      setTimeout(() => check(s), 0);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  if (state.kind === "loading") return <div className="adm-login"><p>Memuat…</p></div>;
  if (state.kind === "recovery") return <SetPassword onDone={async () => { const { data } = await supabase!.auth.getSession(); setState({ kind: "loading" }); const sb = supabase!; const { data: ok } = await sb.rpc("is_admin"); setState(data.session && ok === true ? { kind: "in", session: data.session } : { kind: "out" }); }} />;
  if (state.kind === "in") return <>{children}</>;
  return <Login denied={state.kind === "denied"} />;
}

function Login({ denied }: { denied: boolean }) {
  const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [err, setErr] = useState(""); const [info, setInfo] = useState(""); const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr("");
    const { error } = await supabase!.auth.signInWithPassword({ email, password });
    if (error) setErr("Email atau kata sandi salah."); setBusy(false);
  };
  const forgot = async () => {
    if (!email) return setErr("Isi email dulu, lalu tekan Lupa kata sandi.");
    setBusy(true); setErr("");
    await supabase!.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/admin` });
    setBusy(false); setInfo("Jika email terdaftar, tautan atur ulang kata sandi sudah dikirim. Tautan hanya berlaku sebentar dan sekali pakai.");
  };
  return (
    <div className="adm-login">
      <form className="adm-login__box" onSubmit={submit}>
        <BrandMark />
        <h1>Masuk ke Admin</h1>
        <p>{brand.brandName} — hanya untuk Owner.</p>
        {denied && (
          <p className="adm-login__err" role="alert">
            Akun ini belum terdaftar sebagai Owner. <button type="button" className="adm-link" onClick={() => supabase!.auth.signOut()}>Keluar</button>
          </p>
        )}
        <label className="adm-field"><span>Email</span><input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="adm-field"><span>Kata sandi</span><input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {err && <p className="adm-login__err" role="alert">{err}</p>}
        {info && <p role="status" style={{ color: "#17713c", fontSize: ".88rem" }}>{info}</p>}
        <button type="submit" className="adm-btn adm-btn--primary" disabled={busy}>{busy ? "Memproses…" : "Masuk"}</button>
        <button type="button" className="adm-link" onClick={forgot} disabled={busy} style={{ alignSelf: "center" }}>Lupa kata sandi?</button>
      </form>
    </div>
  );
}

function SetPassword({ onDone }: { onDone: () => void }) {
  const [pw, setPw] = useState(""); const [pw2, setPw2] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr("");
    if (pw.length < 10) return setErr("Kata sandi minimal 10 karakter.");
    if (pw !== pw2) return setErr("Kedua kata sandi harus sama.");
    setBusy(true);
    const { error } = await supabase!.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) return setErr("Gagal menyimpan. Minta tautan baru lewat Lupa kata sandi.");
    onDone();
  };
  return (
    <div className="adm-login">
      <form className="adm-login__box" onSubmit={submit}>
        <BrandMark />
        <h1>Atur kata sandi baru</h1>
        <p>Kata sandi ini hanya kamu yang tahu.</p>
        <label className="adm-field"><span>Kata sandi baru</span><input type="password" required minLength={10} autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></label>
        <label className="adm-field"><span>Ulangi kata sandi</span><input type="password" required autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} /></label>
        {err && <p className="adm-login__err" role="alert">{err}</p>}
        <button type="submit" className="adm-btn adm-btn--primary" disabled={busy}>{busy ? "Menyimpan…" : "Simpan dan masuk"}</button>
      </form>
    </div>
  );
}
