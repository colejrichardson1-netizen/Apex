import React from 'react';
import {Search} from 'lucide-react';
import {TRAININGS,stepState,discussionView} from '@/app/manager/core.mjs';
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
// Demo clock strings are naive ET wall-clock times ("2026-10-15T12:00"); format them without time-zone conversion.
function clockParts(clock:string){const [d,t='00:00']=clock.split('T');const [y,m,day]=d.split('-').map(Number);const [h,min]=t.split(':').map(Number);return {y,m,day,h,min}}
export function longDate(clock:string){const {y,m,day}=clockParts(clock);return `${MONTHS[m-1]} ${day}, ${y}`}
export function shortDate(clock:string){const {y,m,day}=clockParts(clock);return `${MONTHS[m-1].slice(0,3)} ${day}, ${y}`}
export function monthDay(clock:string){const {m,day}=clockParts(clock);return `${MONTHS[m-1].slice(0,3)} ${day}`}
function time(clock:string){const {h,min}=clockParts(clock);return `${h%12||12}:${String(min).padStart(2,'0')} ${h<12?'AM':'PM'}`}
export function clockLabel(clock:string){return `${longDate(clock)} · ${time(clock)} ET`}
export function whenLabel(clock:string){return `${monthDay(clock)} · ${time(clock)}`}
export function initials(name:string){return name.split(' ').map(w=>w[0]).join('')}
export function Badge({children,tone=''}:{children:React.ReactNode,tone?:string}){return <span className={'badge '+tone}>{children}</span>}
export function Progress({pct}:{pct:number}){return <div className="progress" aria-label={`${pct}% complete`}><i style={{width:pct+'%'}}/></div>}
export function Empty({text}:{text:string}){return <div className="empty"><Search size={24}/><p>{text}</p></div>}
export const trainingTitle=(id:string)=>TRAININGS.find(t=>t.id===id)?.title||id;
// Due/late wording for a discussion task; the due date and lateness come from discussionView().
export function discussionDue(t:any,clock:string){const v=discussionView(t,clock);if(v.status==='Scheduled')return 'Scheduled '+whenLabel(v.when);if(v.status==='Complete')return 'Complete'+(v.when?' · '+monthDay(v.when):'');if(v.late)return `${v.late} business day${v.late>1?'s':''} late`;if(v.due===clock.slice(0,10))return 'Due today';return 'Due '+monthDay(v.due)}
// The first unfinished counted step, in training order. Discuss is skipped because hires can always move past it.
export function currentStep(h:any){for(const tr of TRAININGS)for(const s of tr.steps){if(s==='Discuss')continue;const st=stepState(h,tr.id,s);if(st.status!=='Complete')return {tr,step:s,status:st.status}}return null}
export const FLAG_LABEL:Record<string,string>={blocked:'Blocked',overdue:'Overdue',quiz:'Low quiz score',inactive:'Inactive'};
