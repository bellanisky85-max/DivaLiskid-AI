import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { createClient } from "@supabase/supabase-js";
import "./admin.css";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

const sections = [
  ["Overview","◫","System overview and setup status"],
  ["Users","♙","Account-management workspace"],
  ["AI services","✳","Provider and model configuration"],
  ["Usage","◷","Usage and service reporting"],
  ["Media jobs","▣","Image and video job overview"],
  ["Devices","⌁","Approved device connections and sessions"],
  ["Audit history","≡","Administrator action history"],
  ["Configuration","⚙","Application configuration"]
];

function AdminApp() {
  const [session,setSession]=useState(null),[email,setEmail]=useState(""),[password,setPassword]=useState("");
  const [status,setStatus]=useState(""),[busy,setBusy]=useState(false),[checking,setChecking]=useState(true);
  const [section,setSection]=useState("Overview"),[query,setQuery]=useState("");

  useEffect(()=>{
    if(!supabase){setStatus("Add the Supabase build variables to this Cloudflare admin project.");setChecking(false);return;}
    supabase.auth.getSession().then(({data,error})=>{if(error)setStatus(error.message);setSession(data?.session||null);setChecking(false);}).catch(()=>{setStatus("Could not verify your admin session.");setChecking(false);});
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,next)=>setSession(next));
    return ()=>subscription.unsubscribe();
  },[]);

  async function signIn(event){event.preventDefault();if(!supabase)return;setBusy(true);setStatus("");const {data,error}=await supabase.auth.signInWithPassword({email:email.trim(),password});setBusy(false);if(error){setStatus(error.message);return;}setSession(data.session);setPassword("");}
  async function signOut(){await supabase?.auth.signOut();setSession(null);}
  const isAdmin=session?.user?.app_metadata?.role==="admin";
  const active=sections.find(item=>item[0]===section)||sections[0];

  if(checking)return <main className="admin-page"><div className="admin-card">Checking secure admin session…</div></main>;

  return <main className="admin-page">
    <header className="admin-top"><div className="brand-mark">D</div><div><strong>DivaLiskid AI</strong><span>SEPARATE ADMIN APPLICATION</span></div><a href="https://divaliskid-ai.bellanisky85.workers.dev/" target="_blank" rel="noreferrer">Open AI app ↗</a></header>
    {!session?<form className="admin-card login-card" onSubmit={signIn}><span className="eyebrow">RESTRICTED ACCESS</span><h1>Admin sign in</h1><p>Use an account with the administrator role assigned through a trusted server-side process.</p><label>Email address<input type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} required/></label><label>Password<input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required/></label><button disabled={busy||!supabase}>{busy?"Signing in…":"Sign in securely"}</button>{status&&<p className="status" role="alert">{status}</p>}</form>
    :!isAdmin?<section className="admin-card login-card"><span className="eyebrow">ACCESS RESTRICTED</span><h1>Administrator role required</h1><p>This account is signed in, but it does not have <code>app_metadata.role = admin</code>. Ask the project owner to grant the role through a trusted server-side Supabase process.</p><button className="secondary" onClick={signOut}>Sign out</button></section>
    :<div className="admin-shell">
      <aside className="admin-nav"><div className="nav-caption">ADMINISTRATION</div>{sections.map(item=><button key={item[0]} className={section===item[0]?"selected":""} onClick={()=>setSection(item[0])}><span>{item[1]}</span>{item[0]}</button>)}<div className="nav-foot">Protected administrator workspace</div></aside>
      <section className="admin-content">
        <div className="welcome"><div><span className="eyebrow">CONTROL CENTRE</span><h1>{section}</h1><p>{active[2]}</p></div><button className="secondary" onClick={signOut}>Sign out</button></div>
        {section==="Overview"?<>
          <div className="admin-stats"><article><small>Signed-in administrator</small><strong>{session.user.email}</strong><span>Authenticated session</span></article><article><small>Main application</small><strong>Connected project</strong><span>Cloudflare app link available</span></article><article><small>Admin services</small><strong>Setup stage</strong><span>Protected APIs not connected</span></article></div>
          <div className="admin-card"><h2>Administration workspace</h2><p>This separate app provides the planned control areas. Live user records, service controls, analytics and device-session information will appear only after their protected server endpoints and database tables are implemented.</p><div className="setup-list">{sections.slice(1).map(item=><button key={item[0]} onClick={()=>setSection(item[0])}><span>{item[1]}</span><div><strong>{item[0]}</strong><small>{item[2]}</small></div><b>→</b></button>)}</div></div>
        </>:<div className="admin-card section-card"><div className="section-title"><span className="tile-icon">{active[1]}</span><div><h2>{section}</h2><p>{active[2]}</p></div></div>
          {section==="Users"&&<><label className="admin-search">Find an account<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search by email or user ID"/></label><p className="pending">User directory API not connected. Search is a UI preview only.</p></>}
          {section==="AI services"&&<div className="placeholder-grid"><div><strong>Cloudflare Workers AI</strong><small>Preferred free-tier model provider</small><em>Engine connection pending</em></div><div><strong>OpenRouter</strong><small>Optional model routing</small><em>Existing server secret required</em></div><div><strong>Local / open models</strong><small>Where supported by available hosting</small><em>Deployment planning pending</em></div></div>}
          {section==="Usage"&&<p>Usage charts and allowance tracking will be populated from server-side metering. No usage figures are fabricated in this preview.</p>}
          {section==="Media jobs"&&<p>Image, audio and video job records will appear here after media job storage and provider adapters are connected.</p>}
          {section==="Devices"&&<p>Only devices explicitly linked by their owner and sessions they approve will appear here. Screen-sharing sessions must show a visible indicator and remain stoppable by the device owner.</p>}
          {section==="Audit history"&&<p>Administrator actions will be recorded in a protected audit table. No fake audit events are shown.</p>}
          {section==="Configuration"&&<p>Configuration controls will be added after server-side validation, role checks and audit logging are ready. Private API keys will never be exposed in this browser interface.</p>}
          <div className="pending">Interface prepared · Protected backend integration pending</div>
        </div>}
        <p className="security-note">Admin actions are not enabled by this interface preview. Privileged operations require server-side authorization, audit logging and appropriate access controls.</p>
      </section>
    </div>}
    <footer>© DivaLiskid AI · Separate administrator application</footer>
  </main>;
}
createRoot(document.getElementById("root")).render(<AdminApp />);
