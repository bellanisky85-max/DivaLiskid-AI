import React, { useState } from "react";
import { supabase } from "./supabase.js";
import "./image-studio.css";

export default function ImageStudio() {
  const [prompt, setPrompt] = useState("");
  const [size, setSize] = useState("1024x1024");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [image, setImage] = useState("");
  const [history, setHistory] = useState(() => {
    try { return JSON.parse(localStorage.getItem("divaliskid-image-history") || "[]"); }
    catch { return []; }
  });

  async function generate() {
    setError(""); setNotice(""); setImage("");
    if (prompt.trim().length < 8) { setError("Describe the image in at least eight characters."); return; }
    const { data } = await supabase.auth.getSession();
    const token = data?.session?.access_token;
    if (!token) { setError("Please sign in again to create an image."); return; }
    setBusy(true);
    try {
      const response = await fetch("/api/image", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ prompt: prompt.trim(), size })
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "Image generation could not start.");
      if (!payload.image_url) throw new Error("The image service returned no image.");
      setImage(payload.image_url);
      const item = { id: crypto.randomUUID(), prompt: prompt.trim(), size, createdAt: new Date().toISOString(), imageUrl: payload.image_url.startsWith("https://") ? payload.image_url : "" };
      setHistory(old => {
        const next = [item, ...old].slice(0, 12);
        try { localStorage.setItem("divaliskid-image-history", JSON.stringify(next)); } catch {}
        return next;
      });
      setNotice("Your image was generated.");
    } catch (e) {
      setError(e.message || "Could not connect to the image provider.");
    } finally { setBusy(false); }
  }

  return <section className="image-studio">
    <header className="is-heading"><div><div className="is-eyebrow">DIVALISKID AI · CREATIVE WORKSPACE</div><h1>AI Image Studio</h1><p>Turn a detailed idea into an original image.</p></div><span className="is-mark">✧</span></header>
    <div className="is-layout">
      <div className="is-editor">
        <label htmlFor="is-prompt">Describe the image you want</label>
        <textarea id="is-prompt" rows="7" maxLength={4000} value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="Describe the subject, setting, lighting, composition, colors and visual style…"/>
        <div className="is-field"><label htmlFor="is-size">Image format</label><select id="is-size" value={size} onChange={e => setSize(e.target.value)}><option value="1024x1024">Square · 1:1</option><option value="1536x1024">Landscape · 3:2</option><option value="1024x1536">Portrait · 2:3</option></select></div>
        {error && <p className="is-error" role="alert">{error}</p>}
        {notice && <p className="is-notice" role="status">{notice}</p>}
        <button className="is-generate" onClick={generate} disabled={busy}>{busy ? "Creating image…" : "✧ Generate image"}</button>
        <p className="is-footnote">Image generation requires the owner to connect a compatible provider. No provider is switched automatically.</p>
      </div>
      <div className="is-preview">
        <div className="is-preview-frame">{image ? <img src={image} alt="AI-generated result"/> : <div className="is-empty"><span>✧</span><strong>Your image will appear here</strong><small>Write a prompt and generate to see the result.</small></div>}</div>
        {image && <a className="is-open-image" href={image} target="_blank" rel="noreferrer">Open full image ↗</a>}
      </div>
    </div>
    {history.length > 0 && <section className="is-history"><h2>Recent image prompts</h2>{history.map(item => <article key={item.id}><span>{item.prompt}</span><small>{new Date(item.createdAt).toLocaleString()}</small></article>)}</section>}
  </section>;
}
