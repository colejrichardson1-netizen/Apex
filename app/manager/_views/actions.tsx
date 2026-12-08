import React,{useState} from 'react';
import {ArrowLeft,Sparkles} from 'lucide-react';
import {TRAININGS,MANAGER,flagReasons,addBusinessDays} from '@/app/manager/core.mjs';
import {trainingTitle,discussionDue,longDate} from './shared';
// Simulated actions. Each form only returns values; page.tsx saves them to local demo state. Nothing is ever delivered.
function Back({onBack}:{onBack?:()=>void}){return onBack?<button type="button" className="text-button back-link" onClick={onBack}><ArrowLeft size={13}/>Back to profile</button>:null}
export function nudgeDraft(h:any,clock:string){const first=h.name.split(' ')[0];const r=flagReasons(h,clock)[0];return r?`Hi ${first}, I noticed this on your onboarding plan: ${r.text.replace(/\.$/,'')}. What do you need from me to get moving again? Happy to find time today. — ${MANAGER.name.split(' ')[0]}`:`Hi ${first}, checking in on your onboarding plan. How are things going, and is there anything I can help with this week? — ${MANAGER.name.split(' ')[0]}`}
export function NudgeForm({hire,clock,onSave,onDraft,onBack}:{hire:any,clock:string,onSave:(message:string)=>void,onDraft:(hire:any,current:string)=>Promise<string|null>,onBack?:()=>void}){
 const [message,setMessage]=useState(()=>nudgeDraft(hire,clock));const [drafting,setDrafting]=useState(false);const reasons=flagReasons(hire,clock);
 async function draft(){setDrafting(true);try{const text=await onDraft(hire,message);if(text)setMessage(text)}finally{setDrafting(false)}}
 return <form onSubmit={e=>{e.preventDefault();onSave(message.trim())}}><Back onBack={onBack}/><span className="eyebrow">SIMULATED NUDGE</span><h2 className="dialog-title">Send nudge</h2>
 <div className="context-grid"><div><small>TO</small>{hire.name}</div><div><small>FROM</small>{MANAGER.name}</div></div>
 {reasons.length>0&&<p className="muted small">Pre-filled from: {reasons[0].text}</p>}
 <label className="field">Message<textarea required value={message} onChange={e=>setMessage(e.target.value)} rows={5}/></label>
 <div className="row"><button type="button" className="button" disabled={drafting} onClick={draft}><Sparkles size={14}/>{drafting?'Drafting…':'Draft with AI'}</button><button className="button primary push" disabled={!message.trim()||drafting}>Send · Simulated</button></div>
 <p className="muted small">Saved in this browser only. No email, chat, or notification is delivered. A nudge does not clear a flag.</p></form>
}
export function ScheduleForm({task,hire,clock,onSave,onBack}:{task:any,hire:any,clock:string,onSave:(when:string)=>void,onBack?:()=>void}){
 const today=clock.slice(0,10);const [date,setDate]=useState(()=>addBusinessDays(today,1));const [time,setTime]=useState('10:00');const [error,setError]=useState('');const tr=TRAININGS.find(t=>t.id===task.trainingId);
 function submit(e:React.FormEvent){e.preventDefault();if(!date||!time){setError('Choose a date and time.');return}if(date<today){setError(`Choose ${longDate(today)} or later. The demo date is ${longDate(today)}.`);return}onSave(`${date}T${time}`)}
 return <form onSubmit={submit}><Back onBack={onBack}/><span className="eyebrow">DISCUSS · {task.id}</span><h2 className="dialog-title">Schedule discussion with {hire.name}</h2>
 <p className="muted small">{trainingTitle(task.trainingId)} · {discussionDue(task,clock)}</p>
 <div className="row"><label className="field">Date<input type="date" required min={today} value={date} onChange={e=>{setDate(e.target.value);setError('')}}/></label><label className="field">Time (ET)<input type="time" required value={time} onChange={e=>setTime(e.target.value)}/></label></div>
 {error&&<p role="alert" className="error-text">{error}</p>}
 <h3>Talking points</h3>{tr?.talkingPoints.length?<ul className="talking-points">{tr.talkingPoints.map((p:string)=><li key={p}>{p}</li>)}</ul>:<p className="muted small">No suggested talking points for this training.</p>}
 <button className="button primary">Schedule · Simulated</button><p className="muted small">No calendar invite is sent. Scheduling does not change {hire.name.split(' ')[0]}’s progress.</p></form>
}
export function CompleteForm({task,hire,clock,onSave,onBack}:{task:any,hire:any,clock:string,onSave:(note:string)=>void,onBack?:()=>void}){
 const [note,setNote]=useState('');
 return <form onSubmit={e=>{e.preventDefault();onSave(note.trim())}}><Back onBack={onBack}/><span className="eyebrow">DISCUSS · {task.id}</span><h2 className="dialog-title">Mark discussion complete</h2>
 <p className="muted small">{hire.name} · {trainingTitle(task.trainingId)} · {discussionDue(task,clock)}</p>
 <label className="field">Note (optional)<textarea value={note} onChange={e=>setNote(e.target.value)} placeholder="What you covered, or a follow-up to remember…"/></label>
 <button className="button primary">Mark complete</button><p className="muted small">Saved in this browser only. Completing a discussion does not change the hire’s progress.</p></form>
}
export function AssignForm({state,hireId,moduleId,onSave,onBack}:{state:any,hireId?:string,moduleId?:string,onSave:(hireId:string,moduleId:string,due:string)=>void,onBack?:()=>void}){
 const [hire,setHire]=useState(hireId||state.hires[0].id);const [mod,setMod]=useState(moduleId||state.teamModules[0]?.id||'');const [due,setDue]=useState(()=>addBusinessDays(state.clock,5));
 const dup=state.assignments.some((a:any)=>a.hireId===hire&&a.moduleId===mod);
 return <form onSubmit={e=>{e.preventDefault();if(!dup)onSave(hire,mod,due)}}><Back onBack={onBack}/><span className="eyebrow">TEAM MODULE</span><h2 className="dialog-title">Assign team module</h2>
 <label className="field">Hire<select value={hire} onChange={e=>setHire(e.target.value)}>{state.hires.map((h:any)=><option key={h.id} value={h.id}>{h.name}</option>)}</select></label>
 <label className="field">Module<select value={mod} onChange={e=>setMod(e.target.value)}>{state.teamModules.map((m:any)=><option key={m.id} value={m.id}>{m.title}</option>)}</select></label>
 <label className="field">Due date<input type="date" required min={state.clock.slice(0,10)} value={due} onChange={e=>setDue(e.target.value)}/></label>
 {dup&&<p role="alert" className="error-text">This module is already assigned to this hire.</p>}
 <button className="button primary" disabled={dup||!mod||!due}>Assign · Simulated</button><p className="muted small">Team modules show on the profile but never count toward progress.</p></form>
}
// Wording for a discussion that triggered an automatic nudge (section 8).
export const AUTO_NOTE='Over 10 business days late. Simulated nudge recorded; nothing sent. Visible to Talent Development · Simulated.';
export function escalatedIds(state:any){return new Set<string>(state.autoNudges.map((n:any)=>n.discussionId))}
