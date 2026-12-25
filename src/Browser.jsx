import React, { useEffect, useState } from "react";

export default function Browser() {
  const [address, setAddress] = useState("");
  const [currentUrl, setCurrentUrl] = useState("");
  const [tabs, setTabs] = useState([{ id: 1, title: "New Tab", url: "" }]);
  const [activeTab, setActiveTab] = useState(1);
  const [bookmarks, setBookmarks] = useState(() => { try { return JSON.parse(localStorage.getItem("divaliskid-browser-bookmarks") || "[]"); } catch { return []; } });
  const [history, setHistory] = useState(() => { try { return JSON.parse(localStorage.getItem("divaliskid-browser-history") || "[]"); } catch { return []; } });
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => { localStorage.setItem("divaliskid-browser-bookmarks", JSON.stringify(bookmarks)); }, [bookmarks]);
  useEffect(() => { localStorage.setItem("divaliskid-browser-history", JSON.stringify(history.slice(0, 100))); }, [history]);
  const active = tabs.find(tab => tab.id === activeTab);

  function navigate(value) {
    const input = value.trim();
    if (!input) return;
    const destination = /^https?:\/\//i.test(input) ? input : input.includes(".") && !input.includes(" ") ? "https://" + input : "https://www.google.com/search?q=" + encodeURIComponent(input);
    setCurrentUrl(destination); setAddress(destination);
    setTabs(previous => previous.map(tab => tab.id === activeTab ? { ...tab, title: input, url: destination } : tab));
    setHistory(previous => [{ title: input, url: destination }, ...previous.filter(item => item.url !== destination)]);
  }
  function newTab() {
    const id = Date.now(); setTabs(previous => [...previous, { id, title: "New Tab", url: "" }]); setActiveTab(id); setCurrentUrl(""); setAddress("");
  }
  function selectTab(tab) { setActiveTab(tab.id); setCurrentUrl(tab.url); setAddress(tab.url); }
  function closeTab(id) {
    if (tabs.length === 1) { const next = { id: Date.now(), title: "New Tab", url: "" }; setTabs([next]); setActiveTab(next.id); setCurrentUrl(""); setAddress(""); return; }
    const remaining = tabs.filter(tab => tab.id !== id); setTabs(remaining);
    if (activeTab === id) { const next = remaining[0]; setActiveTab(next.id); setCurrentUrl(next.url); setAddress(next.url); }
  }
  function saveBookmark() {
    if (!currentUrl) return;
    setBookmarks(previous => previous.some(item => item.url === currentUrl) ? previous : [...previous, { title: active?.title || currentUrl, url: currentUrl }]);
  }

  return <section className="browser-workspace">
    <div className="browser-toolbar">
      <div className="browser-tabs">{tabs.map(tab => <div className={activeTab === tab.id ? "browser-tab active" : "browser-tab"} key={tab.id}><button onClick={() => selectTab(tab)}>{tab.title.slice(0,18)}</button><button className="tab-close" onClick={() => closeTab(tab.id)}>×</button></div>)}<button className="browser-add-tab" onClick={newTab}>＋</button></div>
      <form className="browser-address" onSubmit={event => { event.preventDefault(); navigate(address); }}>
        <span className="browser-lock">⌕</span><input value={address} onChange={event => setAddress(event.target.value)} placeholder="Search Google or enter a website address"/><button type="submit">Go</button>
      </form>
      <div className="browser-actions"><button onClick={() => { if (currentUrl) setReloadToken(value => value + 1); }} disabled={!currentUrl}>↻ Refresh</button><button onClick={saveBookmark}>☆ Bookmark</button><button onClick={() => currentUrl && window.open(currentUrl, "_blank", "noopener,noreferrer")}>Open separately ↗</button></div>
    </div>
    <div className="browser-viewer">{currentUrl ? <iframe key={currentUrl + "-" + reloadToken} src={currentUrl} title="DivaLiskid Browser" referrerPolicy="strict-origin-when-cross-origin" allow="fullscreen"/> : <div className="browser-home"><div className="browser-logo">D</div><h1>Explore the web</h1><p>Search for anything or enter a website address above.</p><div className="browser-shortcuts"><button onClick={() => navigate("https://www.google.com")}>Google</button><button onClick={() => navigate("https://www.wikipedia.org")}>Wikipedia</button><button onClick={() => navigate("https://www.youtube.com")}>YouTube</button></div></div>}</div>
    <div className="browser-footer"><div><strong>Bookmarks</strong>{bookmarks.length ? bookmarks.slice(0,4).map(item => <button key={item.url} onClick={() => navigate(item.url)}>{item.title}</button>) : <span>None yet</span>}</div><div><strong>Recent</strong>{history.length ? history.slice(0,4).map(item => <button key={item.url} onClick={() => navigate(item.url)}>{item.title}</button>) : <span>No recent pages</span>}</div><small>Some websites block in-app display. Internet data is supplied by your network provider.</small></div>
  </section>;
}
