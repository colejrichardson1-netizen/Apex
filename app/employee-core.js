// New-hire (employee) perspective rules. Built on the shared records and helpers in core.js so the
// Talent Development workspace and this view read and write the same demo state shape.
import {CLOCK,DOCS,overdue,evidenceFor} from './core.js';
import {sharedEvidence} from './shared-services.js';

export const EMPLOYEE_STATUSES=['Not started','In progress','Blocked','Complete'];
export const NOTE_LIMIT=500;
export const EMPLOYEE_SUGGESTIONS=['How do I submit my timesheet?','What is my client engagement code?','When is the timesheet deadline?','How do I submit an expense?','When is the benefits enrollment deadline?','What is the client-site dress code?'];

export function findHire(state,hireId){return state?.hires?.find(h=>h.id===hireId)||null;}

function indexed(hire){return hire.milestones.map((m,index)=>({...m,index}));}

// The single most useful step for a hire: a blocker first, then overdue work, then work underway, then the next item.
export function nextAction(hire){
const ms=indexed(hire);
return ms.find(m=>m.status==='Blocked')||ms.find(overdue)||ms.find(m=>m.status==='In progress')||ms.find(m=>m.status==='Not started')||null;
}

export function upcoming(hire,limit=3){return indexed(hire).filter(m=>m.status!=='Complete').sort((a,b)=>a.due.localeCompare(b.due)).slice(0,limit);}

// Talent Development records program blockers in `note`. Only they or the team lead can clear one, so the
// employee cannot mark it complete and hide an unresolved blocker such as a missing client code.
export function lockedByProgram(m){return m.status==='Blocked'&&!!m.note;}

export function validateEmployeeUpdate(hire,index,update){
const m=hire?.milestones?.[index];
if(!m)return 'That milestone does not exist.';
if(lockedByProgram(m))return 'Talent Development recorded a blocker on this milestone. Your team lead or Talent Development must clear it first.';
if(!EMPLOYEE_STATUSES.includes(update?.status))return 'Choose a valid status.';
const note=typeof update.note==='string'?update.note.trim():'';
if(note.length>NOTE_LIMIT)return `Keep your note to ${NOTE_LIMIT} characters or fewer.`;
if(update.status==='Blocked'&&!note)return 'Describe what is blocking you so your lead can help.';
return null;
}

// Employee self-reports change `status` (so Daniel's support counts reflect them) but keep their words in
// `employeeNote`, leaving Talent Development's own `note` untouched.
export function applyEmployeeUpdate(state,hireId,index,update,now=new Date().toISOString()){
const next=structuredClone(state);const hire=findHire(next,hireId);
const error=hire?validateEmployeeUpdate(hire,index,update):'Your onboarding record was not found.';
if(error)return {state,error};
const m=hire.milestones[index];const note=(update.note||'').trim();
m.status=update.status;m.employeeNote=note;m.updatedBy='employee';m.updatedAt=now;
next.activity.unshift({text:`${hire.name} self-reported ${m.title}: ${m.status}${note?' — “'+note+'”':''}`,date:now});
return {state:next,error:null};
}

export function guidesFor(hire){
const linked=new Set(hire.milestones.map(m=>m.doc));
return DOCS.filter(d=>linked.has(d.id)||(d.stages.includes(hire.stage)&&d.practices.includes(hire.practice)));
}

// Demo events use the fixed demo clock so they fall inside Daniel's activity windows.
export function recordDocOpen(state,hireId,docId,id){
if(!findHire(state,hireId)||!DOCS.some(d=>d.id===docId))return state;
const next=structuredClone(state);next.prototypeAccesses??=[];next.prototypeAccesses.push({id,hireId,doc:docId,date:new Date().toISOString(),provenance:'local_demo_use'});return next;
}

const TOPICS=[['dress code',/dress/],['missing client code',/client (engagement |project )?code|engagement code|project code/],['timesheet deadline',/timesheet.*(deadline|due|when)|(deadline|due|when).*timesheet/],['timesheet submission',/timesheet/],['expense',/expense|reimburs/],['benefits deadline',/benefit|enrol/],['it access',/security|access|log.?in|password|laptop/]];
export function classifyQuestion(text){const q=String(text).toLowerCase();return TOPICS.find(([,re])=>re.test(q))?.[0]||'other';}

// Questions are recorded only by the shared server logger; never duplicate them into seed analytics.
export function recordQuestion(state){return state;}

// Only the requesting hire's own record, plus the public part of issues that affect them. Other hires,
// program-wide question analytics, and Talent Development's follow-up actions are left out.
export function employeeScope(state,hireId){
 const hire=findHire(state,hireId);if(!hire)return null;
 return {hires:[hire],questions:[],accesses:[],issues:state.issues.filter(i=>i.hires.includes(hireId)).map(i=>({id:i.id,title:i.title,topic:i.topic,status:i.status,doc:i.doc,hires:[hireId]})),activity:[]};
}
export function employeeEvidence(question,state,hireId){if(!findHire(state,hireId))return null;return sharedEvidence({question,state,principal:{role:'new_hire',hireIds:[hireId],permissionMode:'demo-only'},hireId});}
// A known content gap always counts as unsupported, even when a blocked milestone pulls in an unrelated policy.
export function isUnsupported(evidence){return evidence.some(r=>r.kind==='gap'&&r.id!=='GAP-KNOWLEDGE')||!evidence.some(r=>r.kind==='policy');}

export function issuesFor(state,hireId){return employeeScope(state,hireId)?.issues||[];}
