import React, { useEffect, useRef, useState } from "react";

const BUCKET = "user-attachments";

export default function VoiceTools({ supabase, session, setMessage, onLiveVoice }) {
  const [panel, setPanel] = useState("");
  const [recording, setRecording] = useState(false);
  const [paused, setPaused] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [transcript, setTranscript] = useState("");
  const [preview, setPreview] = useState("");
  const [notes, setNotes] = useState([]);
  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const recognitionRef = useRef(null);
  const blobRef = useRef(null);
  const modeRef = useRef("recorder");
  const audioRef = useRef(null);

  useEffect(() => () => {
    try { recorderRef.current?.stop(); } catch {}
    try { recognitionRef.current?.stop(); } catch {}
    streamRef.current?.getTracks().forEach(track => track.stop());
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  async function loadNotes() {
    if (!supabase || !session?.user?.id) { setStatus("Sign in to save and retrieve voice notes."); return; }
    const folder = session.user.id + "/voice-notes";
    const { data, error } = await supabase.storage.from(BUCKET).list(folder, { limit: 60, sortBy: { column: "created_at", order: "desc" } });
    if (error) { setStatus("Could not load saved notes: " + error.message); return; }
    setNotes((data || []).filter(item => item.name.endsWith(".webm") || item.name.endsWith(".ogg") || item.name.endsWith(".mp4")));
  }

  async function startRecording(mode) {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setStatus("Audio recording is not supported in this browser. Try the latest Chrome.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      blobRef.current = null;
      modeRef.current = mode;
      setTranscript("");
      setStatus("Recording…");
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      recorder.ondataavailable = event => { if (event.data?.size) chunksRef.current.push(event.data); };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        blobRef.current = blob;
        if (preview) URL.revokeObjectURL(preview);
        setPreview(URL.createObjectURL(blob));
        stream.getTracks().forEach(track => track.stop());
        streamRef.current = null;
        setRecording(false);
        setPaused(false);
        setStatus("Recording ready. Preview it, then save.");
      };
      recorder.start(250);
      setRecording(true);
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.lang = navigator.language || "en-NG";
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.onresult = event => {
          let finalText = "";
          for (let i = 0; i < event.results.length; i++) if (event.results[i].isFinal) finalText += event.results[i][0].transcript + " ";
          if (finalText) setTranscript(current => (current + " " + finalText).trim());
        };
        recognition.onerror = () => {};
        recognitionRef.current = recognition;
        try { recognition.start(); } catch {}
      } else {
        setStatus("Recording… automatic transcription is not supported by this browser.");
      }
    } catch (error) {
      setStatus(error?.name === "NotAllowedError" ? "Microphone permission was denied. Allow microphone access in your browser." : (error.message || "Could not start recording."));
    }
  }

  function stopRecording() {
    try { recorderRef.current?.stop(); } catch {}
    try { recognitionRef.current?.stop(); } catch {}
  }

  async function saveRecording() {
    if (!blobRef.current || !supabase || !session?.user?.id) {
      setStatus("A recording and a signed-in account are required to save.");
      return;
    }
    setBusy(true);
    const extension = blobRef.current.type.includes("ogg") ? "ogg" : blobRef.current.type.includes("mp4") ? "mp4" : "webm";
    const id = Date.now() + "-" + crypto.randomUUID();
    const base = session.user.id + "/voice-notes/" + id;
    const audioPath = base + "." + extension;
    const { error } = await supabase.storage.from(BUCKET).upload(audioPath, blobRef.current, {
      contentType: blobRef.current.type || "audio/webm",
      upsert: false
    });
    if (error) {
      setStatus("Save failed: " + error.message + ". Check the user-attachments bucket storage policies.");
      setBusy(false);
      return;
    }
    if (transcript.trim()) {
      const transcriptBlob = new Blob([transcript.trim()], { type: "text/plain;charset=utf-8" });
      const { error: textError } = await supabase.storage.from(BUCKET).upload(base + ".txt", transcriptBlob, { contentType: "text/plain", upsert: false });
      if (textError) setStatus("Audio saved; transcript file could not be saved: " + textError.message);
    }
    setStatus("Saved privately to your account.");
    blobRef.current = null;
    await loadNotes();
    setBusy(false);
  }

  async function playNote(name) {
    const path = session.user.id + "/voice-notes/" + name;
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 900);
    if (error) { setStatus("Could not open recording: " + error.message); return; }
    if (audioRef.current) {
      audioRef.current.src = data.signedUrl;
      try { await audioRef.current.play(); } catch { setStatus("Tap play on the audio player to listen."); }
    }
  }

  async function deleteNote(name) {
    const path = session.user.id + "/voice-notes/" + name;
    const transcriptPath = path.replace(/\.(webm|ogg|mp4)$/i, ".txt");
    const { error } = await supabase.storage.from(BUCKET).remove([path, transcriptPath]);
    if (error) { setStatus("Delete failed: " + error.message); return; }
    setStatus("Voice note deleted.");
    await loadNotes();
  }

  function openPanel(next) {
    setPanel(current => current === next ? "" : next);
    setStatus("");
    setPreview("");
    blobRef.current = null;
    if (next === "notes") loadNotes();
  }

  return <div className="voice-tools">
    <button type="button" className="voice-tool-recorder" title="Open voice recorder" aria-label="Open voice recorder" onClick={() => openPanel("recorder")}><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3m-4 0h8"/></svg></button>
    <button type="button" className="voice-tool-notes" title="Open voice notes" aria-label="Open voice notes" onClick={() => openPanel("notes")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4zM8 9h8M8 13h5"/></svg></button>
    <button type="button" className="voice-tool-live" title="Start live AI voice chat" aria-label="Start live AI voice chat" onClick={onLiveVoice}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h2l2-5 4 10 3-8 2 6 2-3h3"/></svg></button>
    {panel && <section className={"voice-tool-panel " + (panel === "recorder" ? "recorder-panel" : "notes-panel")} aria-label={panel === "recorder" ? "Voice recorder controls" : "Saved voice notes"}>
      <div className="voice-tool-panel-head"><strong>{panel === "recorder" ? "Voice recorder" : "Voice notes"}</strong><button type="button" onClick={() => { if (recording) stopRecording(); setPanel(""); }}>×</button></div>
      {panel === "recorder" ? <>
        <p className="voice-tool-status">{status || "Record audio, pause or stop, then save it privately."}</p>
        {!recording ? <button className="voice-tool-primary" onClick={() => startRecording("recorder")}>● Start recording</button> : <div className="voice-tool-actions">
          <button onClick={() => { if (recorderRef.current?.state === "recording") { recorderRef.current.pause(); setPaused(true); setStatus("Recording paused."); } else if (recorderRef.current?.state === "paused") { recorderRef.current.resume(); setPaused(false); setStatus("Recording…"); } }}>{paused ? "Resume" : "Pause"}</button>
          <button onClick={stopRecording}>Stop</button>
        </div>}
        {preview && <><audio controls src={preview}/><button className="voice-tool-primary" disabled={busy} onClick={saveRecording}>{busy ? "Saving…" : "Save recording"}</button></>}
        {transcript && <><p className="voice-tool-transcript">{transcript}</p><button className="voice-tool-secondary" onClick={() => setMessage(transcript)}>Use transcript in chat</button></>}
      </> : <>
        <p className="voice-tool-status">{status || "Record a voice note; available speech recognition adds a transcript."}</p>
        {!recording && !preview && <button className="voice-tool-primary" onClick={() => startRecording("note")}>＋ Record a voice note</button>}
        {recording && <div className="voice-tool-actions"><span>● Recording</span><button onClick={stopRecording}>Finish</button></div>}
        {preview && <><audio controls src={preview}/><button className="voice-tool-primary" disabled={busy} onClick={saveRecording}>{busy ? "Saving…" : "Save voice note"}</button></>}
        {transcript && <><p className="voice-tool-transcript">{transcript}</p><button className="voice-tool-secondary" onClick={() => setMessage(transcript)}>Send transcript to chat</button></>}
        <div className="voice-note-list">{notes.map(note => <div className="voice-note-row" key={note.name}><span>♫ {note.name.slice(0, 19)}</span><button onClick={() => playNote(note.name)}>Play</button><button onClick={async () => { const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(session.user.id + "/voice-notes/" + note.name, 900); if (error) setStatus(error.message); else window.open(data.signedUrl, "_blank", "noopener"); }}>↓</button><button onClick={() => deleteNote(note.name)}>×</button></div>)}</div>
        <audio ref={audioRef} controls className="voice-note-player"/>
      </>}
      <small>Uses your browser microphone. Saving requires sign-in and permission in the private user-attachments storage bucket.</small>
    </section>}
  </div>;
}
