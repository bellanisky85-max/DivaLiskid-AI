import React, { useState } from "react";

const panel = { background: "#fff", border: "1px solid #e8e8e8", borderRadius: 16, padding: 18 };
const muted = { color: "#737373", fontSize: 13 };
const button = { border: "1px solid #171717", borderRadius: 10, padding: "9px 13px", background: "#171717", color: "#fff", fontWeight: 600, cursor: "pointer" };

export default function AdminDashboard() {
  const [demoStatus, setDemoStatus] = useState("idle");
  const [showDemo, setShowDemo] = useState(false);
  const [notice, setNotice] = useState("");

  const statusLabel = demoStatus === "recording" ? "Recording (demo)" : demoStatus === "paused" ? "Paused (demo)" : "Not recording";
  const statusColor = demoStatus === "recording" ? "#b42318" : demoStatus === "paused" ? "#a15c00" : "#737373";

  function updateDemo(next) {
    setDemoStatus(next);
    setNotice("Demo preview only — no screen is being captured and no device command was sent.");
  }

  return (
    <section style={{ display: "grid", gap: 18 }}>
      <div style={{ ...panel, background: "#171717", color: "#fff", borderColor: "#171717" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <div>
            <p style={{ color: "#c7c7c7", fontSize: 12, letterSpacing: 1, textTransform: "uppercase" }}>DivaLiskid AI · Administration</p>
            <h2 style={{ fontSize: 27, margin: "8px 0" }}>Control Centre</h2>
            <p style={{ color: "#c7c7c7", fontSize: 13 }}>Device management, consent and service health</p>
          </div>
          <span style={{ border: "1px solid #555", borderRadius: 999, padding: "7px 11px", fontSize: 12 }}>PREVIEW MODE</span>
        </div>
      </div>

      <div style={{ ...panel, borderColor: "#e5c98b", background: "#fffaf0" }}>
        <strong style={{ color: "#7a4b00" }}>Important: dashboard preview</strong>
        <p style={{ ...muted, marginTop: 7, lineHeight: 1.6, color: "#765a2d" }}>
          This screen is a front-end preview. It does not connect to enrolled phones, capture screens, or send remote commands. Live device controls require a secured backend, verified administrator roles, device-owner consent and Android's visible screen-capture permission.
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))", gap: 10 }}>
        {[
          ["Enrolled devices", "—", "Connect device service"],
          ["Online devices", "—", "Live status unavailable"],
          ["Active recordings", "—", "No live feed connected"],
          ["Security alerts", "—", "Audit service pending"]
        ].map(([label, value, note]) => (
          <div key={label} style={panel}>
            <p style={muted}>{label}</p>
            <strong style={{ display: "block", fontSize: 27, margin: "8px 0" }}>{value}</strong>
            <p style={{ ...muted, fontSize: 11 }}>{note}</p>
          </div>
        ))}
      </div>

      <div style={panel}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <div>
            <h3 style={{ marginBottom: 5 }}>Device activity</h3>
            <p style={muted}>Only consented, supported device events will appear here.</p>
          </div>
          <span style={{ ...muted, border: "1px solid #ddd", borderRadius: 999, padding: "6px 9px" }}>No devices connected</span>
        </div>
        <div style={{ marginTop: 16, padding: 18, border: "1px dashed #d4d4d4", borderRadius: 12, textAlign: "center" }}>
          <p style={{ fontWeight: 600 }}>No device activity yet</p>
          <p style={{ ...muted, marginTop: 6 }}>Enroll a device and configure explicit permissions to populate this area.</p>
        </div>
      </div>

      <div style={panel}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <div>
            <h3 style={{ marginBottom: 5 }}>Screen recording controls</h3>
            <p style={muted}>Remote pause and stop controls for consented devices.</p>
          </div>
          <span style={{ color: statusColor, fontWeight: 700, fontSize: 12 }}>{statusLabel}</span>
        </div>
        <div style={{ marginTop: 14, display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button style={button} onClick={() => { setShowDemo(true); updateDemo("recording"); }}>Preview start</button>
          <button style={{ ...button, background: "#fff", color: "#171717" }} disabled={!showDemo || demoStatus !== "recording"} onClick={() => updateDemo("paused")}>Pause</button>
          <button style={{ ...button, background: "#fff", color: "#171717" }} disabled={!showDemo || demoStatus !== "paused"} onClick={() => updateDemo("recording")}>Resume</button>
          <button style={{ ...button, background: "#fff", color: "#171717" }} disabled={!showDemo || demoStatus === "idle"} onClick={() => updateDemo("idle")}>Stop</button>
        </div>
        {notice && <p role="status" style={{ ...muted, marginTop: 12, color: "#765a2d" }}>{notice}</p>}
        <p style={{ ...muted, marginTop: 12, lineHeight: 1.6 }}>Android requires the device owner to approve screen capture and keeps its system recording indicator visible. The owner can stop capture or revoke access at any time.</p>
      </div>

      <div style={panel}>
        <h3 style={{ marginBottom: 12 }}>Administration tools</h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 10 }}>
          {[
            ["User & role management", "Invite admins and assign least-privilege roles"],
            ["Device enrollment", "Register and revoke trusted devices"],
            ["Permission registry", "Review granted and revoked permissions"],
            ["Audit log", "Record every admin action and device command"],
            ["Security centre", "Review sign-in and device security alerts"],
            ["Storage & retention", "Set secure retention and deletion policies"],
            ["AI model settings", "Manage enabled models and service limits"],
            ["Backups & recovery", "Review backup status and recovery options"]
          ].map(([name, description]) => (
            <div key={name} style={{ border: "1px solid #ededed", borderRadius: 12, padding: 13 }}>
              <strong style={{ fontSize: 14 }}>{name}</strong>
              <p style={{ ...muted, marginTop: 6, lineHeight: 1.5 }}>{description}</p>
              <span style={{ display: "inline-block", marginTop: 9, fontSize: 11, color: "#737373" }}>Backend integration pending</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
