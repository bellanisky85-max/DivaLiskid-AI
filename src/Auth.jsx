import React, { useState } from "react";
import { supabase } from "./supabase.js";

export default function Auth({ onLogin }) {
  const [mode, setMode] = useState("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [notice, setNotice] = useState("");

  async function handleGoogle() {
    setNotice("");
    if (!supabase) {
      setNotice("Account services are not configured yet.");
      return;
    }
    setGoogleLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: window.location.origin }
      });
      if (error) throw error;
    } catch (error) {
      setNotice(error.message || "Google sign-in could not start. Please try again.");
      setGoogleLoading(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setNotice("");
    if (!supabase) {
      setNotice("Account services are not configured yet.");
      return;
    }
    setLoading(true);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password
        });
        if (error) throw error;
        if (data.session && onLogin) onLogin(data.session);
        else setNotice("Your account request was received. Check your email for the confirmation link.");
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        });
        if (error) throw error;
        if (onLogin) onLogin(data.session);
      }
    } catch (error) {
      setNotice(error.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const signingUp = mode === "signup";

  return (
    <main className="auth-screen">
      <section className="auth-layout">
        <aside className="auth-visual">
          <div className="auth-visual-glow auth-glow-one" />
          <div className="auth-visual-glow auth-glow-two" />
          <div className="auth-brand auth-brand-light">
            <span className="auth-brand-mark">D</span><span>DivaLiskid <b>AI</b></span>
          </div>
          <div className="auth-visual-copy">
            <span className="auth-eyebrow">ONE WORKSPACE. MANY POSSIBILITIES.</span>
            <h2>Your ideas deserve<br/><span>more intelligence.</span></h2>
            <p>Chat, research, create and build with your all-in-one AI workspace.</p>
            <div className="auth-feature-pills"><span>✦ AI Chat</span><span>⌕ Research</span><span>⌘ Build</span></div>
          </div>
          <div className="auth-visual-foot">A smarter space to make things happen.</div>
        </aside>

        <section className="auth-card">
          <div className="auth-mobile-brand auth-brand">
            <span className="auth-brand-mark">D</span><span>DivaLiskid AI</span>
          </div>
          <div className="auth-card-heading">
            <span className="auth-step-label">{signingUp ? "GET STARTED — IT'S FREE" : "WELCOME BACK"}</span>
            <h1>{signingUp ? "Create your account" : "Sign in to your workspace"}</h1>
            <p>{signingUp ? "Start exploring everything DivaLiskid AI can help you do." : "Your AI workspace is ready when you are."}</p>
          </div>

          <button className="auth-google" type="button" onClick={handleGoogle} disabled={googleLoading || loading}>
            <svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.76 7.18l7.73 6C44.42 37.98 46.98 31.87 46.98 24.55Z"/><path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.52 2.56 10.78l7.97-6.19Z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.14 1.44-4.89 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"/></svg>
            <span>{googleLoading ? "Connecting to Google…" : "Continue with Google"}</span>
          </button>

          <div className="auth-divider"><span>or continue with email</span></div>

          <form className="auth-form" onSubmit={handleSubmit}>
            <label htmlFor="auth-email">Email address</label>
            <input id="auth-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" required />
            <div className="auth-password-label"><label htmlFor="auth-password">Password</label>{signingUp && <span>At least 8 characters</span>}</div>
            <input id="auth-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={signingUp ? "Create a secure password" : "Enter your password"} minLength={8} autoComplete={signingUp ? "new-password" : "current-password"} required />
            <button className="auth-submit" type="submit" disabled={loading || googleLoading}>{loading ? "Please wait…" : signingUp ? "Create free account" : "Sign in"}</button>
          </form>

          {notice && <p className="auth-notice" role="status">{notice}</p>}
          <p className="auth-switch-line">{signingUp ? "Already have an account?" : "New to DivaLiskid AI?"} <button className="auth-switch" type="button" onClick={() => { setMode(signingUp ? "login" : "signup"); setNotice(""); }}>{signingUp ? "Sign in" : "Create an account"}</button></p>
          <p className="auth-footer">By continuing, you agree to use DivaLiskid AI responsibly and protect your account credentials.</p>
        </section>
      </section>
    </main>
  );
}
