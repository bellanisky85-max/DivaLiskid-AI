import React, { useEffect, useRef, useState } from "react";

// Compact recorder: the browser records audio and, where supported, transcribes
// speech locally. The transcript is sent through the normal authenticated AI chat.
export default function VoiceTools({ onSendToAI, onLiveVoice, children }) {
  const [panel, setPanel] = useState("");
  const [recording, setRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const recordingStartedAtRef = useRef(0);
  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const recognitionRef = useRef(null);
  const transcriptRef = useRef("");
  const chunksRef = useRef([]);

  useEffect(() => {
    if (!recording) return undefined;
    const timer = window.setInterval(() => setRecordingSeconds(Math.floor((Date.now() - recordingStartedAtRef.current) / 1000)), 250);
    return () => window.clearInterval(timer);
  }, [recording]);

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
      recorder.start(250);
      recordingStartedAtRef.current = Date.now();
      setRecordingSeconds(0);
      setRecording(true);
      setStatus("Live recording");
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.lang = navigator.language || "en";
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.onresult = event => {
          let added = "";
          let interim = "";
          for (let i = event.resultIndex; i < event.results.length; i++) {
            if (event.results[i].isFinal) added += event.results[i][0].transcript + " ";
            else interim += event.results[i][0].transcript + " ";
          }
          if (added.trim()) transcriptRef.current = (transcriptRef.current + " " + added).trim();
          setTranscript([transcriptRef.current, interim.trim()].filter(Boolean).join(" "));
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
    setStatus(transcriptRef.current ? "Recording stopped · ready to send" : "Stopped. No speech transcript was captured.");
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
    {children}
    <button type="button" className="voice-tool-live" title="Start live AI voice chat" aria-label="Start live AI voice chat" onClick={onLiveVoice}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h2l2-5 4 10 3-8 2 6 2-3h3"/></svg></button>
    {panel && <div className="voice-inline-recorder" role="group" aria-label="Voice message recorder">
      <span className={"voice-level-line" + (recording ? " is-recording" : "")} aria-label={recording ? "Live audio recording" : "Recording stopped"}><i/><i/><i/><i/><i/><i/><i/><i/></span>
      {recording && <span className="voice-recording-live" role="status">Recording live · {Math.floor(recordingSeconds / 60).toString().padStart(2,"0")}:{(recordingSeconds % 60).toString().padStart(2,"0")}</span>}
      {recording
        ? <button type="button" className="voice-stop" onClick={stopRecording} aria-label="Stop recording">■ Stop</button>
        : <button type="button" className="voice-record" onClick={startRecording} aria-label="Start recording">● Start recording</button>}
      {!recording && <>{transcriptRef.current.trim() && <span className="voice-inline-transcript">{transcript}</span>}<button type="button" className="voice-send" onClick={sendTranscript} disabled={sending || !transcriptRef.current.trim()}>{sending ? "Sending…" : "Send to chat"}</button></>}
      <button type="button" className="voice-dismiss" onClick={() => { if (recording) stopRecording(); setPanel(""); }} aria-label="Close recorder">×</button>
      {status && <span className="voice-inline-status" role="status">{status}</span>}{!recording && !transcript && status.startsWith("Stopped") && <span className="voice-inline-status">No transcript to send. Try recording again.</span>}
    </div>}
  </div>;
}
