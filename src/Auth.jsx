
import React, { useState } from "react";
import { supabase } from "./supabase.js";

export default function Auth({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setNotice("");

    if (!supabase) {
      setNotice("Database connection is not configured.");
      return;
    }

    setLoading(true);

    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password
        });

        if (error) throw error;

        if (data.session && onLogin) {
          onLogin(data.session);
        } else {
          setNotice("Account created. Check your email to confirm it.");
        }
      } else {
        const { data, error } =
          await supabase.auth.signInWithPassword({
            email,
            password
          });

        if (error) throw error;

        if (onLogin) onLogin(data.session);
        setNotice("Login successful.");
      }
    } catch (error) {
      setNotice(error.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-screen"><section className="auth-card">
      <div className="auth-brand"><span className="auth-brand-mark">D</span><span>DivaLiskid AI</span></div>
      <h1>{mode === "signup" ? "Create your account" : "Welcome back"}</h1>
      <p className="auth-subtitle">{mode === "signup" ? "Create your account to enter your all-in-one AI workspace." : "Sign in to continue to your AI workspace."}</p>
      <form className="auth-form" onSubmit={handleSubmit}>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address" autoComplete="email" required />
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (minimum 8 characters)" minLength={8} autoComplete={mode === "signup" ? "new-password" : "current-password"} required />
        <button className="auth-submit" type="submit" disabled={loading}>{loading ? "Please wait…" : mode === "signup" ? "Create account" : "Sign in"}</button>
      </form>
      {notice && <p className="auth-notice" role="status">{notice}</p>}
      <button className="auth-switch" type="button" onClick={() => { setMode(mode === "signup" ? "login" : "signup"); setNotice(""); }}>{mode === "signup" ? "Already have an account? Sign in" : "New to DivaLiskid AI? Create an account"}</button>
      <p className="auth-footer">Your account keeps your workspace and files connected.</p>
    </section></main>
  );
}
