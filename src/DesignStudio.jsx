import React, { useEffect, useState } from "react";

const defaults = {
  theme:"light", accent:"black", layout:"modern", spacing:"comfortable",
  sidebar:"chatgpt", chatWidth:"wide", chatBackground:"white",
  bubbleStyle:"chatgpt", adminLayout:"sidebar", voicePersonality:"friendly",
  voiceType:"neutral", voiceEngine:"natural", voiceSpeed:1, voiceColor:"purple"
};
const choices = {
  theme:[["light","Light"],["dark","Dark"]],
  accent:[["black","Black"],["blue","Blue"],["purple","Purple"]],
  layout:[["modern","Modern"],["minimal","Minimal"],["immersive","Immersive"]],
  spacing:[["comfortable","Comfortable"],["compact","Compact"]],
  sidebar:[["chatgpt","ChatGPT-style"],["minimal","Minimal"],["wide","Wide navigation"]],
  chatWidth:[["centered","Centered"],["wide","Wide"],["full","Full screen"]],
  chatBackground:[["white","Pure white"],["grey","Soft grey"],["warm","Warm white"],["dark","Dark"]],
  bubbleStyle:[["minimal","Minimal"],["rounded","Rounded modern"],["chatgpt","ChatGPT-inspired"],["classic","Classic"]],
  adminLayout:[["sidebar","Left sidebar"],["top","Top navigation"],["cards","Card dashboard"]],
  voicePersonality:[["friendly","Warm / Friendly"],["professional","Professional"],["calm","Calm / Gentle"],["energetic","Energetic"],["conversational","Conversational"]],
  voiceType:[["feminine","Feminine"],["masculine","Masculine"],["neutral","Neutral"]],
  voiceEngine:[["natural","Natural conversational"],["expressive","Expressive AI"],["clear","Clear assistant"],["studio","Studio voice"]],
  voiceColor:[["purple","Purple"],["black","Black"],["blue","Blue"]]
};
const labels = {
  theme:"App theme",accent:"Accent colour",layout:"Interface style",spacing:"Spacing",
  sidebar:"Navigation style",chatWidth:"Chat workspace width",chatBackground:"Chat background",
  bubbleStyle:"Message bubble style",adminLayout:"Admin dashboard navigation",
  voicePersonality:"Voice personality",voiceType:"Voice type",voiceEngine:"Voice style",voiceColor:"Voice interface colour"
};
function SelectField({name,value,onChange}) {
  return <label className="design-field"><span>{labels[name]}</span><select value={value} onChange={e=>onChange(name,e.target.value)}>{choices[name].map(([v,t])=><option value={v} key={v}>{t}</option>)}</select></label>;
}
export default function DesignStudio({design,onApply}) {
  const [draft,setDraft]=useState({...defaults,...design});
  useEffect(()=>setDraft({...defaults,...design}),[design]);
  function change(name,value){setDraft(d=>({...d,[name]:value}));}
  function previewVoice(){
    if(!window.speechSynthesis || !window.SpeechSynthesisUtterance){return;}
    const u=new SpeechSynthesisUtterance("Hello, welcome to DivaLiskid AI. How can I help you today?");
    u.rate=Number(draft.voiceSpeed||1);
    const voices=window.speechSynthesis.getVoices();
    const v=voices.find(x=>draft.voiceType==="feminine"?/female|woman/i.test(x.name):draft.voiceType==="masculine"?/male|man/i.test(x.name):false);
    if(v)u.voice=v;
    window.speechSynthesis.cancel();window.speechSynthesis.speak(u);
  }
  return <section className="design-studio">
    <div className="design-studio-heading"><p className="design-eyebrow">PERSONALISE YOUR WORKSPACE</p><h1>Chat & Style Studio</h1><p>Adjust the design and preview every choice before applying it to your app.</p></div>
    <div className="design-studio-grid">
      <div className="design-controls">
        <h2>App appearance & navigation</h2>
        {["theme","accent","layout","spacing","sidebar"].map(k=><SelectField key={k} name={k} value={draft[k]} onChange={change}/>)}
        <h2>Chat workspace</h2>
        {["chatWidth","chatBackground","bubbleStyle"].map(k=><SelectField key={k} name={k} value={draft[k]} onChange={change}/>)}
        <h2>AI voice style</h2>
        {["voicePersonality","voiceType","voiceEngine","voiceColor"].map(k=><SelectField key={k} name={k} value={draft[k]} onChange={change}/>)}
        <label className="design-field"><span>Voice speed · {Number(draft.voiceSpeed).toFixed(1)}×</span><input type="range" min="0.7" max="1.3" step="0.1" value={draft.voiceSpeed} onChange={e=>change("voiceSpeed",Number(e.target.value))}/></label>
        <button className="design-preview-voice" onClick={previewVoice}>▶ Preview selected voice</button>
        <h2>Admin dashboard</h2>
        <SelectField name="adminLayout" value={draft.adminLayout} onChange={change}/>
        <div className="design-actions"><button className="design-reset" onClick={()=>setDraft({...defaults})}>Reset preview</button><button className="design-apply" onClick={()=>onApply(draft)}>Apply to my app</button></div>
      </div>
      <div className={"design-live-preview preview-" + draft.theme}>
        <div className="preview-label">LIVE PREVIEW · UPDATES AS YOU SELECT</div>
        <div className="preview-app">
          <aside className={"preview-sidebar preview-sidebar-" + draft.sidebar}><strong>✳ DivaLiskid AI</strong><span className="preview-new-chat">＋ New chat</span><span className="preview-nav-active">✳ AI Chat</span><span>⌕ Power Research</span><span>⌘ Coding</span><span>▧ Creative Studio</span><span>◎ Browser</span></aside>
          <div className="preview-chat"><div className="preview-top">DivaLiskid AI</div><div className="preview-conversation"><strong>How can I help you today?</strong><div className="preview-user">Can you help me plan a project?</div><div className="preview-ai">Absolutely. Let's build it step by step.</div></div><div className="preview-input">Message DivaLiskid AI　＋　↑</div></div>
        </div>
        <div className="preview-summary"><strong>Current preview</strong><span>{choices.theme.find(x=>x[0]===draft.theme)?.[1]} theme · {choices.accent.find(x=>x[0]===draft.accent)?.[1]} accent · {choices.sidebar.find(x=>x[0]===draft.sidebar)?.[1]} navigation</span><span>{choices.chatWidth.find(x=>x[0]===draft.chatWidth)?.[1]} chat · {choices.bubbleStyle.find(x=>x[0]===draft.bubbleStyle)?.[1]} messages</span></div>
      </div>
    </div>
  </section>;
}
