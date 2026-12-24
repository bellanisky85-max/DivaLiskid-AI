import React, { useEffect, useRef, useState } from "react";
import Wallet from "./Wallet.jsx";
import Auth from "./Auth.jsx";
import Browser from "./Browser.jsx";
import AdminDashboard from "./AdminDashboard.jsx";
import { supabase } from "./supabase.js";

const BUCKET = "user-attachments";
const MAX_FILE_SIZE = 20 * 1024 * 1024;

function App() {
  const [page, setPage] = useState("AI Chat");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pendingFiles, setPendingFiles] = useState([]);
  const [error, setError] = useState("");
  const fileInputRef = useRef(null);
  const messageEndRef = useRef(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, newSession) => setSession(newSession)
    );
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading]);

  async function addAttachments(event) {
    const chosen = Array.from(event.target.files || []);
    event.target.value = "";
    if (!chosen.length || !session?.user?.id || !supabase) return;
    setUploading(true);
    setError("");
    const added = [];
    for (const file of chosen) {
      const allowedExtension = /\\.(pdf|txt|csv|jpg|jpeg|png|webp|gif|doc|docx|xls|xlsx|ppt|pptx)$/i.test(file.name);\n      if (!allowedExtension) {\n        setError(file.name + " is not a supported file. Choose a PDF, document, spreadsheet, presentation, image, TXT or CSV file.");\n        continue;\n      }\n      if (file.size > MAX_FILE_SIZE) {
        setError(file.name + " is larger than the 20 MB per-file limit.");
        continue;
      }
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100);
      const path = session.user.id + "/" + crypto.randomUUID() + "-" + safeName;
      const { error: uploadError } = await supabase.storage.from(BUCKET)
        .upload(path, file, { contentType: file.type || "application/octet-stream", upsert: false });
      if (uploadError) {
        setError(uploadError.message);
        continue;
      }
      let textContent = "";
      if ((file.type === "text/plain" || file.type === "text/csv" || /\.(txt|csv)$/i.test(file.name)) && file.size <= 100000) {
        textContent = await file.text();
      }
      added.push({ id: path, name: file.name, size: file.size, type: file.type, textContent });
    }
    setPendingFiles((current) => [...current, ...added]);
    setUploading(false);
  }

  async function sendMessage() {
    const text = message.trim();
    if ((!text && pendingFiles.length === 0) || loading || !session) return;
    const attachmentContext = pendingFiles.map((file) =>
      file.textContent
        ? "\\n\\n[Text from attached file: " + file.name + "]\\n" + file.textContent
        : "\\n\\n[Attached file saved in private library: " + file.name + ". This file is attached to this chat, but its contents are not yet readable by the AI.]"
    ).join("");
    const userContent = (text || "Please see my attached file(s).") + attachmentContext;
    const nextMessages = [...messages, { role: "user", content: userContent }];
    setMessages(nextMessages);
    setMessage("");
    setPendingFiles([]);
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ messages: nextMessages })
      });
      const responseText = await response.text();
      let result;
      try { result = JSON.parse(responseText); }
      catch { throw new Error("The AI server returned an invalid response. Please try again."); }
      if (!response.ok) throw new Error(result.error || "The AI service is unavailable.");
      if (!result.reply) throw new Error("The AI server did not return a reply. Please try again.");
      setMessages([...nextMessages, { role: "assistant", content: result.reply }]);
    } catch (err) {
      setError(err.message || "Unable to connect. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function signOut() {
    if (supabase) await supabase.auth.signOut();
    setMessages([]);
    setPage("AI Chat");
  }

  if (!session) return <Auth onLogin={setSession} />;

  const isAdmin = session.user.app_metadata?.role === "admin";
  const canViewAdmin = isAdmin || session.user.email === "bellanisky@gmail.com";
  const menu = ["AI Chat", "Browser", "Power Research", "Coding", "Creative Studio", "My Account", "Wallet", ...(canViewAdmin ? ["Admin Dashboard"] : [])];

  return (
    <div className="app">
      <header className="topbar">
        <button className="brand-button" onClick={() => setPage("AI Chat")} aria-label="DivaLiskid AI home">
          <span className="brand-mark">D</span><span>DivaLiskid AI</span>
        </button>
        <div className="topbar-right"><span className="status">AI workspace</span></div>
      </header>
      <div className="workspace">
        <aside className={sidebarOpen ? "sidebar sidebar-open" : "sidebar"}>
          <button className="new-chat-button" onClick={() => { setMessages([]); setPage("AI Chat"); setPendingFiles([]); setSidebarOpen(false); }}>＋ <span>New chat</span></button>
          <nav className="navigation" aria-label="Main navigation">
            {menu.map((item) => <button key={item} className={page === item ? "active" : ""} onClick={() => { setPage(item); setSidebarOpen(false); }}>{item === "AI Chat" ? "◉" : item === "Browser" ? "◎" : item === "Power Research" ? "⌕" : item === "Coding" ? "⌘" : item === "Creative Studio" ? "✧" : item === "My Account" ? "◌" : item === "Wallet" ? "▤" : "▣"} <span>{item}</span></button>)}
          </nav>
          <div className="sidebar-bottom"><span>{session.user.email}</span><button onClick={signOut}>Sign out</button></div>
        </aside>

        <main className={page === "AI Chat" ? "main chat-main" : "main"}>
          {page === "AI Chat" && <section className="chat-workspace">
            <div className="chat-heading"><span className="assistant-avatar">D</span><div><h1>DivaLiskid AI</h1><p>Your intelligent assistant</p></div></div>
            <div className="messages">
              {messages.length === 0 && <div className="welcome-prompt"><h2>What can I help with?</h2><p>Ask anything, explore an idea, or attach a file to get started.</p></div>}
              {messages.map((item, index) => <div className={`message ${item.role === "user" ? "user-message" : "assistant-message"}`} key={index}>
                {item.role === "assistant" && <span className="assistant-avatar small-avatar">D</span>}
                <div className="message-body"><strong>{item.role === "user" ? "You" : "DivaLiskid AI"}</strong><p>{item.content}</p></div>
              </div>)}
              {loading && <div className="thinking"><span className="assistant-avatar small-avatar">D</span><span>DivaLiskid AI is thinking…</span></div>}
              <div ref={messageEndRef} />
            </div>
            <div className="composer-area">
              {pendingFiles.length > 0 && <div className="pending-files">{pendingFiles.map((file) => <div className="file-chip" key={file.id}><span>📎</span><span className="file-chip-name">{file.name}</span><button aria-label={"Remove " + file.name} onClick={() => setPendingFiles((items) => items.filter((item) => item.id !== file.id))}>×</button></div>)}</div>}
              <div className="composer">
                <input ref={fileInputRef} className="file-input-hidden" type="file" multiple accept="*/*" onChange={addAttachments} />
                <button className="attach-button" type="button" title="Attach files (PDF, documents, images and more)" aria-label="Attach files" onClick={() => fileInputRef.current?.click()} disabled={uploading || loading}>＋</button>
                <textarea value={message} onChange={(e) => setMessage(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }} placeholder="Message DivaLiskid AI" rows={1} disabled={loading} />
                <button className="send-button" onClick={sendMessage} disabled={loading || uploading || (!message.trim() && pendingFiles.length === 0)} aria-label="Send message">{loading ? "…" : "↑"}</button>
              </div>
              {uploading && <p className="composer-hint">Uploading attachments securely…</p>}
              {error && <p className="attachment-error" role="alert">{error}</p>}
              <p className="composer-hint">Enter to send · Shift + Enter for a new line · Files are stored privately</p>
            </div>
          </section>}

          {page === "Browser" && <Browser />}
          {page === "Wallet" && <Wallet />}
          {page === "Admin Dashboard" && canViewAdmin && <AdminDashboard />}
          {page === "My Account" && <section className="content-panel"><h1>My Account</h1><p>Email: {session.user.email}</p><p>Account created: {new Date(session.user.created_at).toLocaleDateString()}</p><button onClick={() => setPage("Wallet")}>Open Wallet</button></section>}
          {page === "Home" && <section className="content-panel"><h1>Welcome to DivaLiskid AI</h1><p>Your all-in-one AI workspace.</p><button onClick={() => setPage("AI Chat")}>Start a new chat</button></section>}
          {!["AI Chat","Browser","Wallet","Admin Dashboard","My Account","Home"].includes(page) && <section className="content-panel"><h1>{page}</h1><p>Your {page.toLowerCase()} workspace is being prepared.</p></section>}
        </main>
      </div>
    </div>
  );
}

export default App;
