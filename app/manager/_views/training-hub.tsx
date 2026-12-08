import React,{useState} from 'react';
import {Search,Plus,Pencil,Send,GraduationCap,Layers,ExternalLink} from 'lucide-react';
import {CATALOG,MANAGER,recommendations} from '@/app/manager/core.mjs';
import {Badge,Empty,monthDay} from './shared';
const PRACTICES=['Strategy','Technology','Operations'];
// "New" comes from recommendations(): an item is new if it is recommended for some practice, since every catalog item fits its own practice (or all, if firm-wide).
function newIds(clock:string){return new Set<string>(PRACTICES.flatMap(p=>recommendations(clock,{...MANAGER,practice:p}).map((t:any)=>t.id)))}
export function TrainingHub({state,act}:{state:any,act:(type:string,payload:any)=>void}){
 const [search,setSearch]=useState('');const [practice,setPractice]=useState('');const [newOnly,setNewOnly]=useState(false);
 const clock=state.clock;const fresh=newIds(clock);const recs=new Map(recommendations(clock).map((t:any)=>[t.id,t.why]));const q=search.toLowerCase();
 const catalog=CATALOG.filter((t:any)=>(!practice||t.practice===practice)&&(!newOnly||fresh.has(t.id))&&JSON.stringify(t).toLowerCase().includes(q)).sort((a:any,b:any)=>b.added.localeCompare(a.added));
 const modules=state.teamModules.filter((m:any)=>JSON.stringify(m).toLowerCase().includes(q));
 const assignedCount=(id:string)=>state.assignments.filter((a:any)=>a.moduleId===id).length;
 return <>
 <section className="panel stack-panel"><div className="tools"><label className="search"><Search size={16}/><input aria-label="Search trainings" placeholder="Search trainings and modules…" value={search} onChange={e=>setSearch(e.target.value)}/></label><select aria-label="Practice" value={practice} onChange={e=>setPractice(e.target.value)}><option value="">All practices</option>{PRACTICES.map(p=><option key={p}>{p}</option>)}<option value="All">Firm-wide</option></select><label className="checkbox"><input type="checkbox" checked={newOnly} onChange={e=>setNewOnly(e.target.checked)}/>New only (last 14 days)</label></div></section>
 <section className="panel stack-panel"><div className="panel-heading"><h2>Firm and practice trainings</h2><Badge>Fictional catalog · illustrative extension</Badge></div>
 <div className="table-wrap"><table><thead><tr><th>Training</th><th>Practice</th><th>Added</th><th>For your team</th></tr></thead><tbody>{catalog.map((t:any)=><tr key={t.id}><td><span className="row"><GraduationCap size={15} className="muted"/><span>{t.title}<span className="muted small">{t.id} · {t.tags.join(', ')}</span></span></span></td><td>{t.practice==='All'?'Firm-wide':t.practice}</td><td>{monthDay(t.added)} {fresh.has(t.id)&&<Badge tone="accent">New</Badge>}</td><td className="wrap-cell">{recs.has(t.id)?<><Badge tone="success">Recommended</Badge><span className="muted small">{recs.get(t.id)}</span></>:<span className="muted">—</span>}</td></tr>)}</tbody></table></div>
 {!catalog.length&&<Empty text={newOnly?'No new trainings match. Nothing was added in the last 14 days for this filter.':'No trainings match this search.'}/>}
 <div className="panel-foot row"><span className="muted small">Read-only. Talent Development owns firm and practice content.</span><button className="button push" onClick={()=>act('propose',{})}><Send size={14}/>Propose practice-wide training</button></div></section>
 <section className="panel stack-panel"><div className="panel-heading"><h2>Team modules</h2><button className="button primary" onClick={()=>act('module',{})}><Plus size={14}/>New team module</button></div>
 {modules.map((m:any)=><div className="queue-row" key={m.id}><span className="issue-icon module-icon"><Layers size={17}/></span><span className="grow"><strong>{m.title}</strong><span className="muted small">{m.id} · {m.owner} · {assignedCount(m.id)} assigned</span><span className="small">{m.description}</span>{m.link&&<a className="text-button" href={m.link} target="_blank" rel="noreferrer">{m.link}<ExternalLink size={12}/></a>}</span><span className="row nowrap"><button className="button" onClick={()=>act('module',{moduleId:m.id})}><Pencil size={13}/>Edit</button><button className="button" onClick={()=>act('assign',{moduleId:m.id})}>Assign</button></span></div>)}
 {!modules.length&&<Empty text="No team modules match this search."/>}<p className="panel-note">Team modules belong to your team. They never count toward a hire’s progress.</p></section>
 <section className="panel"><div className="panel-heading"><h2>Your proposals</h2><span className="muted small">Saved for Talent Development review · same-browser simulation</span></div>
 {state.submissions.length?state.submissions.map((s:any)=><div className="activity" key={s.id}><span className="activity-dot"/><div><span className="row"><strong>{s.title}</strong><Badge tone="attention">{s.status}</Badge></span><span className="muted small">{s.practice} · {s.reason}</span></div></div>):<p className="panel-note">No proposals yet. Proposals never change firm content.</p>}</section>
 </>
}
export function ModuleForm({module,onSave}:{module?:any,onSave:(title:string,description:string,link:string)=>void}){
 const [title,setTitle]=useState(module?.title||'');const [description,setDescription]=useState(module?.description||'');const [link,setLink]=useState(module?.link||'');
 return <form onSubmit={e=>{e.preventDefault();onSave(title.trim(),description.trim(),link.trim())}}><span className="eyebrow">TEAM MODULE{module?' · '+module.id:''}</span><h2 className="dialog-title">{module?'Edit team module':'New team module'}</h2>
 <label className="field">Title<input required value={title} onChange={e=>setTitle(e.target.value)}/></label>
 <label className="field">Description<textarea required value={description} onChange={e=>setDescription(e.target.value)}/></label>
 <label className="field">Link (optional)<input type="url" placeholder="https://…" value={link} onChange={e=>setLink(e.target.value)}/></label>
 <button className="button primary" disabled={!title.trim()||!description.trim()}>{module?'Save changes':'Create module'}</button><p className="muted small">Saved in this browser. {module?'':'New modules can be assigned right away.'}</p></form>
}
export function ProposeForm({onSave}:{onSave:(title:string,practice:string,reason:string)=>void}){
 const [title,setTitle]=useState('');const [practice,setPractice]=useState(MANAGER.practice);const [reason,setReason]=useState('');
 return <form onSubmit={e=>{e.preventDefault();onSave(title.trim(),practice,reason.trim())}}><span className="eyebrow">PROPOSAL · SIMULATED</span><h2 className="dialog-title">Propose practice-wide training</h2>
 <label className="field">Training title<input required value={title} onChange={e=>setTitle(e.target.value)}/></label>
 <label className="field">Practice<select value={practice} onChange={e=>setPractice(e.target.value)}>{PRACTICES.map(p=><option key={p}>{p}</option>)}<option value="All">Firm-wide</option></select></label>
 <label className="field">Why it is needed<textarea required value={reason} onChange={e=>setReason(e.target.value)}/></label>
 <button className="button primary" disabled={!title.trim()||!reason.trim()}>Submit · Simulated</button><p className="muted small">Saved as “Submitted · Awaiting Talent Development · Simulated”. It never changes firm content, and nothing is sent.</p></form>
}
