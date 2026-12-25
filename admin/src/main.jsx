import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { createClient } from "@supabase/supabase-js";
import "./admin.css";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

function AdminApp() {
  const [session, setSession] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (!supabase) { setStatus("Add the Supabase build variables to this Cloudflare admin project."); setChecking(false); return; }
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) setStatus(error.message);
      setSession(data?.session || null);
      setChecking(false);
    }).catch(() => { setStatus("Could not verify your admin session."); setChecking(false); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => subscription.unsubscribe();
  }, []);

  async function signIn(event) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true); setStatus("");
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) { setStatus(error.message); return; }
    setSession(data.session);
    setPassword("");
  }

  async function signOut() {
    await supabase?.auth.signOut();
    setSession(null);
  }

  if (checking) return <main className="admin-page"><div className="admin-card">Checking secure admin session…</div></main>;
  const isAdmin = session?.user?.app_metadata?.role === "admin";

  return <main className="admin-page">
    <header className="admin-top"><div className="brand-mark">D</div><div><strong>DivaLiskid AI</strong><span>CONTROL CENTRE</span></div><a href="https://divaliskid-ai.bellanisky85.workers.dev/" target="_blank" rel="noreferrer">Open AI app ↗</a></header>
    {!session ? <form className="admin-card login-card" onSubmit={signIn}>
      <span className="eyebrow">RESTRICTED ACCESS</span><h1>Admin sign in</h1>
      <p>Sign in with an account that has the administrator role assigned securely in Supabase.</p>
      <label>Email address<input type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} required /></label>
      <label>Password<input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required /></label>
      <button disabled={busy || !supabase}>{busy ? "Signing in…" : "Sign in securely"}</button>
      {status && <p className="status" role="alert">{status}</p>}
    </form> : !isAdmin ? <section className="admin-card"><span className="eyebrow">ACCESS RESTRICTED</span><h1>Administrator role required</h1><p>This account is signed in, but it does not have <code>app_metadata.role = admin</code>. Ask the project owner to grant the role through a trusted server-side Supabase process.</p><button className="secondary" onClick={signOut}>Sign out</button></section> : <section className="admin-dashboard">
      <div className="welcome"><div><span className="eyebrow">SECURE ADMIN WORKSPACE</span><h1>Control centre</h1><p>Signed in as {session.user.email}</p></div><button className="secondary" onClick={signOut}>Sign out</button></div>
      <div className="admin-grid">
        <article className="admin-card"><span className="tile-icon">♙</span><h2>User management</h2><p>Account administration endpoint not connected yet.</p><span className="pending">Server integration pending</span></article>
        <article className="admin-card"><span className="tile-icon">✳</span><h2>AI providers & limits</h2><p>Model routing and token controls must be managed through protected server configuration.</p><span className="pending">Server integration pending</span></article>
        <article className="admin-card"><span className="tile-icon">◷</span><h2>Usage & service health</h2><p>Live usage metrics are not displayed until a protected analytics endpoint is connected.</p><span className="pending">Server integration pending</span></article>
        <article className="admin-card"><span className="tile-icon">◇</span><h2>Security & audit log</h2><p>Admin actions require server-side authorization and an auditable event store.</p><span className="pending">Server integration pending</span></article>
      </div>
      <p className="security-note">Protected workspace. This dashboard does not expose service-role keys or perform privileged actions from the browser.</p>
    </section>}
    <footer>© DivaLiskid AI · Separate administrator application</footer>
  </main>;
}

createRoot(document.getElementById("root")).render(<AdminApp />);
