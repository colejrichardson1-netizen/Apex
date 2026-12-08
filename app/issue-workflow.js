import {CASE_PACK} from './case-data.js';
const localId=()=>typeof globalThis.crypto?.randomUUID==='function'?globalThis.crypto.randomUUID():Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,12);
export const ISSUE_TYPES=['Operational blocker','Content gap','Other support'];
const defaults=i=>i.id==='I1'?{category:ISSUE_TYPES[0],decisionOwner:'Finance Operations / Engagement Lead',dependency:'Maya: Finance engagement assignment. Ethan: engagement allocation approval, then Finance provisioning.',closureRequirement:'Confirm the approved assignment/code for Maya and the allocation decision plus code availability for Ethan; record a reviewed confirmation for each hire and clear the linked blocked milestones.',milestoneLinks:[{hireId:'H1',title:'First timesheet'},{hireId:'H2',title:'First timesheet'}]}:i.id==='I2'?{category:ISSUE_TYPES[1],decisionOwner:'Engagement Lead / Talent Development',dependency:'Confirm client-specific expectations with the engagement lead; obtain reviewed guidance with clear applicability.',closureRequirement:'Record the approved client-specific guidance reference and confirm applicability to all affected hires. Completing a follow-up alone does not establish a published policy.',milestoneLinks:[]}:{category:ISSUE_TYPES[2],decisionOwner:'',dependency:'',closureRequirement:'Record an owner confirmation showing that the issue is resolved for the affected hires.',milestoneLinks:null};
export function normalizeIssue(i){return {...defaults(i),nextUpdateAt:'',closureEvidence:[],...i,actions:Array.isArray(i.actions)?i.actions:[],history:Array.isArray(i.history)?i.history:[],closureEvidence:Array.isArray(i.closureEvidence)?i.closureEvidence:[]};}
export function normalizeWorkflowState(state){return {...state,issues:state.issues.map(normalizeIssue)};}
export function appendIssueEvent(issue,type,text,now=new Date().toISOString(),extra={}){issue.history??=[];issue.history.push({id:'LOCAL-'+localId(),type,text,date:now,actor:'Daniel Rodriguez',provenance:'Daniel-entered local simulation; no external message or system update verified',...extra});}
export function updateIssueDetails(issue,fields,now=new Date().toISOString()){
 const safe={owner:String(fields.owner||'').trim(),category:ISSUE_TYPES.includes(fields.category)?fields.category:'Other support',decisionOwner:String(fields.decisionOwner||'').trim(),dependency:String(fields.dependency||'').trim(),nextUpdateAt:fields.nextUpdateAt||'',closureRequirement:String(fields.closureRequirement||'').trim()};
 if(!safe.owner)throw Error('Enter a coordination owner.');
 if(safe.nextUpdateAt&&Number.isNaN(Date.parse(safe.nextUpdateAt)))throw Error('Choose a valid next update time.');
 const changes=Object.entries(safe).filter(([key,value])=>issue[key]!==value).map(([key,value])=>`${key}: ${issue[key]||'not set'} → ${value||'not set'}`);
 Object.assign(issue,safe);if(changes.length)appendIssueEvent(issue,'ownership_update',changes.join('\n'),now);
}
export function linkedBlockedMilestones(issue,state){return state.hires.filter(h=>issue.hires.includes(h.id)).flatMap(h=>h.milestones.filter(m=>m.status==='Blocked'&&(issue.milestoneLinks==null||issue.milestoneLinks.some(link=>link.hireId===h.id&&link.title===m.title))).map(m=>h.name+' · '+m.title));}
export function resolutionEligibility(issue,state){
 const reasons=[];const blocked=linkedBlockedMilestones(issue,state);if(blocked.length)reasons.push('Clear linked blocked milestones: '+blocked.join('; ')+'.');
 if(!issue.decisionOwner?.trim())reasons.push('Identify the responsible decision owner.');
 const records=(issue.closureEvidence||[]).filter(e=>e.reviewed===true&&e.confirmsResolution===true&&e.kind!=='Progress update only'&&e.reference?.trim()&&e.summary?.trim()&&e.confirmedBy?.trim()&&(!issue.reopenedAt||e.recordedAt>issue.reopenedAt)&&(issue.category!=='Content gap'||e.kind==='Approved guidance confirmation'));
 const missing=issue.hires.filter(id=>!records.some(e=>e.hireIds.includes(id)));
 if(missing.length)reasons.push('Record reviewed '+(issue.category==='Content gap'?'approved guidance':'resolution')+' confirmation for: '+missing.map(id=>state.hires.find(h=>h.id===id)?.name||id).join(', ')+'.');
 return {canResolve:!reasons.length,reasons};
}
export function addIssueConfirmation(issue,entry,now=new Date().toISOString()){
 if(!entry.reference?.trim()||!entry.confirmedBy?.trim()||!entry.summary?.trim()||!entry.reviewed||!entry.hireIds?.length||entry.hireIds.some(id=>!issue.hires.includes(id)))throw Error('Provide a reference, confirmer, summary, affected hires and review acknowledgement.');
 const record={...entry,id:'CONF-'+localId(),recordedAt:now,recordedBy:'Daniel Rodriguez',provenance:'Manually recorded simulation; source not independently verified'};
 issue.closureEvidence??=[];issue.closureEvidence.push(record);appendIssueEvent(issue,'confirmation_recorded',`${entry.kind}: ${entry.summary}\nSource: ${entry.reference}\nAttributed to: ${entry.confirmedBy}`,now,{hireIds:entry.hireIds,reference:entry.reference});
}
export function transitionIssue(issue,status,state,now=new Date().toISOString()){
 if(!['Open','In progress','Resolved'].includes(status))throw Error('Invalid issue status.');
 if(status===issue.status)return;
 if(status==='Resolved'){const check=resolutionEligibility(issue,state);if(!check.canResolve)throw Error(check.reasons.join(' '));}
 const from=issue.status;if(from==='Resolved'&&status!=='Resolved')issue.reopenedAt=now;
 issue.status=status;appendIssueEvent(issue,'status_changed',`${from} → ${status}`,now,{from,to:status});
}
export function recordMilestoneEvent(state,hireId,title,status,note,now=new Date().toISOString()){
 const hire=state.hires.find(h=>h.id===hireId);const m=hire?.milestones.find(m=>m.title===title);if(!m)return;
 const from=m.status;m.status=status;m.note=note;
 for(const issue of state.issues.filter(i=>i.hires.includes(hireId)&&(i.milestoneLinks==null||i.milestoneLinks.some(link=>link.hireId===hireId&&link.title===title)))){
  appendIssueEvent(issue,'milestone_updated',`${hire.name} · ${title}: ${from} → ${status}${note?' · '+note:''}`,now,{hireIds:[hireId]});
  if(status==='Blocked'&&issue.status==='Resolved')transitionIssue(issue,'In progress',state,now);
 }
}
export function queueSummary(issue,now=Date.now()){
 if(issue.status==='Resolved')return {label:'Resolved',priority:3};
 if(issue.nextUpdateAt&&Date.parse(issue.nextUpdateAt)<now)return {label:'Update overdue',priority:0};
 if(!issue.nextUpdateAt)return {label:'Next update not set',priority:1};
 return {label:'Next update '+new Date(issue.nextUpdateAt).toLocaleString(),priority:2};
}
export function issueTimeline(issue,state,allowedIds=issue.hires){
 const allowed=new Set(allowedIds.filter(id=>issue.hires.includes(id)));const rows=[];
 for(const q of state.questions.filter(q=>allowed.has(q.hireId)&&(q.topic===issue.topic||(issue.doc&&q.doc===issue.doc))))rows.push({id:q.id,date:q.date,text:`${state.hires.find(h=>h.id===q.hireId)?.name}: ${q.text}`,label:'Seeded hire question · fictional',reference:q.id});
 const cases=CASE_PACK.cases.filter(c=>allowed.has(c.hireId)&&(issue.id==='I1'?c.id.startsWith('CASE-TS-'):issue.id==='I2'?c.id==='CASE-DRESS-001':false));
 for(const c of cases)for(const e of c.facts)rows.push({id:e.id,date:e.at,text:`${c.employee}: ${e.text}`,label:e.source+' · fictional',reference:e.id});
 for(const [index,e] of (issue.history||[]).entries())if(!e.hireIds||e.hireIds.some(id=>allowed.has(id)))rows.push({id:e.id||'LEGACY-'+index,date:e.date,text:e.text||`${e.from} → ${e.to}`,label:'Daniel-entered local demo',reference:e.reference||''});
 return rows.sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id));
}
