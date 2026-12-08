'use client';
import React,{useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {ManagerSharing} from '../role-questions';
import {RoleSwitcher} from '../role-switcher';
import {InteractionFeedback,InteractionHistory} from '../interaction-feedback';
import {scopedIssueContext} from '../role-issue-context.js';
import {loadDemoState,saveDemoState} from '../demo-state.js';
import {SharedAnswer,ReferenceLibrary,answerLabel} from '../role-common';
import {EmployeeModules} from '../manager-summary';
import {LayoutGrid,ListChecks,BookOpen,MessageSquare,ArrowUpRight,ArrowRight,Check,ChevronRight,Clock,FileText,Search,Send,Sparkles,X,AlertCircle,Users} from 'lucide-react';
import {makeSeed,DOCS,totals,overdue} from '../core.js';
import {findHire,nextAction,upcoming,lockedByProgram,applyEmployeeUpdate,recordDocOpen,recordQuestion,guidesFor,issuesFor,EMPLOYEE_STATUSES,EMPLOYEE_SUGGESTIONS,NOTE_LIMIT} from '../employee-core.js';
import './employee.css';

// Shared with the Talent Development workspace (app/page.tsx) so both views read and write the same demo records.
const STORAGE='apex-daniel-replica-v1';
const PERSONA_STORAGE='apex-employee-persona';
const DEFAULT_PERSONA='H1';
const NAV=[['My onboarding',LayoutGrid],['Checklist',ListChecks],['Guides',BookOpen],['Ask Apex',MessageSquare]] as const;
const HEADINGS=['Your next step, what is coming up, and who can help.','Every onboarding milestone, with its guide and due date.','Published guidance for your stage and checklist.','Ask a question. Every answer shows its source.'];
function demoId(){return typeof crypto.randomUUID==='function'?crypto.randomUUID():Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,12)}
function pct(n:number,d:number){return d?(100*n/d).toFixed(1):'0.0'}
function Badge({children,tone=''}:{children:React.ReactNode,tone?:string}){return <span className={'badge '+tone}>{children}</span>}
function Progress({n,d}:{n:number,d:number}){return <div className="progress" aria-label={`${n} of ${d} complete`}><i style={{width:pct(n,d)+'%'}}/></div>}
function Empty({text}:{text:string}){return <div className="empty"><Search size={24}/><p>{text}</p></div>}
function statusTone(status:string){return status==='Blocked'?'attention':status==='Complete'?'success':''}
function docTitle(id:string){return DOCS.find(d=>d.id===id)?.title||id}
// Most seed hires have a placeholder lead name, so only name a real person.
function askLead(lead:string){return lead.startsWith('Team lead')?'your team lead':`your team lead, ${lead}`}
const loadState=loadDemoState;

export default function EmployeeWorkspace({lockedHireId,identityError}:{lockedHireId:string|null,identityError:string|null}){
const [data,setData]=useState<any>(null);const dataRef=useRef<any>(null);
const [persona,setPersona]=useState(lockedHireId||DEFAULT_PERSONA);const [page,setPage]=useState(0);const [modal,setModal]=useState<any>(null);const [notice,setNotice]=useState('');
const [search,setSearch]=useState('');const [filter,setFilter]=useState('all');
const [status,setStatus]=useState<any>({configured:null});const [question,setQuestion]=useState('');const [chat,setChat]=useState<any[]>([]);const [busy,setBusy]=useState(false);const [error,setError]=useState('');
const chatGeneration=useRef(0);
const questionInput=useRef<HTMLTextAreaElement>(null);
useEffect(()=>{const initial=loadState();dataRef.current=initial;setData(initial);
if(!lockedHireId){try{const saved=window.localStorage.getItem(PERSONA_STORAGE);if(saved&&findHire(initial,saved))setPersona(saved)}catch{}}
fetch('/api/status').then(r=>r.json()).then(setStatus).catch(()=>{});
// Pick up changes saved by the Talent Development view in another tab.
const onStorage=(e:StorageEvent)=>{if(e.key===STORAGE){const next=loadState();dataRef.current=next;setData(next)}};
window.addEventListener('storage',onStorage);return ()=>window.removeEventListener('storage',onStorage);},[lockedHireId]);
function save(next:any){dataRef.current=next;setData(next);try{saveDemoState(next)}catch{setNotice('Browser storage is unavailable. Keep this tab open to retain changes.')}}
function flash(text:string){setNotice(text);setTimeout(()=>setNotice(''),5000)}
function changePage(n:number){setPage(n);setSearch('');setModal(null);setError('');}
function choosePersona(id:string){chatGeneration.current++;setPersona(id);setChat([]);setQuestion('');setBusy(false);setNotice('');setError('');setModal(null);setPage(0);try{window.localStorage.setItem(PERSONA_STORAGE,id)}catch{}}
function openDoc(id:string){if(hire)save(recordDocOpen(dataRef.current,hire.id,id,'R-'+demoId()));setModal({type:'doc',id});}
function draftQuestion(text:string){changePage(3);setQuestion(text);setTimeout(()=>questionInput.current?.focus(),0);}

const hire=data?findHire(data,persona):null;

async function ask(text=question){if(!hire||!text.trim()||busy)return;const generation=chatGeneration.current;setPage(3);setError('');setQuestion('');setBusy(true);const turn={id:demoId(),question:text};setChat(c=>[...c,turn]);
try{const r=await fetch('/api/employee/ask',{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':crypto.randomUUID()},body:JSON.stringify({question:text,hireId:hire.id,record:hire,issues:scopedIssueContext(data.issues,[hire.id]),mode:'live',interactionPurpose:new URLSearchParams(window.location.search).get('interactionTest')==='1'?'synthetic_test':undefined})});const result:any=await r.json().catch(()=>({}));if(generation!==chatGeneration.current)return;if(!r.ok){setChat(c=>c.map(x=>x.id===turn.id?{...x,...result,answered:true}:x));setError(result.error||'Could not complete the request.');return;}
setChat(c=>c.map(x=>x.id===turn.id?{...x,...result,answered:true}:x));
}
catch(e:any){if(generation!==chatGeneration.current)return;setError(e.message);setChat(c=>c.map(x=>x.id===turn.id?{...x,error:e.message}:x));setQuestion(text);}finally{if(generation===chatGeneration.current)setBusy(false)}}

if(identityError)return <div className="employee-gate"><section className="panel"><AlertCircle size={22}/><h1>New-hire workspace unavailable</h1><p>{identityError}</p></section></div>;
if(!data)return <div className="employee-gate"><p className="loading" role="status">Loading your onboarding record…</p></div>;

const x=hire?totals([hire]):null;const next=hire?nextAction(hire):null;const myIssues=hire?issuesFor(data,hire.id):[];
const selectedDoc=modal?.type==='doc'?DOCS.find(d=>d.id===modal.id):null;const selectedMilestone=modal?.type==='milestone'&&hire?hire.milestones[modal.index]:null;
const milestones=hire?hire.milestones.map((m:any,index:number)=>({m,index})).filter(({m}:any)=>filter==='all'||(filter==='done'?m.status==='Complete':m.status!=='Complete')):[];
const guides=hire?guidesFor(hire).filter((d:any)=>JSON.stringify(d).toLowerCase().includes(search.toLowerCase())):[];
function close(){setModal(null)}

return <div className="shell employee">
<aside className="sidebar"><div className="brand"><span className="eyebrow">APEX ADVISORY GROUP</span><strong>Apex Onboard<span className="brand-dot">.</span></strong><p>New hire workspace</p></div><nav aria-label="Main navigation">{NAV.map(([name,Icon],i)=><button key={name} className={page===i?'active':''} aria-current={page===i?'page':undefined} onClick={()=>changePage(i)}><Icon size={17}/>{name}{page===i&&<ChevronRight size={14} className="nav-arrow"/>}</button>)}</nav><div className="sidebar-bottom"><Badge>● Fictional demo data</Badge><p>October 15, 2026 · 12:00 PM ET</p>{!lockedHireId&&<Link className="text-button" href="/">Talent Development view <ArrowUpRight size={13}/></Link>}</div></aside>
<div className="workspace"><RoleSwitcher role="/employee"/><header><div className="topbar"><div><span className="eyebrow">DEMO PERSONA</span><div className="identity">{hire?.name||'No record selected'} {hire&&<span>· {hire.role} · {hire.cohort}</span>}</div></div><div className="top-actions">{!lockedHireId&&<label className="persona"><span className="eyebrow">DEMO PERSONA</span><select value={persona} onChange={e=>choosePersona(e.target.value)} aria-label="Demo persona">{data.hires.map((h:any)=><option key={h.id} value={h.id}>{h.name} · {h.stage}</option>)}</select></label>}{hire&&<span className="avatar" aria-hidden="true">{hire.name.split(' ').map((w:string)=>w[0]).join('')}</span>}</div></div></header>
<main>{!hire?<section className="panel"><Empty text="This demo persona is not in the current records. The demo may have been reset."/><div className="panel-foot"><button className="button primary" onClick={()=>choosePersona(data.hires[0].id)}>Use {data.hires[0].name}</button></div></section>:<>
<div className="page-heading"><div><div className="eyebrow">MY WORKSPACE <span className="breadcrumb">/ {NAV[page][0]}</span></div><h1>{page===0?`Welcome, ${hire.name.split(' ')[0]}`:NAV[page][0]}</h1><p>{HEADINGS[page]}</p></div>{page===0?<Badge><Clock size={12}/>Oct 15, 2026</Badge>:page===3?<Badge tone="accent"><Sparkles size={12}/>Hugging Face</Badge>:null}</div>

{page===0&&<><EmployeeModules state={data} hireId={hire.id}/><div className="stats">{[{label:'MY PROGRESS',value:`${x!.complete}/${x!.total}`,sub:`${pct(x!.complete,x!.total)}% of your checklist`,click:()=>{changePage(1);setFilter('all')}},{label:'OVERDUE',value:x!.overdue,sub:'Incomplete past their due date',click:()=>{changePage(1);setFilter('todo')}},{label:'BLOCKED',value:x!.blocked,sub:x!.blocked?'Waiting on help':'Nothing blocked',click:()=>{changePage(1);setFilter('todo')}}].map((s,i)=><button className={'stat '+(i===2&&x!.blocked?'stat-attention':'')} onClick={s.click} key={s.label}><span className="eyebrow">{s.label}</span><strong>{s.value}</strong><span className="muted small">{s.sub}</span><ArrowUpRight size={14}/></button>)}</div>
<div className="grid-two"><section className="panel"><div className="panel-heading"><h2>Your next step</h2>{next&&<Badge tone={statusTone(next.status)}>{next.status}</Badge>}</div>{next?<div className="next-step"><h3>{next.title}</h3><p className="muted small">Due {next.due}{overdue(next)?' · overdue':''}</p>{lockedByProgram(next)?<p><strong>Recorded blocker:</strong> {next.note} Your team lead or Talent Development will clear it; you don’t need to work around it.</p>:next.employeeNote?<p>Your note: {next.employeeNote}</p>:null}<div className="row"><button className="button" onClick={()=>openDoc(next.doc)}><FileText size={14}/>{docTitle(next.doc)}</button>{!lockedByProgram(next)&&<button className="button primary" onClick={()=>setModal({type:'milestone',index:next.index})}>Update status</button>}<button className="text-button push" onClick={()=>draftQuestion(`What do I need to do for ${next.title.toLowerCase()}?`)}><Sparkles size={13}/>Ask Apex</button></div></div>:<div className="empty"><Check size={24}/><p>You have completed every onboarding milestone.</p></div>}</section>
<section className="panel"><div className="panel-heading"><h2>Coming up</h2><span className="muted small">Incomplete · by due date</span></div>{upcoming(hire,4).map((m:any)=><button className="bottleneck" key={m.title} onClick={()=>{changePage(1);setFilter('todo')}}><span><strong>{m.title}</strong><span className="muted small">Due {m.due} · {m.status}{overdue(m)?' · overdue':''}</span></span><ChevronRight size={15}/></button>)}{!upcoming(hire).length&&<Empty text="Nothing left to do. Your checklist is complete."/>}<div className="panel-foot"><button className="text-button" onClick={()=>{changePage(1);setFilter('all')}}>View full checklist <ArrowRight size={14}/></button></div></section></div>
<div className="grid-two"><section className="panel"><div className="panel-heading"><h2>Known issues affecting you</h2><Badge>{myIssues.filter((i:any)=>i.status!=='Resolved').length} open</Badge></div>{myIssues.map((i:any)=><div className="history-item" key={i.id}><Badge tone={i.status==='Resolved'?'success':'attention'}>{i.status}</Badge><p><strong>{i.title}</strong></p><span className="muted small">Talent Development owns this issue. Follow your lead’s instructions until it is resolved.</span></div>)}{!myIssues.length&&<Empty text="No known program issues affect you right now."/>}</section>
<section className="panel"><div className="panel-heading"><h2>Your details and team</h2><Users size={16}/></div><div className="context-grid">{[['ROLE',hire.role],['COHORT',hire.cohort],['PRACTICE',hire.practice],['STAGE',hire.stage],['START DATE',hire.start],['TEAM LEAD',hire.lead],['BUDDY',hire.buddy]].map(([k,v])=><div key={k}><small>{k}</small>{v}</div>)}</div><p className="panel-note">Talent Development manages these details. Contact them if anything looks wrong.</p></section></div></>}

{page===1&&<section className="panel"><div className="tools"><div className="segmented" role="group" aria-label="Filter checklist">{[['all','All'],['todo','To do'],['done','Done']].map(([k,l])=><button key={k} className={filter===k?'selected':''} aria-pressed={filter===k} onClick={()=>setFilter(k)}>{l}</button>)}</div><span className="muted small">{x!.complete} of {x!.total} complete</span><div className="checklist-progress"><Progress n={x!.complete} d={x!.total}/></div></div>
<div className="checklist">{milestones.map(({m,index}:any)=><div className="milestone" key={m.title}><div className="row">{m.status==='Complete'?<Check size={17}/>:<span className="empty-check"/>}<strong>{m.title}</strong>{overdue(m)&&<Badge tone="attention">Overdue</Badge>}<Badge tone={statusTone(m.status)}>{m.status}</Badge></div><p className="muted small">Due {m.due}{m.updatedBy==='employee'?' · Last updated by you':''}</p>{lockedByProgram(m)&&<p><strong>Recorded blocker:</strong> {m.note}</p>}{m.employeeNote&&<p>Your note: {m.employeeNote}</p>}<div className="row"><button className="text-button" onClick={()=>openDoc(m.doc)}><FileText size={13}/>{docTitle(m.doc)}</button>{lockedByProgram(m)?<span className="muted small push">Your lead or Talent Development will clear this blocker</span>:<button className="text-button push" onClick={()=>setModal({type:'milestone',index})}>Update status</button>}</div></div>)}{!milestones.length&&<Empty text={filter==='done'?'No completed milestones yet.':'Nothing left to do. Your checklist is complete.'}/>}</div>
<div className="panel-foot muted small">Your updates are visible to your team lead and Talent Development. Checklist progress does not measure performance.</div></section>}

{page===2&&<><ReferenceLibrary role="new_hire"/><label className="search standalone"><Search size={16}/><input placeholder="Search guides and passages…" aria-label="Search guides" value={search} onChange={e=>setSearch(e.target.value)}/></label><div className="doc-list">{guides.map((d:any)=><section className="panel doc-card" key={d.id}><span className="doc-icon"><BookOpen size={20}/></span><div><span className="eyebrow">{d.id} · FICTIONAL DEMO POLICY</span><h2>{d.title}</h2><p>{d.owner} · v{d.version} · Reviewed {d.review}</p><span className="muted small">{hire.milestones.filter((m:any)=>m.doc===d.id).map((m:any)=>m.title).join(' · ')||'General guidance for your stage'}</span></div><button className="button" onClick={()=>openDoc(d.id)}>Open <ArrowRight size={14}/></button></section>)}</div>{!guides.length&&<Empty text="No guides match your search."/>}<div className="gap-note"><AlertCircle size={18}/><div><strong>Not yet published: client-site dress code</strong><p>There is no approved guidance yet. Ask {askLead(hire.lead)}.</p></div></div></>}

{page===3&&<>{status.configured===false&&<div className="banner"><AlertCircle size={17}/><span>Ask the site owner to connect Hugging Face. You can still open the guides.</span></div>}
<div className="chat-panel">{!chat.length?<div className="chat-empty"><div className="assistant-mark"><Sparkles size={24}/></div><h2>What do you need to know?</h2><p>Answers come from published onboarding guidance and your own checklist.</p><div className="suggestions">{EMPLOYEE_SUGGESTIONS.map(q=><button key={q} onClick={()=>ask(q)}>{q}<ArrowUpRight size={14}/></button>)}</div></div>:<div className="chat-history">{chat.map((turn:any)=><article className="turn" key={turn.id}><div className="user-message">{turn.question}</div><div className="answer"><div className="row"><Sparkles size={16}/><strong>Ask Apex</strong><Badge>{answerLabel(turn)}</Badge></div>{turn.error?<p className="error-text">{turn.error}</p>:turn.answered?<SharedAnswer turn={turn}/>:<p className="loading">Checking your sources…</p>}<InteractionFeedback turn={turn}/>{turn.logging?.managerShareEligible&&turn.interactionId&&<ManagerSharing id={turn.interactionId} scope={turn.logging.managerShareScope}/>}</div></article>)}</div>}</div>
<InteractionHistory key={hire.id} role="new_hire" hireId={hire.id}/><form className="composer" onSubmit={e=>{e.preventDefault();ask()}}><textarea ref={questionInput} aria-label="Question for Ask Apex" maxLength={1500} placeholder="Ask about timesheets, expenses, access, benefits, or a milestone…" value={question} onChange={e=>setQuestion(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();ask()}}}/><div className="row"><span className="muted small">Hugging Face uses your question and checklist · Enter to send</span><button className="button primary push" disabled={!question.trim()||busy} type="submit"><Send size={14}/>{busy?'Working…':'Send'}</button></div></form>{error&&<p role="alert" className="error-text">{error}</p>}<div className="row chat-footer"><button className="text-button" onClick={()=>{setChat([]);setError('')}} disabled={busy}>Clear conversation</button><span className="muted small">Questions are saved privately for this account/browser for up to 30 days. Sharing with a reviewer is optional. Use synthetic data only.</span></div></>}
</>}
<footer><span>APEX ADVISORY GROUP</span>Fictional data · New hire view · Changes save in this browser and appear in the Talent Development view</footer></main></div>
{notice&&<div role="status" className="toast">{notice}<button className="icon-button" aria-label="Dismiss notification" onClick={()=>setNotice('')}><X size={14}/></button></div>}
{modal&&<div className="overlay" onClick={close}><section role="dialog" aria-modal="true" aria-label={selectedDoc?.title||selectedMilestone?.title||'Dialog'} className="dialog" onClick={e=>e.stopPropagation()} onKeyDown={e=>{if(e.key==='Escape')close()}}><button className="icon-button close" aria-label="Close dialog" onClick={close} autoFocus={!!selectedDoc}><X size={19}/></button>
{selectedDoc&&<><span className="eyebrow">{selectedDoc.id} · FICTIONAL DEMO POLICY</span><h2 className="dialog-title">{selectedDoc.title}</h2><p className="muted">{selectedDoc.owner} · v{selectedDoc.version} · Reviewed {selectedDoc.review}</p>{selectedDoc.reconstructed&&<div className="banner">Reconstructed sample text for this demo, not an official policy.</div>}{selectedDoc.sections.map(s=><section className="policy-section" key={s.id}><h3>{s.id}: {s.title}</h3><p>{s.text}</p></section>)}</>}
{selectedMilestone&&<UpdateForm milestone={selectedMilestone} onSave={update=>{const result=applyEmployeeUpdate(dataRef.current,hire!.id,modal.index,update);if(result.error)return result.error;save(result.state);close();flash('Update saved. Your team lead and Talent Development can see it.');return null;}}/>}
</section></div>}
</div>
}

function UpdateForm({milestone,onSave}:{milestone:any,onSave:(update:{status:string,note:string})=>string|null}){
const [status,setStatus]=useState(milestone.status);const [note,setNote]=useState(milestone.employeeNote||'');const [error,setError]=useState<string|null>(null);
return <form onSubmit={e=>{e.preventDefault();setError(onSave({status,note}))}}><span className="eyebrow">UPDATE YOUR CHECKLIST</span><h2 className="dialog-title">{milestone.title}</h2><p className="muted small">Due {milestone.due}</p>
<label className="field">Status<select autoFocus value={status} onChange={e=>setStatus(e.target.value)}>{EMPLOYEE_STATUSES.map(s=><option key={s}>{s}</option>)}</select></label>
<label className="field">{status==='Blocked'?'What is blocking you? (required)':'Note for your lead (optional)'}<textarea required={status==='Blocked'} maxLength={NOTE_LIMIT} value={note} onChange={e=>setNote(e.target.value)} placeholder={status==='Blocked'?'For example: I don’t have the project code for my client.':'Anything your lead should know…'}/></label>
<p className="muted small">{note.length}/{NOTE_LIMIT} · Your team lead and Talent Development can see this update. It does not submit a timesheet or update HR systems.</p>
{error&&<p role="alert" className="error-text">{error}</p>}<button className="button primary">Save update</button></form>
}
