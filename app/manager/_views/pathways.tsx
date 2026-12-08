import React from 'react';
import {Check,X,RotateCcw,CircleDot,Circle,CalendarClock,CalendarCheck} from 'lucide-react';
import {TRAININGS,trainingProgress,overdueTrainings,stuckPoints} from '@/app/manager/core.mjs';
import {Badge,Empty} from './shared';
import {stepView} from './hire-profile';
const LEGEND=[[Check,'success','Complete'],[CircleDot,'','In progress'],[Circle,'','Not started'],[X,'attention','Blocked'],[RotateCcw,'attention','Retake needed'],[CalendarClock,'','Discuss: to schedule'],[CalendarCheck,'','Discuss: scheduled']] as const;
export function Pathways({state,scoped,openHire}:{state:any,scoped:any[],openHire:(id:string)=>void}){
 const clock=state.clock;const stuck=stuckPoints(scoped,clock);
 return <>
 <section className="panel stack-panel"><div className="panel-heading"><h2>Where the team is stuck</h2><span className="muted small">Blocked · retake needed · first unfinished step of a training 3+ business days overdue</span></div>
 {stuck.map((p:any)=><div className="bottleneck" key={p.trainingId+p.step}><span><strong>{p.title} → {p.step}</strong><span className="muted small">{p.rows.map((r:any,i:number)=><React.Fragment key={r.hireId}>{i>0&&', '}<button className="text-button inline" onClick={()=>openHire(r.hireId)}>{r.name}</button> ({r.reason})</React.Fragment>)}</span></span><Badge tone="attention">{p.rows.length} {p.rows.length===1?'hire':'hires'}</Badge></div>)}
 {!stuck.length&&<Empty text="Nobody is stuck in this scope."/>}</section>
 <section className="panel"><div className="panel-heading"><h2>Learning pathway by hire</h2><span className="muted small">Each training shows only the steps it uses · Select a cell to open the profile</span></div>
 <div className="legend" aria-label="Legend">{LEGEND.map(([Icon,tone,label])=><span key={label} className={'ms '+tone}><Icon size={10} aria-hidden/>{label}</span>)}<span className="muted small">Discuss never counts toward % and never blocks the next step.</span></div>
 <div className="table-wrap"><table className="matrix"><thead><tr><th>Training</th>{scoped.map(h=><th key={h.id}>{h.name}</th>)}</tr></thead><tbody>{TRAININGS.map((tr:any)=><tr key={tr.id}><td><strong className="matrix-title">{tr.title}</strong><span className="muted small">{tr.steps.join(' · ')}</span></td>
 {scoped.map(h=>{const tp=trainingProgress(h,tr);const late=overdueTrainings(h,clock).find((x:any)=>x.tr.id===tr.id)?.late;const talk=state.discussions.find((t:any)=>t.hireId===h.id&&t.trainingId===tr.id);const views:any[]=tr.steps.map((s:string)=>({s,...stepView(h,tr,s,talk)}));
  return <td key={h.id}><button className="matrix-cell" onClick={()=>openHire(h.id)} aria-label={`${h.name}, ${tr.title}: ${tp.pct}%. ${views.map(v=>v.text).join('; ')}${late?`; overdue ${late} business ${late===1?'day':'days'}`:''}`}><span className="row"><strong>{tp.pct}%</strong>{late?<Badge tone="attention">Overdue</Badge>:null}</span><span className="mini-steps">{views.map(v=>{const Icon=v.icon;return <span key={v.s} className={'ms '+v.tone} title={v.text}><Icon size={10} aria-hidden/>{v.s[0]}</span>})}</span></button></td>})}
 </tr>)}</tbody></table></div>
 {!scoped.length&&<Empty text="No hires in this scope."/>}
 <p className="panel-note">Letters are step names (L Learn, S See, A Apply, D Discuss, U Use). Hover or focus a step for its full status.</p></section>
 </>
}
