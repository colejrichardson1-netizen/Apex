'use client';
import './manager.css';
import {makeSeed as canonicalSeed,totals} from '../core.js';
import {RoleSwitcher} from '../role-switcher';
import {scopedIssueContext} from '../role-issue-context.js';
import {loadDemoState,saveDemoState,observeDemoState} from '../demo-state.js';
import {managerState,extensionOnly} from './integration.js';
import {ReferenceLibrary} from '../role-common';
import React,{useEffect,useRef,useState} from 'react';
import {LayoutGrid,Users,Route,GraduationCap,BookOpen,MessageSquare,ChevronRight,Clock,Filter,RotateCcw,SlidersHorizontal,X} from 'lucide-react';
import {makeSeed,applyAutoNudges,COHORTS,CLOCK_DEFAULT,CLOCK_LATER,MANAGER} from './core.mjs';
import {Badge,clockLabel,longDate,shortDate,trainingTitle,whenLabel} from './_views/shared';
import {NudgeForm,ScheduleForm,CompleteForm,AssignForm} from './_views/actions';
import {Overview} from './_views/overview';
import {MyTeam,type TeamView} from './_views/my-team';
import {HireProfile} from './_views/hire-profile';
import {Pathways} from './_views/pathways';
import {TrainingHub,ModuleForm,ProposeForm} from './_views/training-hub';
import {Library,DocView} from './_views/library';
import {Assistant,AssistantPopup} from './_views/assistant';
const NAV=[['Overview',LayoutGrid],['My Team',Users],['Learning Pathways',Route],['Training Hub',GraduationCap],['Knowledge Library',BookOpen],['Ask Apex',MessageSquare]] as const;
const SUBTITLES=['What needs your attention on your team.','Your direct reports, how they’re doing, and what’s next.','Where your hires are stuck in their learning.','Firm trainings, team modules, and what’s new.','Published guidance, source ownership, and known content gaps. Read-only for managers.','Your team assistant. Every answer starts with evidence.'];
const STORAGE='apex-manager-demo-v1';
const EMPTY_FILTERS={cohort:'',stage:''};
const EMPTY_VIEW:TeamView={search:'',flaggedOnly:false,sort:'name'};
function demoId(){return typeof crypto.randomUUID==='function'?crypto.randomUUID().slice(0,8):Math.random().toString(36).slice(2,10)}
// Runs applyAutoNudges (idempotent) and logs each newly created auto-nudge once in Recent activity.
function withAutoNudges(s:any){const before=s.autoNudges.length;applyAutoNudges(s);for(const n of s.autoNudges.slice(before)){const t=s.discussions.find((d:any)=>d.id===n.discussionId);s.activity.unshift({text:`Auto-nudge to ${n.to}: ${s.hires.find((h:any)=>h.id===n.hireId)?.name}’s ${trainingTitle(t?.trainingId)} discussion is ${n.late} business days late. Visible to Talent Development.`,date:n.date,kind:'auto'})}return s}
function seed(){return withAutoNudges(managerState(typeof window==='undefined'?canonicalSeed():loadDemoState()))}
export default function Home(){
 const [state,setState]=useState<any>(()=>withAutoNudges(managerState(canonicalSeed())));const [page,setPage]=useState(0);const [filters,setFilters]=useState(EMPTY_FILTERS);const [teamView,setTeamView]=useState(EMPTY_VIEW);
 const [modal,setModal]=useState<any>(null);const [status,setStatus]=useState<any>({configured:null,model:null});const [notice,setNotice]=useState('');
 // Ask Apex conversation, shared by the full page and the pop-up. It lives in memory only and is cleared by Reset demo.
 const [chat,setChat]=useState<any[]>([]);const [question,setQuestion]=useState('');const [hireContext,setHireContext]=useState<string|null>(null);const [busy,setBusy]=useState(false);const [error,setError]=useState('');const [popupOpen,setPopupOpen]=useState(false);const questionInput=useRef<HTMLTextAreaElement>(null);
 useEffect(()=>{if(hireContext)questionInput.current?.focus()},[hireContext,popupOpen,page]);
 const hireById=(id:string)=>state.hires.find((h:any)=>h.id===id);
 // Saved demo state is only readable after mount; reading it during render would mismatch the server HTML.
 useEffect(()=>{setState(seed());fetch('/api/status').then(r=>r.json()).then(setStatus).catch(()=>{});return observeDemoState((c:any)=>setState(managerState(c)))},[]);
 function persist(next:any){const canonical=loadDemoState();canonical.managerExtension=extensionOnly(next);try{saveDemoState(canonical);setState(managerState(canonical))}catch{setNotice('Browser storage unavailable.');setState(next)}}
 function changePage(n:number){setPage(n);setModal(null);setTeamView(EMPTY_VIEW);}
 function go(n:number,view:Partial<TeamView>={}){changePage(n);setTeamView({...EMPTY_VIEW,...view});}
 function openHire(id:string){setModal({type:'hire',id})}
 function flash(text:string){setNotice(text);setTimeout(()=>setNotice(''),5000)}
 // Opens an action form. Forms opened from a profile return to it after saving.
 function act(type:string,payload:any){setModal({type,...payload,back:modal?.type==='hire'?modal.id:undefined})}
 function mutate(fn:(s:any)=>void,activity:string){const next=structuredClone(state);fn(next);next.activity.unshift({text:activity,date:next.clock,kind:'simulated'});persist(next);}
 function done(text:string){if(modal?.back)setModal({type:'hire',id:modal.back});else setModal(null);flash(text)}
 function setClock(clock:string){if(clock===state.clock)return;const next=structuredClone(state);next.clock=clock;withAutoNudges(next);persist(next);}
 async function ask(text=question){if(!text.trim()||busy)return;setError('');setQuestion('');setBusy(true);const turn={question:text,hireName:hireContext?hireById(hireContext)?.name:null,answer:null};setChat(c=>[...c,turn]);try{const r=await fetch('/api/manager/ask',{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':crypto.randomUUID()},body:JSON.stringify({question:text,records:state.hires,issues:scopedIssueContext(loadDemoState().issues,state.hires.map((h:any)=>h.id)),extension:extensionOnly(state),mode:'live',hireId:hireContext,interactionPurpose:new URLSearchParams(window.location.search).get('interactionTest')==='1'?'synthetic_test':undefined})});const result:Record<string,any>=await r.json();if(!r.ok){setChat(c=>c.map(x=>x===turn?{...x,...result}:x));setError(result.error||'Could not complete the request.');return;}setChat(c=>c.map(x=>x===turn?{...x,...result}:x));}catch(e:any){setError(e.message);setChat(c=>c.map(x=>x===turn?{...x,error:e.message}:x));setQuestion(text);}finally{setBusy(false)}}
 // Draft with AI: on any failure the pre-filled message stays in place.
 async function draftNudge(hire:any):Promise<string|null>{try{const r=await fetch('/api/manager/ask',{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':crypto.randomUUID()},body:JSON.stringify({question:`Draft a follow-up message for ${hire.name} using their current onboarding record.`,records:state.hires,issues:scopedIssueContext(loadDemoState().issues,state.hires.map((h:any)=>h.id)),extension:extensionOnly(state),hireId:hire.id,mode:'live',interactionPurpose:new URLSearchParams(window.location.search).get('interactionTest')==='1'?'synthetic_test':undefined})});const result:Record<string,any>=await r.json();if(!r.ok||result.mode!=='live'||!result.drafts?.[0]?.body)throw new Error(result.error||'Ask Apex could not verify a draft.');flash('AI draft ready. Review citations; saving a nudge is simulated and sends nothing.');return result.drafts[0].body}catch(e:any){flash(`${e.message} The pre-filled message is kept.`);return null}}
 function askAboutHire(hire:any){if(busy){flash('Wait for the current answer before switching hires.');return}setHireContext(hire.id);setQuestion('');setError('');setModal(null);if(page!==5)setPopupOpen(true);}
 const assistant={chat,question,setQuestion,busy,error,configured:status.configured,hireName:hireContext?hireById(hireContext)?.name||null:null,clearHire:()=>setHireContext(null),ask,clear:()=>{setChat([]);setError('')},openDoc:(id:string)=>act('doc',{docId:id}),openHire,inputRef:questionInput};
 function close(){setModal(null)}
 const task=modal?.taskId?state.discussions.find((d:any)=>d.id===modal.taskId):null;
 const back=modal?.back?()=>setModal({type:'hire',id:modal.back}):undefined;
 const stages=[...new Set<string>(state.hires.map((h:any)=>h.stage))];
 const scoped=state.hires.filter((h:any)=>(!filters.cohort||h.cohort===filters.cohort)&&(!filters.stage||h.stage===filters.stage));
 const selectedHire=modal?.type==='hire'?state.hires.find((h:any)=>h.id===modal.id):null;
 return <div className="shell manager">
 <aside className="sidebar"><div className="brand"><span className="eyebrow">APEX ADVISORY GROUP</span><strong>Apex Onboard<span className="brand-dot">.</span></strong><p>Manager workspace</p></div><nav aria-label="Main navigation">{NAV.map(([name,Icon],i)=><button key={name} className={page===i?'active':''} onClick={()=>changePage(i)}><Icon size={17}/>{name}{page===i&&<ChevronRight size={14} className="nav-arrow"/>}</button>)}</nav><div className="sidebar-bottom"><Badge>● Fictional demo data</Badge><p>{clockLabel(state.clock)}</p></div></aside>
 <div className="workspace"><RoleSwitcher role="/manager"/><header><div className="topbar"><div><span className="eyebrow">DEMO PERSONA</span><div className="identity">{MANAGER.name} <span>· {MANAGER.title}</span></div></div><div className="top-actions"><button className="button" onClick={()=>setModal({type:'settings'})}><SlidersHorizontal size={14}/>Demo controls</button><button className="button" onClick={()=>setModal({type:'reset'})}><RotateCcw size={14}/>Reset demo</button><span className="avatar">{MANAGER.initials}</span></div></div><div className="filterbar"><span className="eyebrow scope-label"><Filter size={12}/>SCOPE</span><Badge tone="accent">{MANAGER.practice}</Badge>{(['cohort','stage'] as const).map(key=><label key={key}><span className="sr-only">{key}</span><select value={filters[key]} onChange={e=>setFilters({...filters,[key]:e.target.value})}><option value="">All {key==='cohort'?'cohorts':'stages'}</option>{(key==='cohort'?COHORTS:stages).map((v:string)=><option key={v}>{v}</option>)}</select></label>)}<span className="muted small">{scoped.length} hires in scope</span>{(filters.cohort||filters.stage)&&<button className="text-button" onClick={()=>setFilters(EMPTY_FILTERS)}>Clear filters</button>}</div><p className="filter-note">Checklist uses canonical records. Learning pathways are separate illustrative fixtures; Discuss never blocks progress. Only Maya and Ethan are assigned to Sarah in the canonical roster.</p></header>
 <main><div className="page-heading"><div><div className="eyebrow">TEAM WORKSPACE <span className="breadcrumb">/ {NAV[page][0]}</span></div><h1>{NAV[page][0]}</h1><p>{SUBTITLES[page]}</p></div>{page===0&&<Badge><Clock size={12}/>{shortDate(state.clock)}</Badge>}</div>
 {page===0&&<section className="panel"><div className="panel-heading"><h2>Canonical onboarding checklist</h2></div><p className="panel-note">{totals(scoped).complete}/{totals(scoped).total} milestones complete · {totals(scoped).support} hires need support · Changes from the new-hire view appear here.</p></section>}
 {page===0&&<Overview state={state} scoped={scoped} go={go} openHire={openHire} act={act}/>}
 {page===1&&<MyTeam state={state} scoped={scoped} view={teamView} setView={setTeamView} openHire={openHire} act={act}/>}
 {page===2&&<Pathways state={state} scoped={scoped} openHire={openHire}/>}
 {page===3&&<TrainingHub state={state} act={act}/>}
 {page===4&&<><ReferenceLibrary role="manager"/><Library openDoc={id=>act('doc',{docId:id})}/></>}
 {page===5&&<Assistant {...assistant}/>}
 <footer><span>APEX ADVISORY GROUP</span>Fictional data · Manager prototype · Changes save in this browser</footer></main></div>
 <AssistantPopup {...assistant} open={popupOpen&&page!==5} setOpen={setPopupOpen} openFull={()=>{setPopupOpen(false);changePage(5)}}/>
 {notice&&<div role="status" className="toast">{notice}<button className="icon-button" aria-label="Dismiss notification" onClick={()=>setNotice('')}><X size={14}/></button></div>}
 {modal&&<div className="overlay" onClick={close}><section role="dialog" aria-modal="true" aria-label={selectedHire?.name||({reset:'Reset demo',settings:'Demo controls',nudge:'Send nudge',schedule:'Schedule discussion',complete:'Mark discussion complete',assign:'Assign team module',doc:'Document',module:'Team module',propose:'Propose practice-wide training'} as Record<string,string>)[modal.type]} className={'dialog '+(selectedHire?'drawer':'')} onClick={e=>e.stopPropagation()} onKeyDown={e=>{if(e.key==='Escape')close()}}><button className="icon-button close" aria-label="Close dialog" onClick={close}><X size={19}/></button>
 {selectedHire&&<HireProfile state={state} hire={selectedHire} act={act} askAbout={()=>askAboutHire(selectedHire)}/>}
 {modal.type==='nudge'&&<NudgeForm key={modal.hireId} hire={hireById(modal.hireId)} clock={state.clock} onDraft={draftNudge} onBack={back} onSave={message=>{const h=hireById(modal.hireId);mutate(s=>{s.nudges.unshift({id:'N-'+demoId(),hireId:h.id,to:h.name,message,date:s.clock})},`Nudge to ${h.name}: “${message.length>90?message.slice(0,90)+'…':message}”`);done('Saved. No message was delivered.')}}/>}
 {modal.type==='schedule'&&task&&<ScheduleForm task={task} hire={hireById(task.hireId)} clock={state.clock} onBack={back} onSave={when=>{mutate(s=>{const t=s.discussions.find((d:any)=>d.id===task.id);t.status='Scheduled';t.when=when},`Scheduled ${hireById(task.hireId).name}’s ${trainingTitle(task.trainingId)} discussion for ${whenLabel(when)}. No invite sent.`);done('Discussion scheduled. No calendar invite was sent.')}}/>}
 {modal.type==='complete'&&task&&<CompleteForm task={task} hire={hireById(task.hireId)} clock={state.clock} onBack={back} onSave={note=>{mutate(s=>{const t=s.discussions.find((d:any)=>d.id===task.id);t.status='Complete';t.note=note;t.completed=s.clock},`Completed ${hireById(task.hireId).name}’s ${trainingTitle(task.trainingId)} discussion.`);done('Discussion marked complete.')}}/>}
 {modal.type==='doc'&&<DocView id={modal.docId} onBack={back}/>}
 {modal.type==='module'&&<ModuleForm key={modal.moduleId||'new'} module={state.teamModules.find((m:any)=>m.id===modal.moduleId)} onSave={(title,description,link)=>{if(modal.moduleId){mutate(s=>{Object.assign(s.teamModules.find((m:any)=>m.id===modal.moduleId),{title,description,link})},`Edited team module “${title}”.`);done('Team module saved.')}else{const id='TM-'+demoId();mutate(s=>{s.teamModules.push({id,title,owner:MANAGER.name,description,link})},`Created team module “${title}”.`);setModal({type:'assign',moduleId:id});flash('Team module created. Assign it now, or close this dialog.')}}}/>}
 {modal.type==='propose'&&<ProposeForm onSave={(title,practice,reason)=>{mutate(s=>{s.submissions.unshift({id:'P-'+demoId(),title,practice,reason,status:'Submitted · Awaiting Talent Development · Simulated',date:s.clock})},`Proposed practice-wide training “${title}” to Talent Development.`);done('Proposal saved. Nothing was sent to Talent Development.')}}/>}
 {modal.type==='assign'&&<AssignForm key={modal.moduleId||modal.hireId||'assign'} state={state} hireId={modal.hireId} moduleId={modal.moduleId} onBack={back} onSave={(hireId,moduleId,due)=>{const m=state.teamModules.find((x:any)=>x.id===moduleId);mutate(s=>{s.assignments.push({id:'A-'+demoId(),moduleId,hireId,due,status:'Assigned'})},`Assigned “${m.title}” to ${hireById(hireId).name}, due ${due}.`);done('Team module assigned.')}}/>}
 {modal.type==='settings'&&<><span className="eyebrow">DEMO CONTROLS</span><h2 className="dialog-title">Demo date</h2><div className="date-choices" role="radiogroup" aria-label="Demo date">{[CLOCK_DEFAULT,CLOCK_LATER].map(c=><label className="checkbox" key={c}><input type="radio" name="demo-date" checked={state.clock===c} onChange={()=>setClock(c)}/>{longDate(c)}{c===CLOCK_DEFAULT?' (default)':''}</label>)}</div><p className="muted small">No hire activity is simulated when time moves forward.</p><h3>Hugging Face</h3><Badge tone={status.configured?'success':''}>{status.configured?'Configured':'Not configured'}</Badge>{status.model&&<p>Model: <code>{status.model}</code></p>}<p className="muted small">The server stores the model connection.</p></>}
 {modal.type==='reset'&&<><h2 className="dialog-title">Reset this demo?</h2><p>Reset only manager simulations and the displayed conversation. Canonical employee records and saved server interactions remain intact.</p><div className="row"><button className="button" onClick={close}>Cancel</button><button className="button primary" onClick={()=>{persist(withAutoNudges(managerState(loadDemoState(),makeSeed())));setChat([]);setQuestion('');setError('');setHireContext(null);setPopupOpen(false);setFilters(EMPTY_FILTERS);setTeamView(EMPTY_VIEW);close();flash('Demo restored.')}}>Reset demo</button></div></>}
 </section></div>}
 </div>
}
