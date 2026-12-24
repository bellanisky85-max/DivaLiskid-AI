import React, { useState } from "react";

export default function Browser() {
  const [address, setAddress] = useState("");
  const [currentUrl, setCurrentUrl] = useState("");
  const [tabs, setTabs] = useState([
    { id: 1, title: "New Tab", url: "" }
  ]);
  const [activeTab, setActiveTab] = useState(1);
  const [bookmarks, setBookmarks] = useState([]);
  const [history, setHistory] = useState([]);

  const active = tabs.find(tab => tab.id === activeTab);

  function navigate(value) {
    const input = value.trim();
    if (!input) return;

    let destination;

    if (/^https?:\/\//i.test(input)) {
      destination = input;
    } else if (
      input.includes(".") &&
      !input.includes(" ")
    ) {
      destination = "https://" + input;
    } else {
      destination =
        "https://www.google.com/search?q=" +
        encodeURIComponent(input);
    }

    setCurrentUrl(destination);
    setAddress(destination);

    setTabs(previous =>
      previous.map(tab =>
        tab.id === activeTab
          ? { ...tab, title: input, url: destination }
          : tab
      )
    );

    setHistory(previous => [
      { title: input, url: destination },
      ...previous.filter(item => item.url !== destination)
    ]);
  }

  function newTab() {
    const id = Date.now();
    setTabs(previous => [
      ...previous,
      { id, title: "New Tab", url: "" }
    ]);
    setActiveTab(id);
    setCurrentUrl("");
    setAddress("");
  }

  function selectTab(tab) {
    setActiveTab(tab.id);
    setCurrentUrl(tab.url);
    setAddress(tab.url);
  }

  function closeTab(id) {
    if (tabs.length === 1) {
      newTab();
      setTabs([{ id: Date.now(), title: "New Tab", url: "" }]);
      return;
    }

    const remaining = tabs.filter(tab => tab.id !== id);
    setTabs(remaining);

    if (activeTab === id) {
      const next = remaining[0];
      setActiveTab(next.id);
      setCurrentUrl(next.url);
      setAddress(next.url);
    }
  }

  function saveBookmark() {
    if (!currentUrl) return;

    setBookmarks(previous =>
      previous.some(item => item.url === currentUrl)
        ? previous
        : [
            ...previous,
            { title: active?.title || currentUrl, url: currentUrl }
          ]
    );
  }

  return (
    <section style={styles.browser}>
      <h2 style={styles.heading}>🌐 DivaLiskid Browser</h2>
      <p style={styles.subtitle}>
        Browse the web inside your AI workspace.
      </p>

      <div style={styles.tabs}>
        {tabs.map(tab => (
          <div
            key={tab.id}
            style={{
              ...styles.tab,
              background:
                activeTab === tab.id ? "#503078" : "#21152f"
            }}
          >
            <button
              style={styles.tabName}
              onClick={() => selectTab(tab)}
            >
              {tab.title.slice(0, 16)}
            </button>
            <button
              style={styles.close}
              onClick={() => closeTab(tab.id)}
            >
              ×
            </button>
          </div>
        ))}

        <button style={styles.newTab} onClick={newTab}>
          +
        </button>
      </div>

      <form
        style={styles.addressBar}
        onSubmit={event => {
          event.preventDefault();
          navigate(address);
        }}
      >
        <input
          style={styles.input}
          value={address}
          onChange={event => setAddress(event.target.value)}
          placeholder="Search Google or enter a website..."
        />
        <button style={styles.go} type="submit">
          Go
        </button>
      </form>

      <div style={styles.actions}>
        <button onClick={saveBookmark} style={styles.action}>
          ☆ Bookmark
        </button>
        <button
          onClick={() => {
            if (currentUrl) window.open(
              currentUrl,
              "_blank",
              "noopener,noreferrer"
            );
          }}
          style={styles.action}
        >
          Open separately ↗
        </button>
      </div>

      <div style={styles.viewer}>
        {currentUrl ? (
          <iframe
            key={currentUrl}
            src={currentUrl}
            title="DivaLiskid Browser"
            style={styles.frame}
            referrerPolicy="strict-origin-when-cross-origin"
            allow="fullscreen"
          />
        ) : (
          <div style={styles.welcome}>
            <div style={{ fontSize: 45 }}>🌐</div>
            <h3>Welcome to DivaLiskid Browser</h3>
            <p>Search the web or enter a website address above.</p>
          </div>
        )}
      </div>

      <div style={styles.lists}>
        <div>
          <h3>☆ Bookmarks</h3>
          {bookmarks.map(item => (
            <button
              key={item.url}
              style={styles.link}
              onClick={() => navigate(item.url)}
            >
              {item.title}
            </button>
          ))}
          {bookmarks.length === 0 && <p>No bookmarks yet.</p>}
        </div>

        <div>
          <h3>◷ Recent history</h3>
          {history.slice(0, 5).map(item => (
            <button
              key={item.url}
              style={styles.link}
              onClick={() => navigate(item.url)}
            >
              {item.title}
            </button>
          ))}
          {history.length === 0 && <p>No browsing history yet.</p>}
        </div>
      </div>

      <p style={styles.note}>
        Some websites block in-app display. Use “Open separately”
        when a website does not load here. Internet data charges
        are set by your network provider.
      </p>
    </section>
  );
}

const styles = {
  browser: {
    color: "white",
    background: "#170d29",
    border: "1px solid #392052",
    borderRadius: 16,
    padding: 16,
    width: "100%"
  },
  heading: { color: "#f5c75e", marginBottom: 8 },
  subtitle: { color: "#c8b8dc", marginBottom: 16 },
  tabs: {
    display: "flex",
    gap: 6,
    overflowX: "auto",
    marginBottom: 10
  },
  tab: {
    display: "flex",
    alignItems: "center",
    borderRadius: 8,
    padding: 5,
    minWidth: 90
  },
  tabName: {
    background: "transparent",
    color: "white",
    border: 0,
    flex: 1,
    padding: 6
  },
  close: {
    background: "transparent",
    color: "white",
    border: 0,
    fontSize: 18
  },
  newTab: {
    background: "#f5c75e",
    border: 0,
    borderRadius: 8,
    padding: "5px 13px"
  },
  addressBar: {
    display: "flex",
    gap: 8,
    marginBottom: 10
  },
  input: {
    flex: 1,
    minWidth: 0,
    padding: 12,
    borderRadius: 8,
    border: "1px solid #65418b",
    background: "#090014",
    color: "white"
  },
  go: {
    background: "#f5c75e",
    border: 0,
    borderRadius: 8,
    padding: "0 18px",
    fontWeight: "bold"
  },
  actions: {
    display: "flex",
    gap: 8,
    marginBottom: 12
  },
  action: {
    background: "#35204d",
    color: "white",
    border: 0,
    borderRadius: 7,
    padding: 9
  },
  viewer: {
    height: 430,
    background: "#090014",
    borderRadius: 10,
    overflow: "hidden"
  },
  frame: {
    width: "100%",
    height: "100%",
    border: 0,
    background: "white"
  },
  welcome: {
    textAlign: "center",
    padding: "100px 15px",
    color: "#c8b8dc"
  },
  lists: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 12,
    marginTop: 18
  },
  link: {
    display: "block",
    background: "transparent",
    border: 0,
    color: "#f5c75e",
    padding: "7px 0",
    textAlign: "left",
    overflowWrap: "anywhere"
  },
  note: {
    color: "#b9a9ce",
    fontSize: 12,
    marginTop: 16,
    lineHeight: 1.5
  }
};
