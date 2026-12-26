import React, { useEffect, useMemo, useState } from "react";
import "./feature-suite.css";
import { supabase } from "./supabase.js";
import SelfImprovementWorkspace from "./SelfImprovementWorkspace.jsx";

const groups = [
  { title: "AI workspace", icon: "✳", items: [
    ["AI Agents","Create named agents with instructions, goals and reusable project context."],
    ["Creative Studio","Organize creative concepts, design briefs and content projects."],
    ["Power Research","Plan investigations, collect sources and organize findings into reports."],
    ["Coding","Write, explain, debug and organize code projects."],
    ["Coding & App Builder","Plan apps, websites and code projects with file and task workspaces."],
    ["DivaLiskid Self-Improvement","Inspect the real repository and prepare evidence-based, approval-controlled upgrades."],
    ["Project Studio","Keep project briefs, milestones, decisions and working notes together."],
    ["Translation","Prepare text for translation and choose source and target languages."]
  ]},
  { title: "Creative studio", icon: "✧", items: [
    ["AI Image Studio","Prepare image concepts, prompts, styles, references and editing briefs."],
    ["Audio & Music Studio","Prepare music, sound, voiceover and audio-editing projects."],
    ["Audio Studio","Organize voice, sound and audio editing briefs."],
    ["AI Video Studio","Create video briefs, character profiles, storyboards and generation projects."],
    ["Creative Writing","Draft stories, scripts, captions, articles and other creative work."]
  ]},
  { title: "Knowledge & files", icon: "▤", items: [
    ["Documents & PDF","Organize document projects, PDF tasks, summaries and file notes."],
    ["Documents","Organize documents, file tasks and PDF work."],
    ["Learning Studio","Create learning plans, lessons, practice questions and study notes."],
    ["AI Memory","Manage saved preferences, project context and memory notes."]
  ]},
  { title: "Business & publishing", icon: "◈", items: [
    ["Marketplace","Organize marketplace ideas, listings, products and seller workflows."],
    ["Finance & Wallet","View wallet concepts, transaction planning and finance tools."],
    ["Publishing Studio","Prepare posts, articles, release notes and publishing calendars."]
  ]},
  { title: "Phone assistant", icon: "⌁", items: [
    ["Phone Assistant","Configure the Hey DivaLiskid voice-assistant experience."],
    ["Android App Awareness","Plan user-approved app-awareness and screen-session controls."],
    ["Screen Activity","Review the proposed screen-sharing session controls and visible recording state."]
  ]}
];


const featureActions = {
  "AI Agents": ["Design a specialist AI agent", "Improve this agent's instructions", "Create an agent workflow"],
  "Power Research": ["Build a research plan", "Compare evidence and sources", "Write a structured research report"],
  "Coding": ["Write code for this task", "Debug this code", "Explain this code step by step"],
  "Coding & App Builder": ["Design the app architecture", "Generate the project files", "Review and improve this app"],
  "DivaLiskid Self-Improvement": ["Inspect a feature and identify improvements", "Prepare a code patch and test plan", "Review a proposed upgrade before approval"],
  "Creative Studio": ["Develop creative concepts", "Create a design brief", "Plan a brand identity"],
  "Project Studio": ["Create project milestones", "Turn this into a task plan", "Review project progress"],
  "Translation": ["Translate this text", "Explain translation choices", "Localize this for the target audience"],
  "AI Image Studio": ["Write a detailed image-generation prompt", "Create an image editing brief", "Develop three visual directions"],
  "AI Video Studio": ["Create a video storyboard", "Write a scene-by-scene video prompt", "Create a character and shot plan"],
  "Audio Studio": ["Write a voiceover script", "Create an audio production brief", "Plan an audio edit"],
  "Audio & Music Studio": ["Create an original music brief", "Write lyrics or a spoken-word script", "Plan sound design"],
  "Creative Writing": ["Write a first draft", "Improve this writing", "Create an outline"],
  "Documents": ["Draft this document", "Summarize these notes", "Rewrite this professionally"],
  "Documents & PDF": ["Summarize this document", "Extract key points and action items", "Create a document outline"],
  "Learning Studio": ["Create a lesson", "Make a study plan", "Quiz me on this topic"],
  "AI Memory": ["Organize this project context", "Turn these notes into reusable instructions", "Review this memory note"],
  "Marketplace": ["Draft a product listing", "Create a seller checklist", "Plan a marketplace launch"],
  "Finance & Wallet": ["Explain this finance concept", "Build a personal budget template", "Review this transaction plan"],
  "Publishing": ["Draft a publication", "Create a content calendar", "Adapt this for another platform"],
  "Publishing Studio": ["Write a publishing-ready post", "Build a publishing calendar", "Create release notes"],
  "Phone Assistant": ["Plan an Android assistant command", "Create a voice-command workflow", "Explain Android assistant setup"],
  "Android App Awareness": ["Design an app-awareness permission flow", "Plan an app-usage summary", "Review privacy controls"],
  "Screen Activity": ["Design a screen-session workflow", "Create a visible recording-session checklist", "Plan session access and audit controls"]
};

const starter = {
  "AI Agents": ["Agent name", "Instructions and responsibilities"],
  "Power Research": ["Research question", "Scope, questions and source requirements"],
  "Coding": ["Code project", "Describe the code task, language and expected result"],
  "Creative Studio": ["Creative project", "Describe the concept, audience and visual direction"],
  "Audio Studio": ["Audio project", "Describe the sound, voice or editing brief"],
  "Documents": ["Document task", "Describe the document or PDF work"],
  "Publishing": ["Publication title", "Draft content, platform and publishing notes"],
  "Coding & App Builder": ["Project name", "What should the app or code do?"],
  "DivaLiskid Self-Improvement": ["Feature to improve", "Describe the desired change, current behavior, and expected result."],
  "Project Studio": ["Project name", "Project brief, goals and milestones"],
  "Translation": ["Text to translate", "Translation notes or context"],
  "AI Image Studio": ["Image concept", "Subject, composition, style and editing instructions"],
  "Audio & Music Studio": ["Audio project name", "Describe the sound, music or voiceover you want"],
  "AI Video Studio": ["Video project name", "Describe the scenes, characters and visual direction"],
  "Creative Writing": ["Writing project", "Describe the topic, audience and tone"],
  "Documents & PDF": ["Document task", "Describe the document or PDF work"],
  "Learning Studio": ["Learning goal", "Topic, current level and desired outcome"],
  "AI Memory": ["Memory note", "Add project context or a preference you want to manage"],
  "Marketplace": ["Listing or marketplace idea", "Describe the item, listing or workflow"],
  "Finance & Wallet": ["Finance workspace", "Describe the wallet or finance task"],
  "Publishing Studio": ["Publication title", "Draft content, platform and publishing notes"],
  "Phone Assistant": ["Assistant preference", "Hey DivaLiskid — I'm DivaLiskid AI. What can I do for you?"],
  "Android App Awareness": ["App-awareness preference", "Describe the Android apps and user-approved awareness you want"],
  "Screen Activity": ["Screen-session purpose", "Describe the screen session and who can view it"]
};


const originalCodeStarterFiles = {
  "index.html": `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>My project</title>
  <link rel="stylesheet" href="style.css">
  <script src="script.js" defer></script>
</head>
<body>
  <main class="app">
    <h1>My first project</h1>
    <p>Edit this HTML, CSS and JavaScript in the Coding workspace.</p>
    <button id="helloButton">Test JavaScript</button>
    <p id="message" aria-live="polite"></p>
  </main>
</body>
</html>`,
  "style.css": `* { box-sizing: border-box; }
body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 24px;
  background: #f3f4f6;
  color: #182230;
  font-family: Arial, sans-serif;
}
.app {
  width: min(100%, 520px);
  padding: 28px;
  border-radius: 20px;
  background: white;
  box-shadow: 0 12px 36px rgb(0 0 0 / 10%);
}
button {
  border: 0;
  border-radius: 10px;
  padding: 12px 18px;
  background: #2563eb;
  color: white;
  font-weight: 700;
  cursor: pointer;
}`,
  "script.js": `document.querySelector("#helloButton")?.addEventListener("click", () => {
  document.querySelector("#message").textContent = "JavaScript is working!";
});`
};

const codeStarterFiles = {
  "index.html": `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="theme-color" content="#f5f7fa">
  <title>My First Project</title>
  <link rel="stylesheet" href="style.css">
  <script src="script.js" defer></script>
</head>
<body>
  <main class="app">
    <h1>My First Project</h1>
    <p>Edit this HTML, CSS and JavaScript in the Coding workspace.</p>
    <button id="helloButton" type="button">Test JavaScript</button>
    <p id="message" aria-live="polite"></p>
  </main>
</body>
</html>`,
  "style.css": `* {
  box-sizing: border-box;
}

body {
  font-family: system-ui, sans-serif;
  line-height: 1.6;
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 20px;
  background: #f5f7fa;
  color: #222;
}

.app {
  width: 100%;
  max-width: 680px;
  padding: 32px;
  background: white;
  border-radius: 16px;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.08);
}

h1 {
  color: #243b53;
}

button {
  padding: 12px 20px;
  border: 0;
  border-radius: 8px;
  background: #2878d0;
  color: white;
  font-size: 16px;
  cursor: pointer;
}

button:hover {
  background: #185da8;
}

button:focus-visible {
  outline: 3px solid #80baff;
  outline-offset: 3px;
}

#message {
  font-weight: 600;
  color: #16834a;
}`,
  "script.js": `const button = document.getElementById("helloButton");
const message = document.getElementById("message");

button.addEventListener("click", () => {
  message.textContent =
    "JavaScript is working! Your first project is alive.";
});`
};

function isOriginalStarterProject(files) {
  return files &&
    Object.keys(files).length === 3 &&
    files["index.html"]?.includes('<title>My project</title>') &&
    files["index.html"]?.includes('Edit this HTML, CSS and JavaScript in the Coding workspace.') &&
    files["style.css"]?.includes('background: #f3f4f6;') &&
    files["script.js"]?.includes('"JavaScript is working!"');
}

function CodeWorkspace({ onOpenChat }) {
  const [files, setFiles] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("divaliskid-code-project") || "null");
      return saved?.files ? (isOriginalStarterProject(saved.files) ? codeStarterFiles : saved.files) : codeStarterFiles;
    } catch { return codeStarterFiles; }
  });
  const [activeFile, setActiveFile] = useState("index.html");
  const [projectName, setProjectName] = useState("My first project");
  const [newFile, setNewFile] = useState("");
  const [notice, setNotice] = useState("Ready. Edit a file, then select Preview.");
  const [previewKey, setPreviewKey] = useState(0);
  const [showPreview, setShowPreview] = useState(true);
  const fileNames = Object.keys(files);
  const html = files["index.html"] || "<!doctype html><html><body><h1>Create index.html</h1></body></html>";
  const previewDocument = html
    .replace(/<link[^>]*href=["']style\.css["'][^>]*>/i, "")
    .replace(/<script[^>]*src=["']script\.js["'][^>]*><\/script>/i, "")
    .replace(/<\/head>/i, "<style>" + (files["style.css"] || "") + "</style></head>")
    .replace(/<\/body>/i, "<script>" + (files["script.js"] || "").replace(/<\/script/gi, "<\\/script") + "</script></body>");

  function updateFile(value) {
    setFiles(current => ({ ...current, [activeFile]: value }));
  }
  function saveProject() {
    localStorage.setItem("divaliskid-code-project", JSON.stringify({ name: projectName, files, savedAt: new Date().toISOString() }));
    setNotice("Project saved on this device.");
  }
  function addFile() {
    const name = newFile.trim();
    if (!name || name.includes("/") || name.includes("\\\\")) { setNotice("Enter a simple file name, such as app.js."); return; }
    if (files[name]) { setNotice("That file already exists."); return; }
    setFiles(current => ({ ...current, [name]: "" }));
    setActiveFile(name); setNewFile(""); setNotice(name + " created.");
  }
  function downloadFile() {
    const blob = new Blob([files[activeFile] || ""], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a"); link.href = url; link.download = activeFile; link.click();
    URL.revokeObjectURL(url);
    setNotice("Downloaded " + activeFile + ".");
  }
  return <div className="code-workspace">
    <div className="code-project-toolbar">
      <label>Project name<input value={projectName} onChange={e => setProjectName(e.target.value)} /></label>
      <div className="code-toolbar-actions">
        <button onClick={saveProject}>Save project</button>
        <button className="code-light-button" onClick={() => { setShowPreview(v => !v); setPreviewKey(v => v + 1); }}>{showPreview ? "Hide preview" : "Show preview"}</button>
        <button className="code-light-button" onClick={downloadFile}>Download file</button>
      </div>
    </div>
    <div className="code-editor-layout">
      <aside className="code-file-panel">
        <strong>PROJECT FILES</strong>
        {fileNames.map(name => <button key={name} className={activeFile === name ? "active" : ""} onClick={() => setActiveFile(name)}><span>▤</span>{name}</button>)}
        <div className="code-add-file"><input value={newFile} onChange={e => setNewFile(e.target.value)} placeholder="new-file.js" aria-label="New file name"/><button onClick={addFile}>＋ Add</button></div>
      </aside>
      <section className="code-editor-panel">
        <div className="code-editor-tab"><span>●</span>{activeFile}<small>Editable</small></div>
        <textarea spellCheck="false" autoCapitalize="off" autoCorrect="off" value={files[activeFile] ?? ""} onChange={e => updateFile(e.target.value)} aria-label={"Code editor: " + activeFile}/>
        <div className="code-editor-footer"><span>{(files[activeFile] || "").split("\n").length} lines · {activeFile.split(".").pop().toUpperCase()}</span><button onClick={() => { setPreviewKey(v => v + 1); setShowPreview(true); setNotice("Preview refreshed."); }}>▶ Run preview</button></div>
      </section>
    </div>
    {showPreview && <section className="code-preview-panel"><div className="code-preview-heading"><strong>LIVE PREVIEW</strong><button onClick={() => setPreviewKey(v => v + 1)}>↻ Refresh</button></div><iframe key={previewKey} title="Project live preview" sandbox="allow-scripts" srcDoc={previewDocument}/></section>}
    <div className="code-ai-help"><div><strong>Need help from DivaLiskid AI?</strong><p>Ask for code, debugging or an explanation. Your editor stays in this workspace; copy the AI's revised code into the selected file.</p></div><button onClick={() => onOpenChat?.("Coding workspace. Project: " + projectName + ". Current file: " + activeFile + ".\n\nCode:\n" + (files[activeFile] || "") + "\n\nHelp me write, debug or improve this file. Return the complete corrected file contents in a clean code block.")}>Ask AI for coding help ↗</button></div>
    <p className="code-workspace-notice" role="status">{notice}</p>
    <p className="code-workspace-note">Files and projects are saved in this browser on this device. The preview runs inside a restricted frame; it does not execute server-side code or install packages.</p>
  </div>;
}

export default function FeatureSuite({ feature, onOpenChat }) {
  const [active, setActive] = useState(feature || "Feature Center");
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [saved, setSaved] = useState([]);
  const [language, setLanguage] = useState("English");
  const [targetLanguage, setTargetLanguage] = useState("French");
  const [notice, setNotice] = useState("");
  const [userId, setUserId] = useState(null);

  useEffect(() => { setActive(feature || "Feature Center"); setNotice(""); }, [feature]);
  useEffect(() => {
    try { setSaved(JSON.parse(localStorage.getItem("divaliskid-feature-drafts") || "[]")); }
    catch { setSaved([]); }
    supabase?.auth.getUser().then(({ data }) => setUserId(data?.user?.id || null));
  }, []);

  useEffect(() => {
    let activeRequest = true;
    if (!supabase || !userId) return () => { activeRequest = false; };
    supabase.from("diva_feature_drafts").select("id,feature,title,details,created_at")
      .eq("user_id", userId).order("updated_at", { ascending: false }).limit(50)
      .then(({ data, error }) => {
        if (!activeRequest || error || !data) return;
        const cloudDrafts = data.map(item => ({ id: item.id, feature: item.feature, title: item.title, details: item.details, createdAt: item.created_at }));
        setSaved(current => {
          const merged = [...cloudDrafts, ...current.filter(item => !cloudDrafts.some(cloud => cloud.id === item.id))].slice(0, 50);
          localStorage.setItem("divaliskid-feature-drafts", JSON.stringify(merged));
          return merged;
        });
      });
    return () => { activeRequest = false; };
  }, [userId]);

  const selected = useMemo(() => groups.flatMap(group => group.items).find(item => item[0] === active), [active]);
  const prompts = starter[active] || ["Workspace title", "Add your notes and requirements"];
  const isPhone = ["Phone Assistant", "Android App Awareness", "Screen Activity"].includes(active);

  async function saveDraft() {
    if (!title.trim() && !details.trim()) { setNotice("Add a title or some notes before saving."); return; }
    const draft = { id: crypto.randomUUID(), feature: active, title: title.trim() || active + " draft", details: details.trim(), createdAt: new Date().toISOString() };
    const next = [draft, ...saved].slice(0, 50);
    setSaved(next);
    localStorage.setItem("divaliskid-feature-drafts", JSON.stringify(next));
    if (supabase && userId) {
      const { error } = await supabase.from("diva_feature_drafts").insert({ id: draft.id, user_id: userId, feature: draft.feature, title: draft.title, details: draft.details });
      setNotice(error ? "Saved on this device. Apply the database migration to enable account sync." : "Draft saved on this device and to your account.");
    } else setNotice("Draft saved on this device.");
  }

  async function removeDraft(id) {
    const next = saved.filter(item => item.id !== id);
    setSaved(next);
    localStorage.setItem("divaliskid-feature-drafts", JSON.stringify(next));
    if (supabase && userId && typeof id === "string") {
      await supabase.from("diva_feature_drafts").delete().eq("id", id).eq("user_id", userId);
    }
  }

  if (!selected && active !== "Feature Center") setActive("Feature Center");

  return <section className="feature-suite">
    <div className="suite-heading">
      <div><div className="eyebrow">DIVALISKID AI · FEATURE WORKSPACES</div><h1>{active === "Feature Center" ? "Your AI workspace" : active}</h1>
      <p>{active === "Feature Center" ? "Explore the complete set of tools planned for DivaLiskid AI. These workspaces organize your projects before their specialist engines are connected." : selected?.[1]}</p></div>
      {active !== "Feature Center" && <button className="suite-back" onClick={() => setActive("Feature Center")}>← All features</button>}
    </div>

    {active === "DivaLiskid Self-Improvement" ? <SelfImprovementWorkspace/> : ["Coding", "Coding & App Builder"].includes(active) ? <CodeWorkspace onOpenChat={onOpenChat}/> : active === "Feature Center" ? <>
      <div className="suite-banner"><span>✳</span><div><strong>One workspace. Many capabilities.</strong><p>Feature screens and project controls are being prepared first. Real AI generation, cloud sync and device integrations will be connected in the engine stage.</p></div></div>
      {groups.map(group => <div className="suite-group" key={group.title}><h2><span>{group.icon}</span>{group.title}</h2><div className="suite-grid">{group.items.map(([name, description]) => <button className="suite-card" key={name} onClick={() => { setActive(name); setTitle(""); setDetails(""); setNotice(""); }}><span className="suite-card-icon">{group.icon}</span><strong>{name}</strong><p>{description}</p><span className="suite-open">Open workspace →</span></button>)}</div></div>)}
      <div className="suite-saved"><div><h2>Saved workspace drafts</h2><p>Drafts are saved on this device and sync to your account when the database is enabled.</p></div>{saved.length === 0 ? <span className="suite-empty">No drafts saved yet.</span> : saved.slice(0,5).map(item => <div className="suite-draft" key={item.id}><div><strong>{item.title}</strong><small>{item.feature} · {new Date(item.createdAt).toLocaleDateString()}</small></div><button onClick={() => removeDraft(item.id)}>Delete</button></div>)}</div>
    </> : <div className="suite-workspace">
      <div className="suite-workspace-top"><div><span className="suite-workspace-icon">✧</span><div><strong>{active}</strong><small>Feature workspace · setup stage</small></div></div><span className="suite-status">{active === "DivaLiskid Self-Improvement" ? "Repository inspection · Read-only" : "Workspace ready · Engine not connected"}</span></div>
      {active === "Translation" && <div className="suite-language-row"><label>From<select value={language} onChange={e=>setLanguage(e.target.value)}>{["English","French","Spanish","Arabic","Hausa","Yoruba","Igbo","Portuguese","Chinese","Auto-detect"].map(x=><option key={x}>{x}</option>)}</select></label><label>To<select value={targetLanguage} onChange={e=>setTargetLanguage(e.target.value)}>{["English","French","Spanish","Arabic","Hausa","Yoruba","Igbo","Portuguese","Chinese"].map(x=><option key={x}>{x}</option>)}</select></label></div>}
      <label className="suite-label">{prompts[0]}<input value={title} onChange={e=>setTitle(e.target.value)} placeholder={prompts[0]}/></label>
      <label className="suite-label">{prompts[1]}<textarea rows={7} value={details} onChange={e=>setDetails(e.target.value)} placeholder={prompts[1]}/></label>
      {active === "DivaLiskid Self-Improvement" && <div className="suite-note"><strong>Controlled improvement workflow</strong><p>1. Describe the feature and desired result. 2. DivaLiskid reviews the code you provide and prepares a proposed patch. 3. Review the changed files, risks and tests. 4. Approve changes yourself before any live update. Keep a backup so an approved change can be rolled back.</p><p><strong>Current connection status:</strong> this workspace can prepare plans and code proposals in AI Chat. Direct repository inspection, automated test execution, pull-request creation and deployment approval are not connected inside the app yet. It will not silently change production code.</p></div>}
      {active === "Translation" && <p className="suite-note">Translation direction: {language} → {targetLanguage}. The AI chat can already help translate text; choose an action below to run it.</p>}
      <div className="suite-action-library"><h3>What would you like to do?</h3><div className="suite-action-grid">{(featureActions[active] || ["Create a plan", "Improve this draft", "Explain the next steps"]).map(action => <button key={action} onClick={() => onOpenChat?.(active + " — " + action + ".\\n\\n" + (active === "Translation" ? "Translate from " + language + " to " + targetLanguage + ".\\n" : "") + prompts[0] + ": " + title + "\\n" + prompts[1] + ": " + details)}>{action} <span>→</span></button>)}</div></div>
      {isPhone && <div className="suite-note"><strong>Android permission stage</strong><p>Phone assistant, app awareness and screen activity will use Android's explicit permission screens, visible session indicators and user-controlled stop controls. This web workspace does not access other apps or record the screen.</p>{active === "Phone Assistant" && <p>Wake phrase: <strong>Hey DivaLiskid</strong><br/>Spoken response: <strong>I'm DivaLiskid AI. What can I do for you?</strong></p>}</div>}
      <div className="suite-actions"><button onClick={saveDraft}>Save workspace draft</button><button className="suite-secondary" onClick={()=>onOpenChat?.(active + " workspace\\n" + prompts[0] + ": " + title + "\\n" + prompts[1] + ": " + details + "\\nHelp me complete this task step by step.")}>Work on this in AI Chat</button></div>
      {notice && <p className="suite-notice" role="status">{notice}</p>}
      <div className="suite-saved"><h2>Recent drafts for {active}</h2>{saved.filter(item=>item.feature===active).length===0?<span className="suite-empty">No drafts for this workspace yet.</span>:saved.filter(item=>item.feature===active).map(item=><div className="suite-draft" key={item.id}><div><strong>{item.title}</strong><small>{new Date(item.createdAt).toLocaleString()}</small><p>{item.details}</p></div><button onClick={()=>removeDraft(item.id)}>Delete</button></div>)}</div>
    </div>}
    <p className="suite-footnote">Feature-first build: this stage creates the workspace and saves local drafts. Specialist AI engines, payments and Android integrations still require their service connections.</p>
  </section>;
}
