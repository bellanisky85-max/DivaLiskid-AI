import React, { useEffect, useState } from "react";
import { supabase } from "./supabase.js";
import "./video-studio.css";

const starterPrompt = "Describe the scene, subject, mood, lighting and visual style for your motion video.";
const defaultCharacter = { name: "", description: "", appearance: "", voice: "Natural", style: "Cinematic" };

export default function VideoStudio() {
  const [tab,setTab]=useState("create");
  const [prompt,setPrompt]=useState("");
  const [duration,setDuration]=useState("5");
  const [aspectRatio,setAspectRatio]=useState("16:9");
  const [style,setStyle]=useState("Cinematic");
  const [imageUrl,setImageUrl]=useState("");
  const [character,setCharacter]=useState(defaultCharacter);
  const [characters,setCharacters]=useState(()=>{try{return JSON.parse(localStorage.getItem("divaliskid-video-characters")||"[]")}catch{return[]}});
  const [projects,setProjects]=useState(()=>{try{return JSON.parse(localStorage.getItem("divaliskid-video-projects")||"[]")}catch{return[]}});
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState("");
  const [error,setError]=useState("");
  const [result,setResult]=useState(null);

  useEffect(()=>{localStorage.setItem("divaliskid-video-characters",JSON.stringify(characters))},[characters]);
  useEffect(()=>{try{localStorage.setItem("divaliskid-video-projects",JSON.stringify(projects.map(({videoUrl,...brief})=>brief)))}catch{}},[projects]);

  function saveDraft(){
    if(!prompt.trim()){setError("Write a video description before saving.");return}
    const item={id:crypto.randomUUID(),prompt:prompt.trim(),duration,aspectRatio,style,imageUrl,createdAt:new Date().toISOString(),status:"Brief saved"};
    setProjects(old=>[item,...old]);setNotice("Your video brief has been saved on this device.");setError("");
  }
  function saveCharacter(){
    if(!character.name.trim()||!character.description.trim()){setError("Add a character name and description first.");return}
    setCharacters(old=>[{...character,id:crypto.randomUUID()},...old]);setCharacter(defaultCharacter);setNotice("Character profile saved on this device.");setError("");
  }

  async function renderMotionVideo(stillDataUrl, seconds, ratio) {
    if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) {
      throw new Error("This browser cannot export motion videos. Try the latest Chrome browser on your device.");
    }
    const [rw,rh] = ratio === "9:16" ? [720,1280] : ratio === "1:1" ? [900,900] : ratio === "4:3" ? [960,720] : [1280,720];
    const canvas=document.createElement("canvas"); canvas.width=rw; canvas.height=rh;
    const ctx=canvas.getContext("2d");
    if(!ctx) throw new Error("Could not start the video renderer on this device.");
    const still=new Image();
    still.src=stillDataUrl;
    await new Promise((resolve,reject)=>{still.onload=resolve;still.onerror=()=>reject(new Error("The generated still image could not be opened."))});
    const stream=canvas.captureStream(24);
    const mime=["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm"].find(type=>MediaRecorder.isTypeSupported(type));
    if(!mime){stream.getTracks().forEach(track=>track.stop());throw new Error("This browser does not support WebM video export.");}
    const recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:2500000});
    const chunks=[];
    recorder.ondataavailable=event=>{if(event.data?.size)chunks.push(event.data)};
    const stopped=new Promise((resolve,reject)=>{recorder.onstop=resolve;recorder.onerror=()=>reject(new Error("The browser could not finish the video export."))});
    const coverScale=Math.max(rw/still.width,rh/still.height);
    const baseW=still.width*coverScale, baseH=still.height*coverScale;
    const start=performance.now(), total=seconds*1000;
    recorder.start(250);
    await new Promise(resolve=>{
      const draw=now=>{
        const progress=Math.min(1,(now-start)/total);
        const zoom=1+0.075*progress;
        const drift=Math.sin(progress*Math.PI)*0.035*rw;
        const w=baseW*zoom,h=baseH*zoom;
        ctx.fillStyle="#080808";ctx.fillRect(0,0,rw,rh);
        ctx.drawImage(still,(rw-w)/2-drift,(rh-h)/2,w,h);
        if(progress<1) requestAnimationFrame(draw); else resolve();
      };
      requestAnimationFrame(draw);
    });
    recorder.stop();
    await stopped;
    stream.getTracks().forEach(track=>track.stop());
    const blob=new Blob(chunks,{type:mime});
    if(!blob.size) throw new Error("The video export was empty. Please try again.");
    return URL.createObjectURL(blob);
  }

  async function generate(){
    setError("");setNotice("");setResult(null);
    if(prompt.trim().length<12){setError("Add a more detailed video prompt before generating.");return}
    const {data}=await supabase.auth.getSession();
    const token=data?.session?.access_token;
    if(!token){setError("Please sign in again to create a video.");return}
    setBusy(true);
    try{
      setNotice("Creating a still scene with the free image model…");
      const response=await fetch("/api/image",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({prompt:prompt.trim()+". "+style+" visual style. Create one cinematic keyframe, carefully composed for "+aspectRatio+" video."})});
      const payload=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(payload.error||"The free scene image could not be created.");
      if(!payload.image_data_url)throw new Error("The image model returned no scene to animate.");
      setNotice("Animating the camera and rendering your "+duration+"-second motion video on this device…");
      const videoUrl=await renderMotionVideo(payload.image_data_url,Number(duration),aspectRatio);
      setResult({videoUrl,stillUrl:payload.image_data_url});
      const item={id:crypto.randomUUID(),prompt:prompt.trim(),duration,aspectRatio,style,videoUrl,createdAt:new Date().toISOString(),status:"Ready · this device"};
      setProjects(old=>[item,...old]);
      setNotice("Your motion video is ready. This is a camera-animated scene, not full AI-generated character motion or speech.");
    }catch(e){setError(e.message||"Could not create the motion video.");}
    finally{setBusy(false)}
  }

  return <section className="video-studio">
    <header className="vs-heading"><div><div className="vs-eyebrow">DIVALISKID AI · CREATIVE VIDEO WORKSPACE</div><h1>AI Video Studio</h1><p>Create a scene and turn it into a motion video without paid video credits.</p></div><span className="vs-brain">✦</span></header>
    <div className="vs-free-note"><strong>Free motion-video maker</strong><span>Creates a keyframe with the free image allowance, then renders camera movement on your device. It is not full text-to-video AI: character movement, dialogue and generated audio are not included.</span></div>
    <nav className="vs-tabs" aria-label="Video studio sections">
      <button className={tab==="create"?"active":""} onClick={()=>setTab("create")}>✧ Create video</button>
      <button className={tab==="characters"?"active":""} onClick={()=>setTab("characters")}>◉ Character lab</button>
      <button className={tab==="library"?"active":""} onClick={()=>setTab("library")}>▤ My videos</button>
    </nav>
    {tab==="create"&&<div className="vs-layout">
      <div className="vs-editor">
        <label htmlFor="vs-prompt">Describe your scene</label>
        <textarea id="vs-prompt" rows="6" value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder={starterPrompt}/>
        <div className="vs-field-grid">
          <div><label htmlFor="vs-style">Visual style</label><select id="vs-style" value={style} onChange={e=>setStyle(e.target.value)}>{["Cinematic","Photorealistic","Anime","3D animation","Fantasy","Documentary","Commercial","Watercolor"].map(x=><option key={x}>{x}</option>)}</select></div>
          <div><label htmlFor="vs-duration">Duration</label><select id="vs-duration" value={duration} onChange={e=>setDuration(e.target.value)}>{["5","8","10","15"].map(x=><option key={x} value={x}>{x} seconds</option>)}</select></div>
          <div><label htmlFor="vs-ratio">Aspect ratio</label><select id="vs-ratio" value={aspectRatio} onChange={e=>setAspectRatio(e.target.value)}>{["16:9","9:16","1:1","4:3"].map(x=><option key={x}>{x}</option>)}</select></div>
        </div>
        <label htmlFor="vs-image">Reference image URL <span className="vs-optional">Optional · currently used as a visual note only</span></label>
        <input id="vs-image" value={imageUrl} onChange={e=>setImageUrl(e.target.value)} placeholder="https://…"/>
        {characters.length>0&&<div className="vs-character-selected">Character profile available: <strong>{characters[0].name}</strong> (saved as a prompt reference)</div>}
        {error&&<p className="vs-error" role="alert">{error}</p>}{notice&&<p className="vs-notice" role="status">{notice}</p>}
        <div className="vs-actions"><button className="vs-secondary" onClick={saveDraft}>Save brief</button><button className="vs-primary" onClick={generate} disabled={busy}>{busy?"Rendering…":"✦ Create free motion video"}</button></div>
        <p className="vs-footnote">No fal.ai account, subscription or paid video API is used. Video rendering happens locally in your browser; image creation uses Cloudflare's daily free AI allowance.</p>
      </div>
      <aside className="vs-preview"><div className="vs-preview-screen">{result?.videoUrl?<video src={result.videoUrl} controls playsInline/>:<div className="vs-preview-empty"><span>✦</span><strong>Your motion-video preview appears here</strong><small>Describe a scene and create a free clip.</small></div>}</div>{result?.videoUrl&&<a className="vs-download" href={result.videoUrl} download="divaliskid-motion-video.webm">Save video</a>}<div className="vs-preview-meta"><span>VIDEO PREVIEW</span><strong>{aspectRatio} · {duration}s</strong></div></aside>
    </div>}
    {tab==="characters"&&<div className="vs-character-layout"><div className="vs-editor"><h2>Character Lab</h2><p className="vs-muted">Create reusable character descriptions to guide your scene prompts.</p><label>Character name</label><input value={character.name} onChange={e=>setCharacter({...character,name:e.target.value})} placeholder="e.g. Amara"/><label>Character description</label><textarea rows="3" value={character.description} onChange={e=>setCharacter({...character,description:e.target.value})} placeholder="Personality, role and background…"/><label>Appearance and wardrobe</label><textarea rows="3" value={character.appearance} onChange={e=>setCharacter({...character,appearance:e.target.value})} placeholder="Hair, clothing, colors and distinctive visual details…"/><label>Voice direction</label><select value={character.voice} onChange={e=>setCharacter({...character,voice:e.target.value})}>{["Natural","Warm","Confident","Soft-spoken","Energetic","Narrator"].map(x=><option key={x}>{x}</option>)}</select><button className="vs-primary vs-save-character" onClick={saveCharacter}>Save character profile</button>{error&&<p className="vs-error">{error}</p>}{notice&&<p className="vs-notice">{notice}</p>}</div><div className="vs-character-list"><h3>Saved characters</h3>{characters.length===0?<p className="vs-muted">Your character profiles will appear here.</p>:characters.map(c=><article key={c.id}><strong>{c.name}</strong><p>{c.description}</p><small>{c.appearance||"No appearance notes yet"}</small><button onClick={()=>setCharacters(old=>old.filter(x=>x.id!==c.id))}>Remove</button><button onClick={()=>{setPrompt("Feature this character: "+c.name+". "+c.description+" Appearance: "+c.appearance);setTab("create")}}>Use in a video brief</button></article>)}</div></div>}
    {tab==="library"&&<div className="vs-library"><h2>My videos & briefs</h2>{projects.length===0?<div className="vs-empty-library"><span>▤</span><strong>No saved projects yet</strong><p>Save a video brief or create a motion clip to start your library.</p><button className="vs-primary" onClick={()=>setTab("create")}>Create a video</button></div>:projects.map(p=><article key={p.id} className="vs-project"><div className="vs-project-thumb">{p.videoUrl?<video src={p.videoUrl} controls/>:"✦"}</div><div><strong>{p.prompt}</strong><p>{p.style} · {p.aspectRatio} · {p.duration}s</p><small>{p.status} · {new Date(p.createdAt).toLocaleString()}</small></div><button onClick={()=>setProjects(old=>old.filter(x=>x.id!==p.id))}>Delete</button></article>)}</div>}
  </section>;
}
