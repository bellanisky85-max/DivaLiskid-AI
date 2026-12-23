
import React, { useState } from "react";
import Wallet from "./Wallet.jsx";

function App() {
  const [page, setPage] = useState("Home");
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);

  const menu = [
    "Home",
    "AI Chat",
    "Power Research",
    "Coding",
    "Creative Studio",
    "My Account",
    "Wallet"
  ];

  function sendMessage() {
    if (!message.trim()) return;

    setMessages([
      ...messages,
      { role: "You", text: message }
    ]);

    setMessage("");
  }

  return (
    <div className="app">
      <header className="topbar">
        <h2>👑 DivaLiskid AI</h2>
        <span className="status">Your AI workspace</span>
      </header>

      <main className="main">
        <nav className="navigation">
          {menu.map((item) => (
            <button
              key={item}
              className={page === item ? "active" : ""}
              onClick={() => setPage(item)}
            >
              {item}
            </button>
          ))}
        </nav>

        <section className="welcome">
          <div className="crown">👑</div>
          <h1>
            {page === "Home"
              ? "Welcome to DivaLiskid AI"
              : page}
          </h1>
          <p>
            One intelligent workspace for chatting,
            researching, writing and building.
          </p>
        </section>

        {page === "Home" && (
          <section className="features">
            {menu.slice(1).map((item) => (
              <button
                className="feature"
                key={item}
                onClick={() => setPage(item)}
              >
                <h3>{item}</h3>
                <p>
                  Open your {item.toLowerCase()} workspace.
                </p>
              </button>
            ))}
          </section>
        )}

        {page === "AI Chat" && (
          <section className="chat">
            <h2>Chat with DivaLiskid AI</h2>

            <div className="messages">
              {messages.length === 0 ? (
                <p className="empty">
                  Your conversation will appear here.
                </p>
              ) : (
                messages.map((item, index) => (
                  <div className="message" key={index}>
                    <strong>{item.role}</strong>
                    <p>{item.text}</p>
                  </div>
                ))
              )}
            </div>

            <div className="input-area">
              <input
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") sendMessage();
                }}
                placeholder="Ask DivaLiskid AI anything..."
              />

              <button onClick={sendMessage}>
                Send
              </button>
            </div>

            <small>
              AI responses will be enabled when we connect
              the AI service.
            </small>
          </section>
        )}

        {page === "Wallet" && <Wallet />}

        {page !== "Home" &&
          page !== "AI Chat" &&
          page !== "Wallet" && (
            <section className="chat">
              <h2>{page}</h2>
              <p className="empty">
                Your {page.toLowerCase()} workspace
                is being prepared.
              </p>
            </section>
          )}

        <footer>
          DivaLiskid AI · One workspace. Many possibilities.
        </footer>
      </main>
    </div>
  );
}

export default App;
