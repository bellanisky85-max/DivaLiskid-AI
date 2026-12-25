import React, { useState } from "react";
import { supabase } from "./supabase.js";

const featureGroups = [
  { title: "AI intelligence", items: [
    ["Power Research","Deep research plans, source review and structured reports.","Available through AI chat"],
    ["Coding","Write, explain and debug code and websites.","Available through AI chat"],
    ["Creative Studio","Develop writing, design concepts and creative ideas.","Available through AI chat"],
    ["Coding & App Builder","Plan, write, explain and debug code and websites.","Chat workspace"],
    ["AI Memory","A place to manage remembered preferences and project context.","Setup required"],
    ["Documents","Create, organize and work with documents and files.","File reading upgrade required"]
  ]},
  { title: "Create", items: [
    ["AI Image Studio","Plan image prompts and creative visual concepts.","Image provider required"],
    ["AI Video Studio","Create video briefs, reusable character profiles and submit generation requests to a connected video provider.","Studio interface added; provider connection required"],
    ["Audio Studio","Prepare voiceovers, scripts and audio concepts.","Audio provider required"]
  ]},
  { title: "Phone", items: [
    ["Phone Verification","Verify your own phone number using an OTP.","Supabase phone/SMS setup required"],
    ["Phone Assistant","Consent-based phone shortcuts and device actions.","Android app + permissions required"],
    ["Phone Access","Manage microphone, notification and location permissions; review Android integration requirements.","Permission controls available"]
  ]},
  { title: "Explore & business", items: [
    ["Built-in Browser","Open websites in the in-app browser.","Available"],
    ["Marketplace","Discover products and manage a future in-app marketplace.","Commerce integration required"],
    ["Finance & Wallet","Wallet interface and financial learning tools.","Provider / compliance setup required"],
    ["Publishing","Prepare app releases and store listings.","Developer accounts required"]
  ]},
  { title: "Administration", items: [
    ["Admin Dashboard","Manage app operations and user support transparently.","Admin access required"]
  ]}
];

export default function FeatureHub({ feature, onOpenChat, onOpenPhoneAccess }) {
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const allItems = featureGroups.flatMap(group => group.items);
  const selected = allItems.find(item => item[0] === feature);

  async function sendPhoneOtp() {
    setNotice("");
    if (!/^\+[1-9]\d{7,14}$/.test(phone.trim())) {
      setNotice("Enter your number in international format, for example +2348012345678.");
      return;
    }
    if (!supabase) { setNotice("Phone verification is not configured because the account service is unavailable."); return; }
    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ phone: phone.trim() });
      if (error) throw error;
      setOtpSent(true);
      setNotice("Verification code requested. Check your SMS. Delivery depends on the SMS provider configured by the app owner.");
    } catch (error) {
      setNotice(error.message || "Could not send a verification code. Phone auth and an SMS provider may need to be enabled in Supabase.");
    } finally { setBusy(false); }
  }

  async function verifyPhoneOtp() {
    setNotice("");
    if (!/^\d{4,8}$/.test(otp.trim())) { setNotice("Enter the verification code from your SMS."); return; }
    setBusy(true);
    try {
      const { error } = await supabase.auth.verifyOtp({ phone: phone.trim(), token: otp.trim(), type: "phone_change" });
      if (error) throw error;
      setNotice("Phone number verified successfully.");
      setOtpSent(false);
      setOtp("");
    } catch (error) { setNotice(error.message || "The code could not be verified."); }
    finally { setBusy(false); }
  }

  if (feature === "Feature Center") return <section className="feature-hub">
    <div className="eyebrow">DIVALISKID AI · ALL-IN-ONE WORKSPACE</div>
    <h1>Feature Center</h1>
    <p className="hub-intro">Your tools are gathered here. Some work with the current AI workspace; others need a specialist provider, platform permission or account setup before they can perform real actions.</p>
    {featureGroups.map(group => <div className="hub-group" key={group.title}><h2>{group.title}</h2><div className="hub-grid">{group.items.map(item => <button className="hub-card" key={item[0]} onClick={() => item[0] === "Phone Access" ? onOpenPhoneAccess?.() : onOpenChat(item[0])}><strong>{item[0]}</strong><span>{item[1]}</span><small>{item[2]}</small><em>Open feature →</em></button>)}</div></div>)}
  </section>;

  if (feature === "Phone Verification") return <section className="feature-panel phone-verify-panel">
    <div className="eyebrow">ACCOUNT VERIFICATION</div><h1>Phone Verification</h1>
    <p>Phone verification is optional. You can continue using Google or email sign-in without adding a phone number. If you choose SMS verification, delivery and any charges depend on the configured provider.</p>
    <label htmlFor="phone-number">Phone number</label>
    <input id="phone-number" type="tel" autoComplete="tel" value={phone} onChange={event => setPhone(event.target.value)} placeholder="+2348012345678" />
    {!otpSent ? <button disabled={busy} onClick={sendPhoneOtp}>{busy ? "Requesting code…" : "Send verification code"}</button> : <><label htmlFor="phone-otp">Verification code</label><input id="phone-otp" inputMode="numeric" autoComplete="one-time-code" value={otp} onChange={event => setOtp(event.target.value)} placeholder="Enter SMS code" /><button disabled={busy} onClick={verifyPhoneOtp}>{busy ? "Verifying…" : "Verify phone number"}</button></>}
    {notice && <p className="phone-notice" role="status">{notice}</p>}
    <small>Requires Supabase Phone Auth and an SMS provider. SMS cannot be guaranteed free or unlimited. Never share your one-time code with anyone.</small>
  </section>;

  if (!selected) return <section className="feature-panel"><div className="eyebrow">DIVALISKID WORKSPACE</div><h1>{feature}</h1><p>This tool is being organized in the Feature Center. Open AI Chat to work on a plan or ask DivaLiskid AI for help.</p><button onClick={() => onOpenChat(feature)}>Continue in AI Chat</button></section>;

  const [name, description, status] = selected;
  return <section className="feature-panel feature-detail">
    <div className="eyebrow">DIVALISKID WORKSPACE</div><h1>{name}</h1><p>{description}</p>
    <div className="feature-status"><strong>Current status</strong><span>{status}</span></div>
    {name === "AI Video Studio" && <p className="feature-note">This workspace can help prepare non-explicit video concepts and storyboards. Actual video rendering is not active until a video-generation provider is connected.</p>}
    {name === "Phone Assistant" && <p className="feature-note">Device actions must run through a dedicated Android app, Android permissions and visible user consent. This web app cannot secretly control a phone.</p>}
    <button onClick={() => onOpenChat(name)}>Start with DivaLiskid AI</button>
    <button className="secondary-feature-button" onClick={() => onOpenChat("Explain what setup is required to activate " + name + " in DivaLiskid AI.")}>Show setup requirements</button>
  </section>;
}
