import React, { useEffect, useState } from "react";
import "./settings.css";
import { supabase } from "./supabase.js";

const defaults = { language: "English", responseStyle: "balanced", showHints: true };

export default function Settings({ session, design = {}, onDesignChange, onSignOut, onOpenDesign, onOpenPhoneAccess }) {
  const [preferences, setPreferences] = useState(() => {
    try { return { ...defaults, ...JSON.parse(localStorage.getItem("divaliskid-app-preferences") || "{}") }; }
    catch { return defaults; }
  });
  const [notice, setNotice] = useState("");

  useEffect(() => {
    localStorage.setItem("divaliskid-app-preferences", JSON.stringify(preferences));
  }, [preferences]);

  useEffect(() => {
    let active = true;
    if (!session?.user?.id || !supabase) return () => { active = false; };
    supabase.from("diva_user_preferences").select("preferences").eq("user_id", session.user.id).maybeSingle()
      .then(({ data, error }) => {
        if (active && !error && data?.preferences) setPreferences(current => ({ ...current, ...data.preferences }));
      });
    return () => { active = false; };
  }, [session?.user?.id]);

  const providers = [...new Set((session?.user?.identities || []).map(item => item.provider).filter(Boolean))];
  const created = session?.user?.created_at ? new Date(session.user.created_at).toLocaleDateString() : "Not available";

  async function update(key, value) {
    const next = { ...preferences, [key]: value };
    setPreferences(next);
    localStorage.setItem("divaliskid-app-preferences", JSON.stringify(next));
    setNotice("Saved on this device.");
    if (supabase && session?.user?.id) {
      const { error } = await supabase.from("diva_user_preferences")
        .upsert({ user_id: session.user.id, preferences: next }, { onConflict: "user_id" });
      setNotice(error ? "Saved on this device. Apply the database migration to enable account sync." : "Saved to your account and this device.");
    }
  }

  return <section className="settings-page">
    <div className="settings-heading">
      <div className="eyebrow">DIVALISKID AI · YOUR WORKSPACE</div>
      <h1>Settings</h1>
      <p>Manage your account details and workspace preferences.</p>
    </div>

    <section className="settings-card">
      <div className="settings-card-heading"><div><h2>Account</h2><p>Your signed-in account information.</p></div><span className="settings-state">Signed in</span></div>
      <div className="settings-detail"><span>Email address</span><strong>{session?.user?.email || "Unavailable"}</strong></div>
      <div className="settings-detail"><span>Account created</span><strong>{created}</strong></div>
      <div className="settings-detail"><span>Sign-in provider</span><strong>{providers.length ? providers.join(", ") : "Email or configured provider"}</strong></div>
      <button className="settings-signout" type="button" onClick={onSignOut}>↪ Sign out</button>
    </section>

    <section className="settings-card">
      <div className="settings-card-heading"><div><h2>Workspace preferences</h2><p>Your choices are saved on this device and sync to your account when the database is ready.</p></div></div>
      <label className="settings-field">Preferred language
        <select value={preferences.language} onChange={event => update("language", event.target.value)}>
          {["English", "Hausa", "Yoruba", "Igbo", "French", "Arabic", "Spanish", "Portuguese", "Chinese"].map(language => <option key={language}>{language}</option>)}
        </select>
      </label>
      <label className="settings-field">AI response style
        <select value={preferences.responseStyle} onChange={event => update("responseStyle", event.target.value)}>
          <option value="concise">Concise</option><option value="balanced">Balanced</option><option value="detailed">Detailed</option>
        </select>
      </label>
      <label className="settings-toggle"><span><strong>Show workspace guidance</strong><small>Display setup notes where a feature still needs its engine or platform connection.</small></span><input type="checkbox" checked={preferences.showHints} onChange={event => update("showHints", event.target.checked)}/></label>
      {notice && <p className="settings-notice" role="status">{notice}</p>}
    </section>

    <section className="settings-card">
      <div className="settings-card-heading"><div><h2>App appearance & voice</h2><p>These controls update the live interface immediately and are saved on this device.</p></div></div>
      <label className="settings-field">App theme
        <select value={design.theme || "light"} onChange={event => onDesignChange?.({ theme: event.target.value })}>
          <option value="light">Light</option><option value="dark">Dark</option>
        </select>
      </label>
      <label className="settings-field">Chat composer
        <select value="premium" disabled>
          <option value="premium">ChatGPT Premium</option>
        </select>
      </label>
      <label className="settings-field">Chat background
        <select value={design.chatBackground || "white"} onChange={event => onDesignChange?.({ chatBackground: event.target.value })}>
          <option value="white">White</option><option value="grey">Soft grey</option><option value="warm">Warm</option><option value="dark">Dark</option>
        </select>
      </label>
      <label className="settings-field">Message bubble style
        <select value={design.bubbleStyle || "chatgpt"} onChange={event => onDesignChange?.({ bubbleStyle: event.target.value })}>
          <option value="chatgpt">ChatGPT</option><option value="rounded">Rounded</option><option value="minimal">Minimal</option><option value="classic">Classic</option>
        </select>
      </label>
      <label className="settings-field">Accent colour
        <select value={design.accent || "black"} onChange={event => onDesignChange?.({ accent: event.target.value })}>
          <option value="black">Black</option><option value="blue">Blue</option><option value="purple">Purple</option>
        </select>
      </label>
      <p className="settings-notice">Your selected ChatGPT Premium composer keeps attachments, microphone/voice tools, AI shortcuts and sending enabled.</p>
    </section>


    <section className="settings-card">
      <div className="settings-card-heading"><div><h2>Phone permissions</h2><p>Review browser permissions and the current Android integration stage.</p></div></div>
      <button className="settings-action" onClick={onOpenPhoneAccess}>Open Phone Access <span>→</span></button>
    </section>

    <section className="settings-card">
      <div className="settings-card-heading"><div><h2>Feature connection status</h2><p>Current capabilities are shown honestly; pending connections are not presented as active.</p></div></div>
      <div className="settings-detail"><span>AI chat workspace</span><strong>Available when server AI credentials are configured</strong></div>
      <div className="settings-detail"><span>Image, audio and specialist AI engines</span><strong>Provider connection required</strong></div>
      <div className="settings-detail"><span>Native Android assistant and screen activity</span><strong>Android integration not connected</strong></div>
      <div className="settings-detail"><span>Cloud-synced workspace preferences</span><strong>Database migration required</strong></div>
    </section>
  </section>;
}
