import React, { useEffect, useState } from "react";
import { supabase } from "./supabase.js";
import "./video-studio.css";

const starterPrompt = "Describe the character, setting, action, camera movement, lighting and visual style for your video.";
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
  useEffect(()=>{localStorage.setItem("divaliskid-video-projects",JSON.stringify(projects))},[projects]);

  function saveDraft(){
    if(!prompt.trim()){setError("Write a video description before saving.");return}
    const item={id:crypto.randomUUID(),prompt:prompt.trim(),duration,aspectRatio,style,imageUrl,createdAt:new Date().toISOString(),status:"Draft"};
    setProjects(old=>[item,...old]);setNotice("Your video brief has been saved on this device.");setError("");
  }
  function saveCharacter(){
    if(!character.name.trim()||!character.description.trim()){setError("Add a character name and description first.");return}
    setCharacters(old=>[{...character,id:crypto.randomUUID()},...old]);setCharacter(defaultCharacter);setNotice("Character profile saved on this device.");setError("");
  }
  async function generate(){
    setError("");setNotice("");setResult(null);
    if(prompt.trim().length<12){setError("Add a more detailed video prompt before generating.");return}
    const {data}=await supabase.auth.getSession();
    const token=data?.session?.access_token;
    if(!token){setError("Please sign in again to generate a video.");return}
    setBusy(true);
    try{
      const response=await fetch("/api/video",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({prompt:prompt.trim(),duration:Number(duration),aspect_ratio:aspectRatio,style,image_url:imageUrl.trim()||undefined,character:characters[0]||undefined})});
      let payload=await response.json().catch(()=>({}));
      if(!response.ok && response.status!==202)throw new Error(payload.error||"Video generation could not start.");
      if(!payload.request_id)throw new Error(payload.error||"fal.ai did not return a generation request ID.");
      setNotice("Your video is in the generation queue…");
      for(let attempt=0;attempt<60;attempt++){
        await new Promise(resolve=>setTimeout(resolve,3000));
        const statusResponse=await fetch("/api/media/status",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({request_id:payload.request_id,media_type:"video"})});
        const statusPayload=await statusResponse.json().catch(()=>({}));
        if(!statusResponse.ok && statusResponse.status!==202)throw new Error(statusPayload.error||"Could not retrieve video generation status.");
        if(statusPayload.status==="COMPLETED" && statusPayload.video_url){payload=statusPayload;break}
        setNotice(statusPayload.queue_position!=null?"Rendering your video… queue position "+statusPayload.queue_position:"Rendering your video…");
        if(attempt===59)throw new Error("Your video is still processing. Please try again shortly; the request may continue on fal.ai.");
      }
      setResult(payload);
      if(payload.video_url){setProjects(old=>[{id:payload.request_id||crypto.randomUUID(),prompt:prompt.trim(),duration,aspectRatio,style,videoUrl:payload.video_url,createdAt:new Date().toISOString(),status:"Ready"},...old]);setNotice("Your video is ready.");}
      else throw new Error("fal.ai completed the request but returned no video URL.");
    }catch(e){setError(e.message||"Could not connect to the video provider.")}
    finally{setBusy(false)}
  }

  return <section className="video-studio">
    <header className="vs-heading"><div><div className="vs-eyebrow">DIVALISKID AI · CREATIVE VIDEO WORKSPACE</div><h1>AI Video Studio</h1><p>Build characters, shape scenes and create original videos from your ideas.</p></div><span className="vs-brain">✦</span></header>
    <nav className="vs-tabs" aria-label="Video studio sections">
      <button className={tab==="create"?"active":""} onClick={()=>setTab("create")}>✧ Create video</button>
      <button className={tab==="characters"?"active":""} onClick={()=>setTab("characters")}>◉ Character lab</button>
      <button className={tab==="library"?"active":""} onClick={()=>setTab("library")}>▤ My videos</button>
    </nav>
    {tab==="create"&&<div className="vs-layout">
      <div className="vs-editor">
        <label htmlFor="vs-prompt">Describe your video</label>
        <textarea id="vs-prompt" rows="6" value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder={starterPrompt}/>
        <div className="vs-field-grid">
          <div><label htmlFor="vs-style">Visual style</label><select id="vs-style" value={style} onChange={e=>setStyle(e.target.value)}>{["Cinematic","Photorealistic","Anime","3D animation","Fantasy","Documentary","Commercial","Watercolor"].map(x=><option key={x}>{x}</option>)}</select></div>
          <div><label htmlFor="vs-duration">Duration</label><select id="vs-duration" value={duration} onChange={e=>setDuration(e.target.value)}>{["5","8","10","15"].map(x=><option key={x} value={x}>{x} seconds</option>)}</select></div>
          <div><label htmlFor="vs-ratio">Aspect ratio</label><select id="vs-ratio" value={aspectRatio} onChange={e=>setAspectRatio(e.target.value)}>{["16:9","9:16","1:1","4:3"].map(x=><option key={x}>{x}</option>)}</select></div>
        </div>
        <label htmlFor="vs-image">Reference image URL <span className="vs-optional">Optional</span></label>
        <input id="vs-image" value={imageUrl} onChange={e=>setImageUrl(e.target.value)} placeholder="https://…"/>
        {characters.length>0&&<div className="vs-character-selected">Character profile available: <strong>{characters[0].name}</strong></div>}
        {error&&<p className="vs-error" role="alert">{error}</p>}{notice&&<p className="vs-notice" role="status">{notice}</p>}
        <div className="vs-actions"><button className="vs-secondary" onClick={saveDraft}>Save brief</button><button className="vs-primary" onClick={generate} disabled={busy}>{busy?"Preparing…":"✦ Generate video"}</button></div>
        <p className="vs-footnote">Video rendering is powered by fal.ai and uses your connected account's available credits. Saved briefs and character profiles stay in this browser.</p>
      </div>
      <aside className="vs-preview"><div className="vs-preview-screen">{result?.video_url?<video src={result.video_url} controls playsInline/>:<div className="vs-preview-empty"><span>✦</span><strong>Your next scene starts here</strong><small>Video preview appears here after generation.</small></div>}</div><div className="vs-preview-meta"><span>VIDEO PREVIEW</span><strong>{aspectRatio} · {duration}s</strong></div></aside>
    </div>}
    {tab==="characters"&&<div className="vs-character-layout"><div className="vs-editor"><h2>Character Lab</h2><p className="vs-muted">Create reusable character descriptions to guide visual consistency across your projects.</p><label>Character name</label><input value={character.name} onChange={e=>setCharacter({...character,name:e.target.value})} placeholder="e.g. Amara"/><label>Character description</label><textarea rows="3" value={character.description} onChange={e=>setCharacter({...character,description:e.target.value})} placeholder="Personality, role and background…"/><label>Appearance and wardrobe</label><textarea rows="3" value={character.appearance} onChange={e=>setCharacter({...character,appearance:e.target.value})} placeholder="Hair, clothing, colors and distinctive visual details…"/><label>Voice direction</label><select value={character.voice} onChange={e=>setCharacter({...character,voice:e.target.value})}>{["Natural","Warm","Confident","Soft-spoken","Energetic","Narrator"].map(x=><option key={x}>{x}</option>)}</select><button className="vs-primary vs-save-character" onClick={saveCharacter}>Save character profile</button>{error&&<p className="vs-error">{error}</p>}{notice&&<p className="vs-notice">{notice}</p>}</div><div className="vs-character-list"><h3>Saved characters</h3>{characters.length===0?<p className="vs-muted">Your character profiles will appear here.</p>:characters.map(c=><article key={c.id}><strong>{c.name}</strong><p>{c.description}</p><small>{c.appearance||"No appearance notes yet"}</small><button onClick={()=>setCharacters(old=>old.filter(x=>x.id!==c.id))}>Remove</button><button onClick={()=>{setPrompt("Feature this character: "+c.name+". "+c.description+" Appearance: "+c.appearance);setTab("create")}}>Use in a video brief</button></article>)}</div></div>}
    {tab==="library"&&<div className="vs-library"><h2>My videos & briefs</h2>{projects.length===0?<div className="vs-empty-library"><span>▤</span><strong>No saved projects yet</strong><p>Save a video brief or generate your first video to start your library.</p><button className="vs-primary" onClick={()=>setTab("create")}>Create a video</button></div>:projects.map(p=><article key={p.id} className="vs-project"><div className="vs-project-thumb">{p.videoUrl?<video src={p.videoUrl} controls/>:"✦"}</div><div><strong>{p.prompt}</strong><p>{p.style} · {p.aspectRatio} · {p.duration}s</p><small>{p.status} · {new Date(p.createdAt).toLocaleString()}</small></div><button onClick={()=>setProjects(old=>old.filter(x=>x.id!==p.id))}>Delete</button></article>)}</div>}
  </section>;
}
