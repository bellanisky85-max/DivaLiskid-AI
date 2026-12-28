import React, { useEffect, useRef, useState } from "react";
import VoiceTools from "./VoiceTools.jsx";
import RichMessage from "./RichMessage.jsx";
import Wallet from "./Wallet.jsx";
import Auth from "./Auth.jsx";
import Browser from "./Browser.jsx";
import FeatureHub from "./FeatureHub.jsx";
import FeatureSuite from "./FeatureSuite.jsx";
import VideoStudio from "./VideoStudio.jsx";
import ImageStudio from "./ImageStudio.jsx";
import PhoneAccess from "./PhoneAccess.jsx";
import Settings from "./Settings.jsx";
import { listConversations, loadConversation, createConversation, appendConversationMessage } from "./cloudData.js";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";
import mammoth from "mammoth/mammoth.browser";
import * as XLSX from "xlsx";

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
import { supabase } from "./supabase.js";

const BUCKET = "user-attachments";
const MAX_FILE_SIZE = 20 * 1024 * 1024;
const tools = [
  { name: "Power Research", icon: "⌕", group: "EXPLORE AI" },
  { name: "AI Agents", icon: "D", group: "EXPLORE AI" },
  { name: "AI Memory", icon: "◉", group: "EXPLORE AI" },
  { name: "Web Search", icon: "⌕", group: "EXPLORE AI" },

  { name: "AI Image Studio", icon: "▧", group: "CREATE" },
  { name: "AI Video Studio", icon: "▶", group: "CREATE" },
  { name: "Creative Studio", icon: "✧", group: "CREATE" },
  { name: "Audio Studio", icon: "♫", group: "CREATE" },
  { name: "Audio & Music Studio", icon: "♫", group: "CREATE" },
  { name: "Creative Writing", icon: "✎", group: "CREATE" },

  { name: "Coding", icon: "⌘", group: "BUILD" },
  { name: "Coding & App Builder", icon: "⌘", group: "BUILD" },
  { name: "Project Studio", icon: "▣", group: "BUILD" },

  { name: "Translation", icon: "文", group: "WORK" },
  { name: "Learning Studio", icon: "▤", group: "WORK" },

  { name: "Browser", icon: "◎", group: "CONNECT" },
  { name: "Phone Assistant", icon: "⌁", group: "CONNECT" },
  { name: "Phone Verification", icon: "▣", group: "CONNECT" },
  { name: "Phone Access", icon: "▣", group: "CONNECT" },
  { name: "Android App Awareness", icon: "◉", group: "CONNECT" },
  { name: "Screen Activity", icon: "▣", group: "CONNECT" },

  { name: "Marketplace", icon: "⌂", group: "MORE SERVICES" },
  { name: "Finance & Wallet", icon: "◈", group: "MORE SERVICES" },
  { name: "Wallet", icon: "◈", group: "MORE SERVICES" },
  { name: "My Account", icon: "●", group: "MORE SERVICES" },
  { name: "Settings", icon: "⚙", group: "MORE SERVICES" }
];
const suitePages = ["AI Agents","Coding & App Builder","Project Studio","Translation","Learning Studio","Creative Writing","Audio & Music Studio","Android App Awareness","Screen Activity","AI Memory","Marketplace","Finance & Wallet","Power Research","Coding","Creative Studio","Audio Studio","Phone Assistant"];

function App() {
  const [page, setPage] = useState("AI Chat");
  const [design, setDesign] = useState(() => { try { return { theme:"light", accent:"black", layout:"modern", spacing:"comfortable", sidebar:"chatgpt", chatWidth:"wide", chatBackground:"white", bubbleStyle:"chatgpt", adminLayout:"sidebar", voicePersonality:"friendly", voiceType:"neutral", voiceEngine:"natural", voiceSpeed:1, voiceColor:"purple", ...JSON.parse(localStorage.getItem("divaliskid-design") || "{}") }; } catch { return { theme:"light", accent:"black", layout:"modern", spacing:"comfortable", sidebar:"chatgpt", chatWidth:"wide", chatBackground:"white", bubbleStyle:"chatgpt", adminLayout:"sidebar", voicePersonality:"friendly", voiceType:"neutral", voiceEngine:"natural", voiceSpeed:1, voiceColor:"purple" }; } });
  useEffect(() => { localStorage.setItem("divaliskid-design", JSON.stringify(design)); }, [design]);
  useEffect(() => {
    let active = true;
    fetch("https://divaliskid-ai-admin.bellanisky85.workers.dev/api/runtime/appearance")
      .then(response => response.ok ? response.json() : null)
      .then(payload => { if (active && payload?.appearance) setDesign(current => ({ ...current, ...payload.appearance })); })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  // Keep the chat composer attached to the visible screen area when Android's
  // on-screen keyboard opens or closes in Chrome.
  useEffect(() => {
    const viewport = window.visualViewport;
    const updateVisibleHeight = () => {
      const height = viewport?.height || window.innerHeight;
      document.documentElement.style.setProperty("--diva-visual-height", Math.round(height) + "px");
    };
    updateVisibleHeight();
    viewport?.addEventListener("resize", updateVisibleHeight);
    viewport?.addEventListener("scroll", updateVisibleHeight);
    window.addEventListener("resize", updateVisibleHeight);
    return () => {
      viewport?.removeEventListener("resize", updateVisibleHeight);
      viewport?.removeEventListener("scroll", updateVisibleHeight);
      window.removeEventListener("resize", updateVisibleHeight);
      document.documentElement.style.removeProperty("--diva-visual-height");
    };
  }, []);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyExpanded, setHistoryExpanded] = useState(false);
  const [session, setSession] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [loading, setLoading] = useState(false);
  const [thinkingSeconds, setThinkingSeconds] = useState(0);
  const thinkingStartedAtRef = useRef(0);
  const [uploading, setUploading] = useState(false);
  const [pendingFiles, setPendingFiles] = useState([]);
  const [error, setError] = useState("");
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [voiceChatOpen, setVoiceChatOpen] = useState(false);
  const [voiceChatActive, setVoiceChatActive] = useState(false);
  const [voiceCaption, setVoiceCaption] = useState("");
  const messageInputRef = useRef(null);
  const [listening, setListening] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState("Tap the microphone and speak");
  const fileInputRef = useRef(null);
  const messageEndRef = useRef(null);
  const recognitionRef = useRef(null);
  const requestControllerRef = useRef(null);

  useEffect(() => {
    if (!supabase) { setAuthChecking(false); return; }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setAuthChecking(false); }).catch(() => setAuthChecking(false));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => { setSession(next); setAuthChecking(false); });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let current = true;
    if (!session?.user?.id) { setConversations([]); return () => { current = false; }; }
    setHistoryLoading(true);
    listConversations(session.user.id)
      .then(items => { if (current) setConversations(items); })
      .catch(() => { if (current) setConversations([]); })
      .finally(() => { if (current) setHistoryLoading(false); });
    return () => { current = false; };
  }, [session?.user?.id]);

  async function openSavedConversation(item) {
    if (!session?.user?.id) return;
    setHistoryLoading(true);
    try {
      const savedMessages = await loadConversation(item.id, session.user.id);
      setConversationId(item.id);
      setMessages(savedMessages);
      setPage("AI Chat");
      setSidebarOpen(false);
      setError("");
    } catch (err) {
      setError("Could not load this saved conversation. " + (err.message || ""));
    } finally { setHistoryLoading(false); }
  }

  function startNewChat() {
    setConversationId(null);
    setMessages([]);
    setPage("AI Chat");
    setPendingFiles([]);
    setError("");
    setSidebarOpen(false);
  }

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading]);

  useEffect(() => {
    if (!loading) return undefined;
    const updateElapsed = () => setThinkingSeconds(Math.max(0, Math.floor((Date.now() - thinkingStartedAtRef.current) / 1000)));
    updateElapsed();
    const timer = window.setInterval(updateElapsed, 250);
    return () => window.clearInterval(timer);
  }, [loading]);

  useEffect(() => () => {
    try { recognitionRef.current?.stop(); } catch {}
    if (typeof window !== "undefined") window.speechSynthesis?.cancel();
  }, []);

  async function extractAttachmentText(file) {
    const extension = file.name.split(".").pop().toLowerCase();
    if (extension === "txt" || extension === "csv") return file.size <= 1000000 ? file.text() : "";
    if (extension === "pdf") {
      const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
      const pageTexts = [];
      for (let pageNumber = 1; pageNumber <= Math.min(pdf.numPages, 30); pageNumber++) {
        const page = await pdf.getPage(pageNumber);
        const content = await page.getTextContent();
        pageTexts.push(content.items.map(item => item.str || "").join(" "));
        if (pageTexts.join("\n").length >= 6500) break;
      }
      return pageTexts.join("\n").slice(0, 6500);
    }
    if (extension === "docx") {
      const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
      return (result.value || "").slice(0, 6500);
    }
    if (extension === "xlsx") {
      const workbook = XLSX.read(await file.arrayBuffer(), { type: "array" });
      return workbook.SheetNames.slice(0, 8).map(sheetName => {
        const sheet = workbook.Sheets[sheetName];
        return "[Sheet: " + sheetName + "]\n" + XLSX.utils.sheet_to_csv(sheet);
      }).join("\n\n").slice(0, 6500);
    }
    return "";
  }

  async function addAttachments(event) {
    const chosen = Array.from(event.target.files || []);
    event.target.value = "";
    if (!chosen.length || !session?.user?.id || !supabase) return;
    setUploading(true); setError("");
    const added = [];
    for (const file of chosen) {
      if (!/\.(pdf|txt|csv|jpg|jpeg|png|webp|gif|mp4|webm|doc|docx|xls|xlsx|ppt|pptx)$/i.test(file.name)) {
        setError(file.name + " is not a supported file."); continue;
      }
      if (file.size > MAX_FILE_SIZE) { setError(file.name + " is larger than the 20 MB per-file limit."); continue; }
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100);
      const path = session.user.id + "/" + crypto.randomUUID() + "-" + safeName;
      const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type || "application/octet-stream", upsert: false });
      if (uploadError) { setError(uploadError.message); continue; }
      let textContent = "";
      let imageDataUrl = "";
      let videoDataUrl = "";
      try { textContent = await extractAttachmentText(file); }
      catch { setError("Saved " + file.name + ", but its text could not be extracted."); }
      if (/^image\/(png|jpeg|webp|gif)$/i.test(file.type) && file.size <= 2 * 1024 * 1024) {
        imageDataUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ""));
          reader.onerror = () => reject(new Error("Could not read " + file.name));
          reader.readAsDataURL(file);
        }).catch(() => "");
      } else if (file.type.startsWith("image/")) {
        setError(file.name + " was saved, but image understanding supports images up to 2 MB each.");
      }
      if (/^video\/(mp4|webm)$/i.test(file.type) && file.size <= 3 * 1024 * 1024) {
        videoDataUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ""));
          reader.onerror = () => reject(new Error("Could not read " + file.name));
          reader.readAsDataURL(file);
        }).catch(() => "");
      } else if (file.type.startsWith("video/")) {
        setError(file.name + " was saved, but chat video analysis supports MP4/WebM clips up to 3 MB.");
      }
      added.push({ id: path, name: file.name, size: file.size, type: file.type, textContent, imageDataUrl, videoDataUrl });
    }
    setPendingFiles(current => [...current, ...added]); setUploading(false);
  }

  function stopGeneration() {
    requestControllerRef.current?.abort();
  }

  async function sendMessage(override) {
    const text = (override ?? message).trim();
    if ((!text && pendingFiles.length === 0) || loading || !session) return;
    const context = pendingFiles.map(file => file.textContent
      ? "\n\n[Extracted text from attached file: " + file.name + "]\n" + file.textContent
      : file.imageDataUrl
        ? "\n\n[Image attached: " + file.name + ". Please inspect and discuss its visual contents.]"
        : file.videoDataUrl
          ? "\n\n[Video attached: " + file.name + ". Please analyze its scenes and visible content.]"
          : "\n\n[Attached file saved privately: " + file.name + ". This file type is stored but its contents are not readable by the AI yet.]").join("").slice(0, 6000);
    const userContent = (text || "Please see my attached file(s).") + context;
    const mediaAttachments = pendingFiles.filter(file => file.imageDataUrl || file.videoDataUrl).map(file => ({
      name: file.name, mimeType: file.type, dataUrl: file.imageDataUrl || file.videoDataUrl
    }));
    const next = [...messages, { role: "user", content: userContent }];
    setMessages(next);
    setMessage("");
    if (messageInputRef.current) {
      messageInputRef.current.style.height = "28px";
      messageInputRef.current.style.overflowY = "hidden";
      // Keep Android's soft keyboard open after the send gesture.
      messageInputRef.current.focus({ preventScroll: true });
      window.requestAnimationFrame(() => messageInputRef.current?.focus({ preventScroll: true }));
    }
    setPendingFiles([]);
    setError("");
    thinkingStartedAtRef.current = Date.now();
    setThinkingSeconds(0);
    setLoading(true);
    const requestController = new AbortController();
    requestControllerRef.current = requestController;
    let requestTimedOut = false;
    const requestTimeout = window.setTimeout(() => { requestTimedOut = true; requestController.abort(); }, 120000);

    // Save history in parallel: a slow database write must not block the first AI reply.
    let activeConversationId = conversationId;
    let historyFailed = false;
    const historyPromise = (async () => {
      if (!supabase || !session?.user?.id) return activeConversationId;
      try {
        if (!activeConversationId) {
          const created = await createConversation(session.user.id, text || "Attached files");
          activeConversationId = created?.id || null;
          if (activeConversationId) {
            setConversationId(activeConversationId);
            setConversations(items => [created, ...items.filter(item => item.id !== created.id)].slice(0, 40));
          }
        }
        if (activeConversationId) await appendConversationMessage(activeConversationId, session.user.id, "user", userContent);
        return activeConversationId;
      } catch {
        historyFailed = true;
        return activeConversationId;
      }
    })();

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + session.access_token },
        body: JSON.stringify({ messages: next, attachments: mediaAttachments }),
        signal: requestController.signal
      });
      if (!response.ok) {
        const body = await response.text();
        let result = {};
        try { result = JSON.parse(body); } catch {}
        throw new Error(result.error || "The AI service is unavailable.");
      }
      if (!response.body) throw new Error("Live responses are not supported by this connection. Please try again.");

      // Add an empty assistant message immediately, then fill it as tokens arrive.
      let reply = "";
      let firstTokenSeconds = null;
      let streamEngine = "";
      let streamModel = "";
      setMessages([...next, { role: "assistant", content: "" }]);
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let streamDone = false;

      function processSseLine(line) {
        const trimmed = line.trim();
        if (!trimmed.startsWith("data:")) return;
        const payload = trimmed.slice(5).trim();
        if (!payload || payload === "[DONE]") return;
        let packet;
        try { packet = JSON.parse(payload); } catch { return; }
        if (packet.error) throw new Error(packet.error.message || "The AI stream returned an error.");
        if (typeof packet.engine === "string" && packet.engine) streamEngine = packet.engine;
        if (typeof packet.model === "string") streamModel = packet.model;
        const delta = packet.choices?.[0]?.delta?.content ?? packet.response;
        const piece = Array.isArray(delta)
          ? delta.map(part => typeof part === "string" ? part : part?.text || "").join("")
          : typeof delta === "string" ? delta : "";
        if (piece) {
          if (firstTokenSeconds === null) firstTokenSeconds = Math.max(0, Math.floor((Date.now() - thinkingStartedAtRef.current) / 1000));
          reply += piece;
          setMessages([...next, { role: "assistant", content: reply, firstTokenSeconds }]);
          if (voiceChatOpen) setVoiceCaption(reply);
        }
      }

      while (!streamDone) {
        const { value, done } = await reader.read();
        streamDone = done;
        buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() || "";
        for (const line of lines) processSseLine(line);
      }
      if (buffer) processSseLine(buffer);
      if (!reply.trim()) throw new Error("The AI provider returned an empty answer. Please try again.");
      // If the model emits the narrowly supported image-generation action, execute it
      // through the fixed first-party image endpoint. Never execute model-supplied URLs,
      // model IDs, arbitrary tools, or other action names.
      const imageActionMatch = reply.match(/\{[\s\S]*?"action"\s*:\s*"image\\?_generation"[\s\S]*?\}/i)
        || reply.match(/\{[\s\S]*?"action"\s*:\s*"image_generation"[\s\S]*?\}/i);
      let visibleReply = reply;
      let generatedImageDataUrl = "";
      if (imageActionMatch) {
        const promptMatch = imageActionMatch[0].match(/"prompt"\s*:\s*"((?:\\.|[^"\\])*)"/);
        if (promptMatch) {
          try {
            const imagePrompt = JSON.parse('"'+promptMatch[1]+'"').trim();
            if (imagePrompt.length >= 8 && imagePrompt.length <= 4000) {
              visibleReply = reply.replace(imageActionMatch[0], "").trim();
              if (!visibleReply) visibleReply = "I'm creating the image you requested.";
              setMessages([...next, { role: "assistant", content: visibleReply, firstTokenSeconds }]);
              const imageResponse = await fetch("/api/image", {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: "Bearer " + session.access_token },
                body: JSON.stringify({ prompt: imagePrompt, size: "1024x1024" }),
                signal: requestController.signal
              });
              const imagePayload = await imageResponse.json().catch(() => ({}));
              if (!imageResponse.ok) throw new Error(imagePayload.error || "The image could not be generated.");
              if (!imagePayload.image_data_url?.startsWith("data:image/")) throw new Error("The image service returned no usable image.");
              generatedImageDataUrl = imagePayload.image_data_url;
              visibleReply += "\n\nImage generated successfully.";
            } else {
              visibleReply = reply.replace(imageActionMatch[0], "").trim() || "I couldn't prepare a valid image prompt.";
            }
          } catch (imageError) {
            if (imageError.name === "AbortError") throw imageError;
            visibleReply = (reply.replace(imageActionMatch[0], "").trim() || "I couldn't generate that image.") + "\n\nImage generation failed: " + (imageError.message || "Please try again in AI Image Studio.");
          }
        }
      }
      setMessages([...next, { role: "assistant", content: visibleReply, firstTokenSeconds }]);
              const imageResponse = await fetch("/api/image", {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: "Bearer " + session.access_token },
                body: JSON.stringify({ prompt: imagePrompt, size: "1024x1024" }),
                signal: requestController.signal
              });
              const imagePayload = await imageResponse.json().catch(() => ({}));
              if (!imageResponse.ok) throw new Error(imagePayload.error || "The image could not be generated.");
              if (!imagePayload.image_data_url?.startsWith("data:image/")) throw new Error("The image service returned no usable image.");
              generatedImageDataUrl = imagePayload.image_data_url;
              visibleReply += "\\n\\nImage generated successfully.";
            } else {
              visibleReply = reply.replace(imageActionMatch[0], "").trim() || "I couldn't prepare a valid image prompt.";
            }
          } catch (imageError) {
            if (imageError.name === "AbortError") throw imageError;
            visibleReply = (reply.replace(imageActionMatch[0], "").trim() || "I couldn't generate that image.") + "\\n\\nImage generation failed: " + (imageError.message || "Please try again in AI Image Studio.");
          }
        }
      }
      setMessages([...next, { role: "assistant", content: visibleReply, firstTokenSeconds, ...(generatedImageDataUrl ? { imageDataUrl: generatedImageDataUrl } : {}) }]);

      // Persist the completed answer after it has already appeared in the chat.
      activeConversationId = await historyPromise;
      if (activeConversationId && session?.user?.id) {
        try {
          await appendConversationMessage(activeConversationId, session.user.id, "assistant", visibleReply);
          setConversations(items => items.map(item => item.id === activeConversationId ? { ...item, updated_at: new Date().toISOString() } : item).sort((a,b) => new Date(b.updated_at) - new Date(a.updated_at)));
        } catch { historyFailed = true; }
      }
      if (historyFailed) setError("Your reply arrived, but cloud chat history could not be saved. You can continue chatting.");
      if ((voiceOpen || voiceChatOpen) && window.speechSynthesis) {
        const utterance = new SpeechSynthesisUtterance(visibleReply);
        utterance.rate = Math.max(0.7, Math.min(1.3, Number(design.voiceSpeed || 1) * (design.voicePersonality === "energetic" ? 1.12 : design.voicePersonality === "calm" ? 0.88 : design.voicePersonality === "professional" ? 0.96 : 1)));
        utterance.pitch = design.voicePersonality === "friendly" ? 1.08 : design.voicePersonality === "calm" ? 0.92 : design.voicePersonality === "energetic" ? 1.15 : design.voicePersonality === "professional" ? 0.98 : 1;
        const voices = window.speechSynthesis.getVoices();
        const chosenVoice = voices.find(v => design.voiceType === "feminine" ? /female|woman/i.test(v.name) : design.voiceType === "masculine" ? /male|man/i.test(v.name) : false);
        if (chosenVoice) utterance.voice = chosenVoice;
        window.speechSynthesis.cancel();
        if (voiceChatOpen) utterance.onend = () => { if (voiceChatActive) startVoice(); };
        window.speechSynthesis.speak(utterance);
      }
    } catch (err) {
      if (requestTimedOut) {
        setError("DivaLiskid AI is taking too long to respond. Please try again shortly.");
      } else if (err.name !== "AbortError") {
        setError(err.message || "Unable to connect. Please try again.");
      }
      await historyPromise;
    } finally {
      window.clearTimeout(requestTimeout);
      if (requestControllerRef.current === requestController) requestControllerRef.current = null;
      setLoading(false);
    }
  }
  function startVoice() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) { setVoiceStatus("Voice input is not supported in this browser. Try Chrome on Android."); return; }
    try { recognitionRef.current?.stop(); } catch {}
    const recognition = new SpeechRecognition();
    recognition.lang = navigator.language || "en-NG"; recognition.interimResults = false; recognition.continuous = false;
    recognition.onstart = () => { setListening(true); setVoiceStatus("Listening… speak now"); };
    recognition.onerror = event => { setListening(false); setVoiceStatus(event.error === "not-allowed" ? "Microphone permission was denied." : "Voice input stopped. Tap the microphone to try again."); };
    recognition.onend = () => setListening(false);
    recognition.onresult = event => {
      const spoken = event.results[0][0].transcript.trim();
      if (voiceChatOpen) setVoiceCaption(spoken);
      const command = spoken.toLowerCase();
      const destinations = { dashboard: "AI Chat", home: "AI Chat", chat: "AI Chat", browser: "Browser", research: "Power Research", coding: "Coding", "creative studio": "Creative Studio", wallet: "Wallet", account: "My Account" };
      const match = Object.keys(destinations).find(key => command === "open " + key || command === "go to " + key);
      if (match) { setPage(destinations[match]); setVoiceStatus("Opening " + destinations[match]); }
      else { setMessage(spoken); setVoiceStatus(voiceChatOpen ? "Thinking…" : "Sending your message…"); sendMessage(spoken); }
    };
    recognitionRef.current = recognition; recognition.start();
  }

  async function signOut() {
    if (supabase) await supabase.auth.signOut();
    setMessages([]); setConversations([]); setConversationId(null); setPage("AI Chat");
  }

  if (authChecking) return <div className="auth-loading"><span className="brand-mark">D</span><strong>DivaLiskid AI</strong><span>Loading your workspace…</span></div>;
  if (!session) return <Auth onLogin={setSession} />;

  return <div className={"app-shell design-theme-" + design.theme + " design-layout-" + design.layout + " design-spacing-" + design.spacing} data-voice-color={design.voiceColor || "purple"} style={{"--design-accent": design.accentColor || (design.accent === "blue" ? "#2563eb" : design.accent === "purple" ? "#7c3aed" : "#111111"), "--design-voice-color": design.voiceColor === "black" ? "#111111" : design.voiceColor === "blue" ? "#2563eb" : "#7c3aed", "--diva-font-size": "15px", "--diva-overlay-color": "124,58,237", "--diva-overlay-opacity": "0.35", "--diva-send-color": design.accentColor || "#7c3aed", "--diva-app-bg": design.chatBackground === "dark" || design.theme === "dark" ? "#17191d" : design.chatBackground === "grey" ? "#f1f2f4" : design.chatBackground === "warm" ? "#faf6ef" : "#ffffff", "--diva-app-surface": design.surfaceColor || "#ffffff", "--diva-app-text": design.textColor || (design.theme === "dark" ? "#f5f5f5" : "#202123")}}>
    {sidebarOpen && <button className="sidebar-backdrop" aria-label="Close navigation menu" onClick={() => setSidebarOpen(false)} />}
    <aside data-sidebar-style={design.sidebar} className={sidebarOpen ? "sidebar sidebar-open" : "sidebar"}>
      <div className="sidebar-top"><button className="sidebar-back" onClick={() => { setPage("AI Chat"); setSidebarOpen(false); }} aria-label="Home" title="Home"><span aria-hidden="true">⌂</span></button></div>
      <div className={historyExpanded ? "sidebar-history expanded" : "sidebar-history"}>
        <button className="history-toggle" type="button" onClick={() => setHistoryExpanded(open => !open)} aria-expanded={historyExpanded}>
          <span>Recent Chats</span><span className="history-count">{conversations.length}</span><span className="history-chevron" aria-hidden="true">{historyExpanded ? "⌃" : "⌄"}</span>
        </button>
        {historyExpanded && <div className="history-scroll-area">
          {historyLoading && <div className="history-empty">Loading saved chats…</div>}
          {!historyLoading && conversations.length === 0 && <div className="history-empty">Your saved conversations will appear here.</div>}
          {conversations.map(item => <button key={item.id} className={conversationId === item.id ? "history-item selected" : "history-item"} onClick={() => openSavedConversation(item)} title={item.title}>{item.title}</button>)}
        </div>}
      </div>
      {[...new Set(tools.map(item => item.group))].map(group => <React.Fragment key={group}>
        <div className="nav-label">{group}</div>
        <nav className="side-nav">{tools.filter(item => item.group === group).map(item => <button key={item.name} className={page === item.name ? "selected" : ""} onClick={() => { setPage(item.name); setSidebarOpen(false); }}><span className="nav-icon">{item.icon}</span>{item.name}</button>)}</nav>
      </React.Fragment>)}
      <div className="sidebar-user"><span className="user-dot">{(session.user.email || "U")[0].toUpperCase()}</span><span className="user-email">{session.user.email}</span><button onClick={signOut} title="Sign out">↪</button></div>
    </aside>

    <div className="app-content">
      <header className="app-topbar">
        <button className="mobile-menu menu-toggle" onClick={() => setSidebarOpen(open => !open)} aria-label="Toggle navigation menu" aria-expanded={sidebarOpen}>☰</button>
        <div className="topbar-brand"><span>DivaLiskid AI</span></div>
      </header>

      <main className={page === "Browser" ? "page-main browser-page" : page === "AI Chat" ? "page-main chat-page" : "page-main"}>


        {page === "Dashboard" && <section className="dashboard"><div className="dashboard-welcome"><div className="eyebrow">DIVALISKID AI · ALL-IN-ONE WORKSPACE</div><h1>Everything you need, in one place.</h1><p>Open any DivaLiskid AI feature directly from here. Your chat, creative tools, research, coding, documents, browser and phone workspaces are all listed below.</p></div><div className="dashboard-grid">{tools.map(item => <button className="tool-card" key={item.name} onClick={() => { setPage(item.name); setSidebarOpen(false); }}><span className="tool-card-icon">{item.icon}</span><strong>{item.name}</strong><span>{item.group}</span><i>Open feature →</i></button>)}</div><div className="dashboard-note">Some specialist features still need their provider connection or Android setup before their full capabilities can run.</div></section>}

        {page === "AI Chat" && <section className={"chat-workspace chat-width-" + design.chatWidth + " chat-bg-" + design.chatBackground + " chat-bubble-" + design.bubbleStyle}>
          <div className="messages">
            {messages.length === 0 && <div className="welcome-prompt"><h2>How can I help you today?</h2><p>Ask a question, explore an idea, or attach a file.</p></div>}
            {messages.filter(item => item.role !== "assistant" || String(item.content || "").replace(/[\\s\\u200B-\\u200D\\uFEFF]/g, "").length > 0).map((item,index) => <div className={item.role === "user" ? "message user-message" : "message assistant-message"} key={index}>{item.role === "assistant" && <span className="assistant-avatar small-avatar">D</span>}<div className="message-body"><strong>{item.role === "user" ? "You" : "DivaLiskid AI"}</strong>{item.role === "assistant" ? <><RichMessage content={item.content}/>{item.imageDataUrl && <img className="chat-generated-image" src={item.imageDataUrl} alt="Image generated by DivaLiskid AI" loading="lazy"/>}{item.firstTokenSeconds !== undefined && <small className="first-token-time">Streaming started in {item.firstTokenSeconds}s</small>}</> : <p>{item.content}</p>}</div></div>)}
            {loading && (!messages.length || messages[messages.length - 1]?.role !== "assistant" || !messages[messages.length - 1]?.content) && <div className="thinking" role="status" aria-live="polite"><span className="assistant-avatar small-avatar">D</span><span>DivaLiskid AI is thinking… {thinkingSeconds}s</span></div>}<div ref={messageEndRef}/>
          </div>
          <div className="composer-area">
            {pendingFiles.length > 0 && <div className="pending-files">{pendingFiles.map(file => <div className="file-chip" key={file.id}>📎 <span>{file.name}</span><button onClick={() => setPendingFiles(items => items.filter(item => item.id !== file.id))}>×</button></div>)}</div>}
            <div className="composer composer-premium">
              <input ref={fileInputRef} className="file-input-hidden" type="file" multiple accept="image/*,video/mp4,video/webm,.mp4,.webm,application/pdf,text/plain,text/csv,.txt,.csv,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx" onChange={addAttachments}/>
              <button className="attach-button" type="button" title="Attach a photo, short video or document" aria-label="Attach a photo, short video or document" onClick={() => fileInputRef.current?.click()} disabled={uploading || loading}><span className="attach-symbol">＋</span><span className="attach-label">Attach</span></button>
              <VoiceTools onSendToAI={text => sendMessage("Voice message transcript: " + text)} onLiveVoice={() => { setVoiceChatOpen(true); setVoiceChatActive(true); setVoiceStatus("Voice chat is ready. Tap the microphone to talk."); }}>
                <textarea ref={messageInputRef} value={message} onChange={e => { const textarea = e.currentTarget; const maxHeight = 64; setMessage(textarea.value); textarea.style.height = "28px"; const contentHeight = textarea.scrollHeight; textarea.style.height = Math.min(contentHeight, maxHeight) + "px"; textarea.style.overflowY = contentHeight > maxHeight ? "auto" : "hidden"; }} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }} placeholder="Message DivaLiskid AI..." rows={1}/>
              </VoiceTools>
              <button className={loading ? "send-button stop-generation" : "send-button"} type="button" onClick={() => loading ? stopGeneration() : sendMessage()} disabled={!loading && (uploading || (!message.trim() && pendingFiles.length === 0))} aria-label={loading ? "Stop generating" : "Send message"} title={loading ? "Stop generating" : "Send message"}>{loading ? <span className="send-stop-icon" aria-hidden="true">■</span> : <span className="send-arrow-icon" aria-hidden="true">↑</span>}</button>
            </div>
            {uploading && <p className="composer-hint">Uploading attachments securely…</p>}{error && <p className="attachment-error">{error}</p>}
          </div>
        </section>}


        {page === "Browser" && <Browser/>}
        {page === "AI Video Studio" && <VideoStudio/>}
        {page === "AI Image Studio" && <ImageStudio/>}
        {suitePages.includes(page) && <FeatureSuite feature={page} onOpenChat={prompt => { setMessage("Help me with " + prompt + ": "); setPage("AI Chat"); setSidebarOpen(false); }}/>}
        {page === "Phone Access" && <PhoneAccess/>}
        {page === "Wallet" && <Wallet/>}
        {page === "Settings" && <Settings session={session} onSignOut={signOut} design={design} onDesignChange={next => setDesign(current => ({ ...current, ...next }))} onOpenPhoneAccess={() => setPage("Phone Access")}/>}
        {page === "My Account" && <section className="feature-panel"><h1>My Account</h1><p>Email: {session.user.email}</p><p>Account created: {new Date(session.user.created_at).toLocaleDateString()}</p><button onClick={() => setPage("Phone Verification")}>Verify phone number</button><button className="secondary-feature-button" onClick={() => setPage("Wallet")}>Open Wallet</button></section>}
        {page !== "AI Chat" && page !== "Dashboard" && page !== "AI Video Studio" && page !== "AI Image Studio" && page !== "Browser" && page !== "Wallet" && page !== "My Account" && page !== "Settings" && page !== "Phone Access" && !suitePages.includes(page) && <FeatureHub feature={page} onOpenChat={prompt => { setMessage("Help me with " + prompt + ": "); setPage("AI Chat"); setSidebarOpen(false); }} onOpenPhoneAccess={() => { setPage("Phone Access"); setSidebarOpen(false); }}/>} 
      </main>
    </div>

    {voiceChatOpen && <div className="voice-chat-backdrop" role="dialog" aria-modal="true" aria-label="DivaLiskid live voice chat">
      <section className="voice-chat-card">
        <header className="voice-chat-header">
          <div className="voice-chat-brand"><span className="voice-chat-brand-mark">D</span><span><strong>DivaLiskid AI</strong><small>ADVANCED VOICE</small></span></div>
          <button className="voice-chat-dismiss" onClick={() => { setVoiceChatActive(false); setVoiceChatOpen(false); setListening(false); try { recognitionRef.current?.stop(); } catch {} window.speechSynthesis?.cancel(); }} aria-label="Close voice chat">×</button>
        </header>
        <div className="voice-chat-content">
          <div className="voice-chat-status"><span className={listening ? "voice-live-dot active" : "voice-live-dot"}></span>{listening ? "Listening" : voiceStatus.toLowerCase().includes("speaking") ? "Speaking" : voiceStatus.toLowerCase().includes("paused") ? "Paused" : "Ready to talk"}</div>
          <div className={listening ? "advanced-voice-orb is-listening" : "advanced-voice-orb"}><div className="advanced-voice-orb-inner"><span>●</span></div></div>
          <h2>Talk naturally</h2>
          <p className="voice-chat-subtitle">{listening ? "I'm listening. Go ahead." : voiceStatus}</p>
          <div className="voice-caption-box" aria-live="polite"><span>LIVE CAPTIONS</span><p>{voiceCaption || "Your conversation will appear here as you speak."}</p></div>
          <div className="voice-chat-controls">
            <button className={listening ? "voice-control active" : "voice-control"} onClick={() => { if (listening) { setVoiceChatActive(false); try { recognitionRef.current?.stop(); } catch {} setListening(false); setVoiceStatus("Microphone paused."); } else { setVoiceChatActive(true); startVoice(); } }} aria-label={listening ? "Pause microphone" : "Start microphone"}><span>{listening ? "Ⅱ" : "🎙"}</span><small>{listening ? "Pause" : "Listen"}</small></button>
            <button className="voice-control voice-control-stop" onClick={() => { window.speechSynthesis?.cancel(); setVoiceStatus("Playback stopped."); }} aria-label="Stop speaking"><span>■</span><small>Stop audio</small></button>
            <button className="voice-control voice-control-end" onClick={() => { setVoiceChatActive(false); setVoiceChatOpen(false); setListening(false); try { recognitionRef.current?.stop(); } catch {} window.speechSynthesis?.cancel(); }} aria-label="End voice chat"><span>×</span><small>End chat</small></button>
          </div>
          <small className="voice-chat-footnote">Microphone access is controlled by your device. Voice recognition and spoken replies depend on browser support.</small>
        </div>
      </section>
    </div>}

    {voiceOpen && <div className="voice-overlay" role="dialog" aria-modal="true" aria-label="DivaLiskid voice center">
      <button className="voice-close" onClick={() => { try { recognitionRef.current?.stop(); } catch {} setListening(false); setVoiceOpen(false); window.speechSynthesis?.cancel(); }}>×</button>
      <div className="voice-center"><div className="eyebrow">DIVALISKID AI · VOICE CENTER</div><h2>How can I help?</h2><p>{voiceStatus}</p>
        <button className={listening ? "voice-orb listening" : "voice-orb"} onClick={listening ? () => { recognitionRef.current?.stop(); setListening(false); } : startVoice} aria-label={listening ? "Stop listening" : "Start voice input"}><span>◉</span></button>
        <div className="voice-actions"><button onClick={() => { window.speechSynthesis?.cancel(); setVoiceStatus("Voice playback stopped."); }}>Stop speaking</button><button onClick={() => { setVoiceOpen(false); setPage("AI Chat"); }}>Go to chat</button></div>
        <small>Voice availability depends on your browser and microphone permission. Try “open browser” or speak a message.</small>
      </div>
    </div>}
  </div>;
}

export default App;
