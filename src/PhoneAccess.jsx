import React, { useEffect, useState } from "react";

const initial = { microphone: "unknown", notifications: "unknown", location: "unknown" };

export default function PhoneAccess() {
  const [permissions, setPermissions] = useState(initial);
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");

  async function refresh() {
    const next = { ...initial };
    if (navigator.permissions?.query) {
      for (const name of ["microphone", "notifications", "geolocation"]) {
        try {
          const result = await navigator.permissions.query({ name });
          const key = name === "geolocation" ? "location" : name;
          next[key] = result.state;
        } catch {}
      }
    }
    setPermissions(next);
  }

  useEffect(() => { refresh(); }, []);

  async function requestMicrophone() {
    setBusy("microphone"); setNotice("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(track => track.stop());
      setPermissions(p => ({ ...p, microphone: "granted" }));
      setNotice("Microphone access is enabled. You can use voice recording and voice input.");
    } catch (error) {
      setNotice(error.name === "NotAllowedError" ? "Microphone permission was denied. Enable it in your browser or Android app settings." : (error.message || "Could not access the microphone."));
      await refresh();
    } finally { setBusy(""); }
  }

  async function requestNotifications() {
    setBusy("notifications"); setNotice("");
    if (!("Notification" in window)) { setNotice("This browser does not support web notifications."); setBusy(""); return; }
    try {
      const result = await Notification.requestPermission();
      setPermissions(p => ({ ...p, notifications: result }));
      setNotice(result === "granted" ? "Notifications are enabled for this browser." : "Notifications were not enabled. You can change this in site settings.");
    } catch (error) { setNotice(error.message || "Could not request notifications."); }
    finally { setBusy(""); }
  }

  function requestLocation() {
    setBusy("location"); setNotice("");
    if (!navigator.geolocation) { setNotice("Location is not supported in this browser."); setBusy(""); return; }
    navigator.geolocation.getCurrentPosition(
      () => { setPermissions(p => ({ ...p, location: "granted" })); setNotice("Location permission granted. This page does not store your location."); setBusy(""); },
      error => { setNotice(error.code === 1 ? "Location permission was denied." : "Location could not be determined. Check device location settings."); refresh(); setBusy(""); },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
  }

  const status = value => value === "granted" ? "Allowed" : value === "denied" ? "Blocked" : value === "prompt" ? "Not yet allowed" : "Not checked";

  return <section className="phone-access-page">
    <div className="eyebrow">DEVICE CONNECTION · PRIVACY CONTROLS</div>
    <h1>Phone access & permissions</h1>
    <p className="phone-access-intro">Choose which device features DivaLiskid AI may use. Permissions are requested only when you tap an action; you can revoke them later in Android or browser settings.</p>
    <div className="phone-permission-grid">
      <article className="phone-permission-card">
        <span className="phone-permission-icon">🎙</span><h2>Microphone</h2><p>For voice recording, voice notes and speech input.</p><strong>{status(permissions.microphone)}</strong>
        <button disabled={busy === "microphone"} onClick={requestMicrophone}>{busy === "microphone" ? "Requesting…" : "Allow microphone"}</button>
      </article>
      <article className="phone-permission-card">
        <span className="phone-permission-icon">🔔</span><h2>Notifications</h2><p>For account alerts and app notifications supported by this browser.</p><strong>{status(permissions.notifications)}</strong>
        <button disabled={busy === "notifications"} onClick={requestNotifications}>{busy === "notifications" ? "Requesting…" : "Allow notifications"}</button>
      </article>
      <article className="phone-permission-card">
        <span className="phone-permission-icon">📍</span><h2>Location</h2><p>Only for location-aware features when you explicitly request them.</p><strong>{status(permissions.location)}</strong>
        <button disabled={busy === "location"} onClick={requestLocation}>{busy === "location" ? "Checking…" : "Allow location"}</button>
      </article>
    </div>
    <div className="phone-native-notice">
      <h2>Android phone activity</h2>
      <p><strong>Calls, SMS inbox, call history, contacts and background phone activity are not accessible from this website.</strong> They require a separately built Android application, explicit Android runtime permissions, and Google Play policy-compliant use. No phone activity is being read or monitored by this page.</p>
      <span>Native Android integration: Not connected yet</span>
    </div>
    {notice && <p className="phone-access-notice" role="status">{notice}</p>}
    <button className="phone-refresh" onClick={refresh}>Refresh permission status</button>
  </section>;
}
