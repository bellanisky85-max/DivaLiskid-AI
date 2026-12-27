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
      if (!response.ok) {
        const failure = new Error(payload.error || "Free image generation could not complete.");
        failure.diagnosticCode = payload.errorCode || "";
        failure.requestId = payload.requestId || "";
        failure.retryable = Boolean(payload.retryable);
        throw failure;
      }
      if (!payload.image_data_url?.startsWith("data:image/")) throw new Error("The image model returned no usable image.");
      setImage(payload.image_data_url);
      const item = { id: crypto.randomUUID(), prompt: prompt.trim(), size, createdAt: new Date().toISOString() };
      setHistory(old => {
        const next = [item, ...old].slice(0, 12);
        try { localStorage.setItem("divaliskid-image-history", JSON.stringify(next)); } catch {}
        return next;
      });
      setNotice("Your image is ready. Generated with the Cloudflare free daily AI allowance.");
    } catch (e) {
      const details = [
        e.message || "Free image generation is temporarily unavailable.",
        e.diagnosticCode ? "Diagnostic: " + e.diagnosticCode : "",
        e.requestId ? "Request ID: " + e.requestId : ""
      ].filter(Boolean);
      setError(details.join(" "));
    } finally { setBusy(false); }
  }

  return <section className="image-studio">
    <header className="is-heading"><div><div className="is-eyebrow">DIVALISKID AI · CREATIVE WORKSPACE</div><h1>AI Image Studio</h1><p>Create original images without a fal.ai account or paid media credits.</p></div><span className="is-mark">✧</span></header>
    <div className="is-free-note"><strong>Free image generation</strong><span>Uses Cloudflare's shared free daily AI allowance. Daily limits apply; if the allowance runs out, generation pauses until it resets. No paid fallback.</span></div>
    <div className="is-layout">
      <div className="is-editor">
        <label htmlFor="is-prompt">Describe the image you want</label>
        <textarea id="is-prompt" rows="7" maxLength={4000} value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="Describe the subject, setting, lighting, composition, colors and visual style…"/>
        <div className="is-field"><label htmlFor="is-size">Image format</label><select id="is-size" value={size} onChange={e => setSize(e.target.value)}><option value="1024x1024">Square · 1:1</option><option value="1536x1024">Landscape · 3:2</option><option value="1024x1536">Portrait · 2:3</option></select></div>
        {error && <p className="is-error" role="alert">{error}</p>}
        {notice && <p className="is-notice" role="status">{notice}</p>}
        <button className="is-generate" onClick={generate} disabled={busy}>{busy ? "Creating image…" : "✧ Generate free image"}</button>
        <p className="is-footnote">No fal.ai key, subscription or paid API is used by this studio. Free usage is subject to Cloudflare's daily allowance.</p>
      </div>
      <div className="is-preview">
        <div className="is-preview-frame">{image ? <img src={image} alt="AI-generated result"/> : <div className="is-empty"><span>✧</span><strong>Your image will appear here</strong><small>Write a prompt and generate to see the result.</small></div>}</div>
        {image && <a className="is-open-image" href={image} download="divaliskid-ai-image.jpg">Save image</a>}
      </div>
    </div>
    {history.length > 0 && <section className="is-history"><h2>Recent image prompts</h2>{history.map(item => <article key={item.id}><span>{item.prompt}</span><small>{new Date(item.createdAt).toLocaleString()}</small></article>)}</section>}
  </section>;
}
