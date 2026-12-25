import React, { useEffect, useRef, useState } from "react";

// Compact recorder: the browser records audio and, where supported, transcribes
// speech locally. The transcript is sent through the normal authenticated AI chat.
export default function VoiceTools({ onSendToAI, onLiveVoice }) {
  const [panel, setPanel] = useState("");
  const [recording, setRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);
  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const recognitionRef = useRef(null);
  const transcriptRef = useRef("");
  const chunksRef = useRef([]);

  useEffect(() => () => {
    try { recorderRef.current?.stop(); } catch {}
    try { recognitionRef.current?.stop(); } catch {}
    streamRef.current?.getTracks().forEach(track => track.stop());
  }, []);

  function openRecorder(mode) {
    setPanel(current => current === mode ? "" : mode);
    setStatus("");
    setTranscript("");
    transcriptRef.current = "";
  }

  async function startRecording() {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setStatus("Recording is not supported in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      recorder.ondataavailable = event => { if (event.data?.size) chunksRef.current.push(event.data); };
      recorder.onstop = () => {
        stream.getTracks().forEach(track => track.stop());
        streamRef.current = null;
        setRecording(false);
      };
      recorder.start();
      setRecording(true);
      setStatus("Recording");
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.lang = navigator.language || "en";
        recognition.continuous = true;
        recognition.interimResults = false;
        recognition.onresult = event => {
          let added = "";
          for (let i = event.resultIndex; i < event.results.length; i++) {
            if (event.results[i].isFinal) added += event.results[i][0].transcript + " ";
          }
          if (added.trim()) {
            transcriptRef.current = (transcriptRef.current + " " + added).trim();
            setTranscript(transcriptRef.current);
          }
        };
        recognition.onerror = event => {
          if (event.error !== "no-speech" && event.error !== "aborted") setStatus("Speech transcription is unavailable in this browser.");
        };
        recognitionRef.current = recognition;
        try { recognition.start(); } catch {}
      } else {
        setStatus("Recording audio; speech-to-text is not supported in this browser.");
      }
    } catch (error) {
      setStatus(error?.name === "NotAllowedError" ? "Allow microphone access in your browser settings." : (error.message || "Could not start recording."));
    }
  }

  function stopRecording() {
    try { recorderRef.current?.stop(); } catch {}
    try { recognitionRef.current?.stop(); } catch {}
    recognitionRef.current = null;
    setRecording(false);
    setStatus(transcriptRef.current ? "Ready to send" : "Stopped. No speech transcript was captured.");
  }

  async function sendTranscript() {
    const text = transcriptRef.current.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      await onSendToAI?.(text);
      setPanel("");
      setTranscript("");
      transcriptRef.current = "";
      setStatus("");
    } finally {
      setSending(false);
    }
  }

  return <div className="voice-tools">
    <button type="button" className="voice-tool-recorder" title="Record a voice message" aria-label="Record a voice message" onClick={() => openRecorder("recorder")}><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3m-4 0h8"/></svg></button>
    <button type="button" className="voice-tool-notes" title="Record a voice note for AI" aria-label="Record a voice note for AI" onClick={() => openRecorder("notes")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4zM8 9h8M8 13h5"/></svg></button>
    <button type="button" className="voice-tool-live" title="Start live AI voice chat" aria-label="Start live AI voice chat" onClick={onLiveVoice}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h2l2-5 4 10 3-8 2 6 2-3h3"/></svg></button>
    {panel && <div className="voice-inline-recorder" role="group" aria-label="Voice message recorder">
      <span className={"voice-level-line" + (recording ? " is-recording" : "")}><i/><i/><i/><i/><i/><i/><i/><i/></span>
      {recording
        ? <button type="button" className="voice-stop" onClick={stopRecording} aria-label="Stop recording">■</button>
        : <button type="button" className="voice-record" onClick={startRecording} aria-label="Start recording">●</button>}
      {transcript && !recording && <button type="button" className="voice-send" onClick={sendTranscript} disabled={sending}>{sending ? "…" : "Send"}</button>}
      <button type="button" className="voice-dismiss" onClick={() => { if (recording) stopRecording(); setPanel(""); }} aria-label="Close recorder">×</button>
      {status && <span className="voice-inline-status" role="status">{status}</span>}
    </div>}
  </div>;
}
