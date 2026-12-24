import React, { useEffect, useState } from "react";
import Wallet from "./Wallet.jsx";
import Auth from "./Auth.jsx";
import Browser from "./Browser.jsx";
import AdminDashboard from "./AdminDashboard.jsx";
import Attachments from "./Attachments.jsx";
import { supabase } from "./supabase.js";

function App() {
  const [page, setPage] = useState("Home");
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
    });

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        setSession(newSession);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  async function sendMessage() {
    const text = message.trim();

    if (!text || loading || !session) return;

    const nextMessages = [
      ...messages,
      { role: "user", content: text }
    ];

    setMessages(nextMessages);
    setMessage("");
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
          messages: nextMessages
        })
      });

      const responseText = await response.text();
      let result;

      try {
        result = JSON.parse(responseText);
      } catch {
        throw new Error(
          "The AI server returned an invalid response. Please try again."
        );
      }

      if (!response.ok) {
        throw new Error(
          result.error || "The AI service is unavailable."
        );
      }

      if (!result.reply) {
        throw new Error(
          "The AI server did not return a reply. Please try again."
        );
      }

      setMessages([
        ...nextMessages,
        {
          role: "assistant",
          content: result.reply
        }
      ]);
    } catch (err) {
      setError(
        err.message || "Unable to connect. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function signOut() {
    if (supabase) {
      await supabase.auth.signOut();
    }

    setMessages([]);
    setPage("Home");
  }

  if (!session) {
    return <Auth onLogin={setSession} />;
  }

  // Admin access must be assigned in trusted Supabase app_metadata.
  // Never grant administrator access from editable user_metadata.
  const isAdmin = session.user.app_metadata?.role === "admin";
  const canViewAdminPreview = isAdmin || session.user.email === "bellanisky85@gmail.com";

  const menu = [
    "Home",
    "AI Chat",
    "Attachments",
    "Browser",
    "Power Research",
    "Coding",
    "Creative Studio",
    "My Account",
    "Wallet",
    ...(canViewAdminPreview ? ["Admin Dashboard"] : [])
  ];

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

        {page === "Home" && (
          <>
            <section className="welcome">
              <div className="crown">👑</div>
              <h1>Welcome to DivaLiskid AI</h1>
              <p>
                One intelligent workspace for chatting,
                browsing, researching, writing and building.
              </p>
            </section>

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
          </>
        )}

        {page === "AI Chat" && (
          <section className="chat">
            <h2>Chat with DivaLiskid AI</h2>

            <div className="messages">
              {messages.length === 0 && (
                <p className="empty">
                  Hello! What would you like help with today?
                </p>
              )}

              {messages.map((item, index) => (
                <div className={`message ${item.role === "user" ? "user-message" : "assistant-message"}`} key={index}>
                  <strong>
                    {item.role === "user"
                      ? "You"
                      : "DivaLiskid AI"}
                  </strong>
                  <p>{item.content}</p>
                </div>
              ))}

              {loading && (
                <p className="empty">
                  DivaLiskid AI is thinking...
                </p>
              )}
            </div>

            {error && (
              <p role="alert">{error}</p>
            )}

            <div className="input-area">
              <input
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") sendMessage();
                }}
                placeholder="Ask DivaLiskid AI anything..."
                disabled={loading}
              />

              <button
                onClick={sendMessage}
                disabled={loading || !message.trim()}
              >
                {loading ? "Please wait..." : "Send"}
              </button>
            </div>

            <small>
              Your AI assistant is connected through a secure
              Cloudflare server.
            </small>
          </section>
        )}

        {page === "Attachments" && <Attachments user={session.user} />}

        {page === "Browser" && <Browser />}

        {page === "Wallet" && <Wallet />}

        {page === "Admin Dashboard" && canViewAdminPreview && <AdminDashboard />}

        {page === "My Account" && (
          <section className="chat">
            <h2>My Account</h2>
            <p>Email: {session.user.email}</p>
            <p>User ID: {session.user.id}</p>
            <p>
              Account created:{" "}
              {new Date(
                session.user.created_at
              ).toLocaleDateString()}
            </p>

            <button onClick={() => setPage("Wallet")}>
              Open Wallet
            </button>

            <button onClick={signOut}>
              Sign Out
            </button>
          </section>
        )}

        {page !== "Home" &&
          page !== "AI Chat" &&
          page !== "Attachments" &&
          page !== "Browser" &&
          page !== "Wallet" &&
          page !== "My Account" &&
          page !== "Admin Dashboard" && (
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
