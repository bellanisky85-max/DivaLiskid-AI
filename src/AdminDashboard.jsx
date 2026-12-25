import React, { useState } from "react";

const panel = { background: "#fff", border: "1px solid #e8e8e8", borderRadius: 16, padding: 18 };
const muted = { color: "#737373", fontSize: 13 };
const primary = { border: "1px solid #171717", borderRadius: 10, padding: "10px 14px", background: "#171717", color: "#fff", fontWeight: 600, cursor: "pointer" };
const secondary = { ...primary, background: "#fff", color: "#171717" };

export default function AdminDashboard({ design = {} }) {
  const [recording, setRecording] = useState("idle");
  const [controlRequest, setControlRequest] = useState("not-requested");
  const [message, setMessage] = useState("");

  const recordingLabel = recording === "live" ? "LIVE · PREVIEW" : recording === "paused" ? "PAUSED · PREVIEW" : "WAITING FOR DEVICE";
  const recordingColor = recording === "live" ? "#ef4444" : recording === "paused" ? "#f59e0b" : "#a3a3a3";

  function setDemoRecording(next) {
    setRecording(next);
    setMessage("Preview control only. No phone is connected and no screen is being captured.");
  }

  function requestControl() {
    setControlRequest("pending");
    setMessage("Control request preview created. In production, the phone owner must approve the session on-device before any remote input is enabled.");
  }

  return (
    <section className="admin-dashboard" data-admin-layout={design.adminLayout || "sidebar"} style={{ display: "grid", gap: 18 }}>
      <div style={{ ...panel, background: "#171717", color: "#fff", borderColor: "#171717" }}>
        <p style={{ color: "#c7c7c7", fontSize: 12, letterSpacing: 1, textTransform: "uppercase" }}>DivaLiskid AI · Administration</p>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <div>
            <h2 style={{ fontSize: 27, margin: "8px 0" }}>Control Centre</h2>
            <p style={{ color: "#c7c7c7", fontSize: 13 }}>Live support, device permissions and service health</p>
          </div>
          <span style={{ border: "1px solid #555", borderRadius: 999, padding: "7px 11px", fontSize: 12 }}>DESIGN PREVIEW</span>
        </div>
      </div>

      <div style={{ ...panel, borderColor: "#e5c98b", background: "#fffaf0" }}>
        <strong style={{ color: "#7a4b00" }}>Live connection is not enabled yet</strong>
        <p style={{ ...muted, marginTop: 7, lineHeight: 1.6, color: "#765a2d" }}>
          This is the dashboard interface preview. A real live video feed and remote-support session need a native Android capture service, secure streaming backend, authenticated admin roles and explicit approval on the user's phone. Android's recording indicator stays visible, and the user can end the session at any time.
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))", gap: 10 }}>
        {[
          ["Enrolled devices", "—", "Device service not connected"],
          ["Online devices", "—", "Live status unavailable"],
          ["Active screen shares", "0", "No live feed connected"],
          ["Pending approvals", controlRequest === "pending" ? "1" : "0", "Preview only"]
        ].map(([label, value, note]) => (
          <div key={label} style={panel}>
            <p style={muted}>{label}</p>
            <strong style={{ display: "block", fontSize: 27, margin: "8px 0" }}>{value}</strong>
            <p style={{ ...muted, fontSize: 11 }}>{note}</p>
          </div>
        ))}
      </div>

      <div style={panel}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
          <div>
            <h3>Live device screen</h3>
            <p style={muted}>Video-style viewer for an owner-approved screen-share session</p>
          </div>
          <span style={{ color: recordingColor, fontSize: 12, fontWeight: 800 }}>● {recordingLabel}</span>
        </div>
        <div style={{ position: "relative", width: "100%", aspectRatio: "16 / 9", background: "#101010", borderRadius: 13, overflow: "hidden", display: "grid", placeItems: "center", color: "#fff", textAlign: "center", padding: 20 }}>
          <div>
            <div style={{ fontSize: 34, marginBottom: 10 }}>▣</div>
            <strong style={{ display: "block" }}>No device stream connected</strong>
            <p style={{ color: "#bdbdbd", fontSize: 12, marginTop: 7, lineHeight: 1.5 }}>When a user approves screen sharing, their live screen appears here as a video stream.</p>
          </div>
          <span style={{ position: "absolute", left: 12, top: 12, background: "#292929", padding: "5px 8px", borderRadius: 6, fontSize: 10, letterSpacing: 1 }}>SCREEN VIEWER</span>
          <span style={{ position: "absolute", right: 12, bottom: 12, color: "#ddd", fontSize: 11 }}>00:00</span>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 13 }}>
          <button style={primary} onClick={() => setDemoRecording("live")}>Preview recording</button>
          <button style={secondary} disabled={recording !== "live"} onClick={() => setDemoRecording("paused")}>Pause</button>
          <button style={secondary} disabled={recording !== "paused"} onClick={() => setDemoRecording("live")}>Continue</button>
          <button style={secondary} disabled={recording === "idle"} onClick={() => setDemoRecording("idle")}>Stop</button>
        </div>
        <p style={{ ...muted, marginTop: 10 }}>These buttons demonstrate the interface only; they do not start or control a real recording.</p>
      </div>

      <div style={panel}>
        <h3 style={{ marginBottom: 5 }}>Remote assistance</h3>
        <p style={muted}>Request a temporary, user-approved support session. No silent control or hidden input.</p>
        <div style={{ display: "flex", gap: 9, alignItems: "center", flexWrap: "wrap", marginTop: 13 }}>
          <button style={primary} onClick={requestControl}>Request user approval</button>
          <span style={{ ...muted, fontWeight: 600 }}>{controlRequest === "pending" ? "Approval pending (preview)" : "No session requested"}</span>
        </div>
        <p style={{ ...muted, marginTop: 10, lineHeight: 1.6 }}>After approval, a future Android remote-support service can offer limited actions such as guided navigation or taps, with an on-screen session banner, a persistent stop control and a complete audit log. Protected screens and sensitive actions remain unavailable.</p>
      </div>

      <div style={panel}>
        <h3 style={{ marginBottom: 12 }}>Administration tools</h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 10 }}>
          {[
            ["User & role management", "Invite admins and assign least-privilege roles"],
            ["Device enrollment", "Register and revoke trusted devices"],
            ["Permission registry", "Review granted and revoked permissions"],
            ["Audit log", "Record every admin action and support session"],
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
      {message && <p role="status" style={{ ...muted, padding: 12, borderRadius: 10, background: "#f5f5f5" }}>{message}</p>}
    </section>
  );
}
