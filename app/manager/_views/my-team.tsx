import React from 'react';
import {Search} from 'lucide-react';
import {progress,flagReasons,discussionView} from '@/app/manager/core.mjs';
import {Badge,Progress,Empty,initials,trainingTitle,discussionDue,currentStep} from './shared';
import {escalatedIds} from './actions';
export type TeamView={search:string,flaggedOnly:boolean,sort:string};
export function MyTeam({state,scoped,view,setView,openHire,act}:{state:any,scoped:any[],view:TeamView,setView:(v:TeamView)=>void,openHire:(id:string)=>void,act:(type:string,payload:any)=>void}){
 const clock=state.clock;const auto=escalatedIds(state);
 const rows=scoped.map(h=>({h,pct:progress(h).pct,reasons:flagReasons(h,clock),step:currentStep(h),talk:state.discussions.filter((t:any)=>t.hireId===h.id&&t.status!=='Complete').map((t:any)=>discussionView(t,clock)).sort((a:any,b:any)=>a.due.localeCompare(b.due))[0]}))
  .filter(r=>r.h.name.toLowerCase().includes(view.search.toLowerCase())&&(!view.flaggedOnly||r.reasons.length))
  .sort((a,b)=>view.sort==='progress'?a.pct-b.pct:view.sort==='flagged'?b.reasons.length-a.reasons.length||a.h.name.localeCompare(b.h.name):a.h.name.localeCompare(b.h.name));
 const stop=(fn:()=>void)=>(e:React.MouseEvent)=>{e.stopPropagation();fn()};
 return <section className="panel"><div className="tools"><label className="search"><Search size={16}/><input aria-label="Search direct reports" placeholder="Search direct reports…" value={view.search} onChange={e=>setView({...view,search:e.target.value})}/></label><label className="checkbox"><input type="checkbox" checked={view.flaggedOnly} onChange={e=>setView({...view,flaggedOnly:e.target.checked})}/>Flagged only</label><select aria-label="Sort direct reports" value={view.sort} onChange={e=>setView({...view,sort:e.target.value})}><option value="name">Name A–Z</option><option value="progress">Progress ↑</option><option value="flagged">Flagged first</option></select></div>
 <div className="table-wrap"><table><thead><tr><th>Name</th><th>Cohort / stage</th><th>Progress</th><th>Flag</th><th>Current step</th><th>Discussion</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{rows.map(({h,pct,reasons,step,talk})=><tr key={h.id} className="clickable" onClick={()=>openHire(h.id)}>
 <td><button className="person" onClick={stop(()=>openHire(h.id))}><span className="initials">{initials(h.name)}</span><strong>{h.name}</strong></button></td>
 <td>{h.cohort}<span className="muted small">{h.stage}</span></td>
 <td>{pct}%<Progress pct={pct}/></td>
 <td className="wrap-cell">{reasons.length?<><span className="warn-text">{reasons[0].text}</span>{reasons.length>1&&<> <Badge tone="attention">+{reasons.length-1}</Badge></>}</>:<span className="muted">—</span>}</td>
 <td className="wrap-cell narrow">{step?<>{step.tr.title} → {step.step}<span className="muted small">{step.status}</span></>:'All trainings complete'}</td>
 <td>{talk?<><Badge tone={talk.status==='To schedule'&&talk.late?'attention':''}>{talk.status}</Badge><span className="muted small">{trainingTitle(talk.trainingId)}</span><span className="muted small">{discussionDue(talk,clock)}</span>{talk.status==='Scheduled'&&<Badge>Simulated</Badge>}{auto.has(talk.id)&&<span className="small warn-text">Visible to Talent Development · Simulated</span>}</>:<span className="muted">—</span>}</td>
 <td><span className="row nowrap"><button className="button" onClick={stop(()=>act('nudge',{hireId:h.id}))}>Nudge</button>{talk?.status==='To schedule'&&<button className="button" onClick={stop(()=>act('schedule',{taskId:talk.id}))}>Schedule</button>}{talk?.status==='Scheduled'&&<button className="button" onClick={stop(()=>act('complete',{taskId:talk.id}))}>Mark complete</button>}</span></td>
 </tr>)}</tbody></table></div>{!rows.length&&<Empty text="No direct reports match. Clear the search or the Flagged only filter."/>}<div className="panel-foot muted small">{rows.length} of {scoped.length} shown · Progress excludes Discuss steps and team modules, and does not measure productivity.</div></section>
}
