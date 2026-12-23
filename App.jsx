import React, { useState, useEffect } from "react";
import Wallet from "./Wallet.jsx";
import Auth from "./Auth.jsx";
import { supabase } from "./supabase.js";

function App() {
  const [page, setPage] = useState("Home");
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [session, setSession] = useState(null);
  const [checking, setChecking] = useState(true);

  const menu = [
    "Home",
    "AI Chat",
    "Power Research",
    "Coding",
    "Creative Studio",
    "My Account",
    "Wallet"
  ];

  useEffect(() => {
    if (!supabase) {
      setChecking(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setChecking(false);
    });

    const { data } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        setSession(newSession);
      }
    );

    return () => data.subscription.unsubscribe();
  }, []);

  function sendMessage() {
    if (!message.trim()) return;

    setMessages((previous) => [
      ...previous,
      { role: "You", text: message }
    ]);

    setMessage("");
  }

  async function signOut() {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setPage("Home");
  }

  if (checking) {
    return <div className="main">Loading DivaLiskid AI...</div>;
  }

  if (!session) {
    return <Auth onLogin={setSession} />;
  }

  const user = session.user;

  return (
    <div className="app">
      <header className="topbar">
        <h2>👑 DivaLiskid AI</h2>
        <span className="status">Your AI workspace</span>
      </header>

      <main className="main">
        <p className="status">
          Signed in: {user.email}
        </p>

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
          <button onClick={signOut}>Sign out</button>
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
              <button onClick={sendMessage}>Send</button>
            </div>

            <small>
              Real AI responses will be enabled when we
              connect the AI service.
            </small>
          </section>
        )}

        {page === "My Account" && (
          <section className="chat">
            <h2>👤 My Account</h2>
            <p>Manage your DivaLiskid AI account.</p>

            <div className="feature">
              <h3>Account email</h3>
              <p>{user.email}</p>
            </div>

            <div className="feature">
              <h3>Account ID</h3>
              <p>{user.id}</p>
            </div>

            <div className="feature">
              <h3>Account created</h3>
              <p>
                {new Date(user.created_at).toLocaleDateString()}
              </p>
            </div>

            <div className="feature">
              <h3>Account status</h3>
              <p>
                {user.email_confirmed_at
                  ? "Email confirmed"
                  : "Email confirmation pending"}
              </p>
            </div>

            <button onClick={() => setPage("Wallet")}>
              Open My Wallet
            </button>

            <button onClick={signOut}>
              Sign out of account
            </button>
          </section>
        )}

        {page === "Wallet" && <Wallet />}

        {page !== "Home" &&
          page !== "AI Chat" &&
          page !== "Wallet" &&
          page !== "My Account" && (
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
