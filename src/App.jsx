
import React, { useState } from "react";

function App() {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);

  function sendMessage() {
    if (!message.trim()) return;

    setMessages([
      ...messages,
      { role: "user", text: message }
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
        <section className="welcome">
          <div className="crown">👑</div>
          <h1>Welcome to DivaLiskid AI</h1>
          <p>
            One intelligent workspace for chatting,
            researching, writing and building.
          </p>
        </section>

        <section className="features">
          <div className="feature">
            <span>💬</span>
            <h3>AI Chat</h3>
            <p>Ask questions and explore ideas.</p>
          </div>

          <div className="feature">
            <span>🔎</span>
            <h3>Power Research</h3>
            <p>Research topics and discover information.</p>
          </div>

          <div className="feature">
            <span>💻</span>
            <h3>Coding</h3>
            <p>Build websites and write code.</p>
          </div>

          <div className="feature">
            <span>🎨</span>
            <h3>Creative Studio</h3>
            <p>Explore creative ideas and designs.</p>
          </div>
        </section>

        <section className="chat">
          <h2>Start a conversation</h2>

          <div className="messages">
            {messages.length === 0 ? (
              <p className="empty">
                Your conversation will appear here.
              </p>
            ) : (
              messages.map((item, index) => (
                <div className="message" key={index}>
                  <strong>You</strong>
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
            AI responses will be enabled when we connect the AI service.
          </small>
        </section>
      </main>
    </div>
  );
}

export default App;
