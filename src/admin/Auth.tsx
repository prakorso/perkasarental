import { useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { brand } from "../config/brand";
import { BrandMark } from "../components/BrandMark";
import { supabase } from "./supabase";

type State = { kind: "loading" } | { kind: "out" } | { kind: "denied" } | { kind: "in"; session: Session };

export function AuthGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    const sb = supabase!;
    const check = async (session: Session | null) => {
      if (!session) return setState({ kind: "out" });
      const { data, error } = await sb.rpc("is_admin");
      setState(!error && data === true ? { kind: "in", session } : { kind: "denied" });
    };
    sb.auth.getSession().then(({ data }) => check(data.session));
    const { data: sub } = sb.auth.onAuthStateChange((_e, s) => { setTimeout(() => check(s), 0); });
    return () => sub.subscription.unsubscribe();
  }, []);

  if (state.kind === "loading") return <div className="adm-login"><p>Memuat…</p></div>;
  if (state.kind === "in") return <>{children}</>;
  return <Login denied={state.kind === "denied"} />;
}

function Login({ denied }: { denied: boolean }) {
  const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr("");
    const { error } = await supabase!.auth.signInWithPassword({ email, password });
    if (error) setErr("Email atau kata sandi salah."); setBusy(false);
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
        <button type="submit" className="adm-btn adm-btn--primary" disabled={busy}>{busy ? "Memproses…" : "Masuk"}</button>
      </form>
    </div>
  );
}
