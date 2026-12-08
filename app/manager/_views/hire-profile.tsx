import React from 'react';
import {AlertCircle,Check,CalendarCheck,CalendarClock,Circle,CircleDot,RotateCcw,Sparkles,X} from 'lucide-react';
import {TRAININGS,MANAGER,progress,trainingProgress,flagReasons,overdueTrainings,stepState,discussionView} from '@/app/manager/core.mjs';
import {Badge,trainingTitle,discussionDue,monthDay,whenLabel} from './shared';
import {AUTO_NOTE,escalatedIds} from './actions';
// How one step reads in the pathway. Every state has an icon and words, so nothing relies on color alone.
export function stepView(h:any,tr:any,s:string,talk:any){
 if(s==='Discuss'){
  if(!talk)return {icon:Circle,tone:'',text:'Discuss · Not reached'};
  const later=tr.steps.slice(tr.steps.indexOf('Discuss')+1);const movedOn=later.some((x:string)=>stepState(h,tr.id,x).status!=='Not started');
  if(talk.status==='Complete')return {icon:Check,tone:'success',text:'Discuss · Complete'};
  // An open meeting is the manager's task. It never holds the hire back, so the label says so.
  if(talk.status==='Scheduled')return {icon:CalendarCheck,tone:'',text:`Discuss · Scheduled ${monthDay(talk.when)}${movedOn?' (moved on)':' · can continue'}`};
  return {icon:CalendarClock,tone:'',text:`Discuss${movedOn?' (moved on)':''} · To schedule${movedOn?'':' · can continue'}`};
 }
 const st=stepState(h,tr.id,s);const quiz=st.quiz!=null?` ${st.quiz}%`:'';
 if(st.status==='Complete')return {icon:Check,tone:'success',text:s+quiz};
 if(st.status==='Blocked')return {icon:X,tone:'attention',text:`${s} (Blocked)`};
 if(st.status==='Retake needed')return {icon:RotateCcw,tone:'attention',text:`${s}${quiz} · Retake needed`};
 if(st.status==='In progress')return {icon:CircleDot,tone:'',text:`${s} · In progress`};
 return {icon:Circle,tone:'',text:`${s} · Not started`};
}
export function HireProfile({state,hire,act,askAbout}:{state:any,hire:any,act:(type:string,payload:any)=>void,askAbout:()=>void}){
 const clock=state.clock;const p=progress(hire);const reasons=flagReasons(hire,clock);const late=new Map(overdueTrainings(hire,clock).map((x:any)=>[x.tr.id,x.late]));
 const talks=state.discussions.filter((t:any)=>t.hireId===hire.id).map((t:any)=>discussionView(t,clock));
 const mods=state.assignments.filter((a:any)=>a.hireId===hire.id);const nudges=[...state.nudges.filter((n:any)=>n.hireId===hire.id),...state.autoNudges.filter((n:any)=>n.hireId===hire.id).map((n:any)=>({...n,auto:true}))];
 const auto=escalatedIds(state);const nextTalk=talks.filter((t:any)=>t.status==='To schedule').sort((a:any,b:any)=>a.due.localeCompare(b.due))[0];
 const moduleTitle=(id:string)=>state.teamModules.find((m:any)=>m.id===id)?.title||id;
 return <>
 <span className="eyebrow">HIRE PROFILE · {hire.id}</span><h2 className="dialog-title">{hire.name}</h2>
 <div className="context-grid"><div><small>COHORT</small>{hire.cohort}</div><div><small>START DATE</small>{hire.start}</div><div><small>MANAGER</small>{MANAGER.name}</div><div><small>BUDDY</small>{hire.buddy}</div><div><small>CLIENT</small>{hire.client}</div><div><small>ROLE · STAGE</small>{hire.role} · {hire.stage}</div></div>
 {reasons.length?<div className="banner flag-banner"><AlertCircle size={17}/><div><strong>Why flagged</strong>{reasons.map((r:any,i:number)=><p key={i}>{r.text}</p>)}</div></div>:<p className="muted small">Not flagged: nothing is blocked, 3+ business days overdue, scored 60% or lower, or inactive for 72+ weekday hours.</p>}
 <div className="mini-stats"><div><strong>{p.pct}%</strong>Progress</div><div><strong>{mods.filter((a:any)=>a.status==='Complete').length}/{mods.length}</strong>Team modules</div><div><strong>{talks.filter((t:any)=>t.status==='Complete').length}/{talks.length}</strong>Discussions</div></div>
 <div className="row"><button className="button primary" onClick={()=>act('nudge',{hireId:hire.id})}>Send nudge</button><button className="button" disabled={!nextTalk} title={nextTalk?undefined:'No discussion is waiting to be scheduled'} onClick={()=>act('schedule',{taskId:nextTalk.id})}>Schedule discussion</button><button className="button" onClick={()=>act('assign',{hireId:hire.id})}>Assign team module</button><button className="button" onClick={askAbout}><Sparkles size={14}/>Ask Apex about this hire</button></div>
 <h3>Canonical onboarding checklist</h3>{hire.milestones.map((m:any)=><div className="milestone" key={m.title}><strong>{m.title}</strong><p>{m.status} · Due {m.due}</p>{m.note&&<p>Program note: {m.note}</p>}{m.employeeNote&&<p>Employee report: {m.employeeNote}</p>}</div>)}<h3>Learning pathway · illustrative extension</h3>
 {TRAININGS.map((tr:any)=>{const tp=trainingProgress(hire,tr);const talk=talks.find((t:any)=>t.trainingId===tr.id);const blocked=tr.steps.map((s:string)=>({s,...stepState(hire,tr.id,s)})).filter((st:any)=>st.status==='Blocked'&&st.note);return <div className="milestone" key={tr.id}>
  <div className="row">{tp.complete?<Check size={17}/>:<span className="empty-check"/>}<strong>{tr.title}</strong><span className="muted small">{tp.pct}%</span>{late.has(tr.id)&&<Badge tone="attention">Overdue · {late.get(tr.id)} business {late.get(tr.id)===1?'day':'days'}</Badge>}</div>
  <p className="muted small">Due {tr.due[hire.cohort]} · {tp.done}/{tp.total} counted steps · <button className="text-button inline" onClick={()=>act('doc',{docId:tr.doc})}>{tr.doc}</button></p>
  <div className="row step-strip">{tr.steps.map((s:string)=>{const v=stepView(hire,tr,s,talk);const Icon=v.icon;return <Badge key={s} tone={v.tone}><Icon size={11} aria-hidden/>{v.text}</Badge>})}</div>
  {blocked.map((st:any,i:number)=><p key={i} className="small warn-text">{st.s} is blocked by: {st.note}{talk&&talk.status!=='Complete'?' (Not by the open discussion.)':''}</p>)}
 </div>})}
 <h3>Discussion history</h3>{talks.length?talks.map((t:any)=><div className="history-item" key={t.id}><div className="row"><Badge tone={t.status==='Complete'?'success':t.late?'attention':''}>{t.status}</Badge><strong>{trainingTitle(t.trainingId)}</strong>{t.status==='Scheduled'&&<Badge>Simulated</Badge>}{t.status==='To schedule'&&<button className="text-button push" onClick={()=>act('schedule',{taskId:t.id})}>Schedule</button>}{t.status==='Scheduled'&&<button className="text-button push" onClick={()=>act('complete',{taskId:t.id})}>Mark complete</button>}</div><p className="muted small">{t.id} · Reached {monthDay(t.reached)} · {discussionDue(t,clock)}</p>{auto.has(t.id)&&<p className="small warn-text">{AUTO_NOTE}</p>}{t.note&&<p>Note: {t.note}</p>}{t.status!=='Complete'&&TRAININGS.find((tr:any)=>tr.id===t.trainingId)?.talkingPoints.length?<p className="small muted">Talking points: {TRAININGS.find((tr:any)=>tr.id===t.trainingId)?.talkingPoints.join(' · ')}</p>:null}</div>):<p className="muted small">No discussions yet.</p>}
 <h3>Nudge history</h3>{nudges.length?nudges.map((n:any)=><div className="history-item" key={n.id}><div className="row"><Badge>{n.auto?'Auto-nudge · Simulated':'Simulated'}</Badge><span className="muted small">{whenLabel(n.date)}</span></div><p>{n.auto?`To ${n.to}: ${trainingTitle(state.discussions.find((t:any)=>t.id===n.discussionId)?.trainingId)} discussion. ${AUTO_NOTE}`:`To ${n.to}: ${n.message}`}</p></div>):<p className="muted small">No nudges yet.</p>}
 <h3>Team modules</h3>{mods.length?mods.map((a:any)=><div className="history-item" key={a.id}><div className="row"><Badge>{a.status}</Badge><strong>{moduleTitle(a.moduleId)}</strong></div><p className="muted small">Due {a.due} · Not counted in progress</p></div>):<p className="muted small">No team modules assigned.</p>}
 <p className="panel-note">Fictional records. Progress counts completed Learn, See, Apply, and Use steps. Discuss steps and team modules never count. A hire can always move past Discuss without waiting for the meeting.</p>
 </>
}
