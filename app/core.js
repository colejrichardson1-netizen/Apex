import {referencedHires,addSupplementalEvidence} from './evidence-augmentation.js';
export const CLOCK = '2026-10-15T16:00:00Z';
export const COHORTS = ['October Consulting Intake','October Analyst Intake'];
export const PRACTICES = ['Strategy','Technology','Operations'];
export const STAGES = ['Before Day 1','Week 1','First 30 Days'];
export const MILESTONES = ['IT access','Welcome orientation','Meet team lead','Security awareness','First timesheet','Expense-policy review','First deliverable review','30-day check-in'];
export const DOCS = [
 {id:'DOC-ON',title:'Onboarding Milestone Map',owner:'Daniel Rodriguez',review:'2026-10-09',sections:[{id:'ON-1',title:'Your first month',text:'Complete IT access and welcome orientation, meet your team lead, and complete security awareness during Week 1. During the first month, submit your first timesheet, review expense guidance, review your first deliverable with your lead, and attend a 30-day check-in.'},{id:'ON-2',title:'Proposed readiness review',text:'Proposed classroom workflow, not an approved Apex process: for the first deliverable review, the team lead agrees the task, expected output, review date and reviewer with the hire. The hire prepares a sanitized practice deliverable; the lead reviews it and records specific revisions or acceptance. Daniel monitors whether a reviewer and review outcome are recorded, and coordinates missing support across the program. A checked milestone does not prove competence, client readiness or productivity. At the 30-day check-in, the lead and hire discuss role expectations, access dependencies and learning needs; Daniel reviews recurring program gaps without making individual performance judgments.'}]},
 {id:'DOC-TS',title:'Timesheet Submission Guide',owner:'Finance Operations',review:'2026-10-10',sections:[{id:'TS-1',title:'Recording work and project codes',text:'Record work in the demo time-entry system using the approved project code. Ask your team lead or Finance Operations if the code is missing. Never substitute another project code.'},{id:'TS-2',title:'Deadline and checklist',text:'Check entries and submit by Friday at 5 PM; the team lead reviews them. A demo checklist completion records onboarding progress only and does not submit a real timesheet. An individual first-timesheet milestone can have its own explicitly configured demo deadline, distinct from the recurring Friday 5 PM policy deadline.'}]},
 {id:'DOC-EX',title:'Expense Basics',owner:'Finance Operations',review:'2026-10-08',sections:[{id:'EX-1',title:'Expense review',text:'Review the expense process and ask Finance Operations about documentation and approval before submitting an uncertain expense. No reimbursement limits or approval guarantees are included in this demo source.'}]},
 {id:'DOC-IT',title:'IT Access Checklist',owner:'IT Support',review:'2026-10-06',sections:[{id:'IT-1',title:'Access and security',text:'Confirm access to onboarding resources and the demo time-entry system. Complete security awareness. Contact IT Support if account access is blocked.'}]},
 {id:'DOC-BE',title:'Benefits Overview',owner:'People Operations',review:'2026-10-07',sections:[{id:'BE-1',title:'Benefits questions',text:'Ask People Operations for enrollment eligibility and deadlines. This reconstructed demo source does not specify an enrollment deadline; do not infer one.'}]}
].map(d=>({...d,version:'1.0',practices:PRACTICES,stages:d.id==='DOC-TS'?STAGES.slice(1):STAGES,reconstructed:d.id!=='DOC-TS'}));
const people = [
 ['Maya Thompson',0,'Strategy',4],['Ethan Walker',0,'Strategy',4],['Jordan Lee',0,'Technology',8],['Noah Brooks',0,'Operations',5],['Priya Nair',0,'Operations',6],['Sofia Marin',0,'Technology',7],
 ['Ava Patel',1,'Strategy',3],['Emma Wilson',1,'Technology',2],['Isabella Cruz',1,'Operations',4],['Liam Chen',1,'Technology',2],['Lucas Reed',1,'Strategy',3],['Oliver Davis',1,'Operations',4]
];
export function makeSeed(){
 const hires=people.map(([name,c,practice,count],i)=>({id:'H'+(i+1),name,cohort:COHORTS[c],practice,stage:c?STAGES[1]:STAGES[2],role:c?'Analyst, Entry Level':'Consultant, Entry Level',start:c?'2026-10-12':'2026-10-05',lead:i<2?'Sarah Chen':'Team lead (demo)',buddy:i===0?'Alex Kumar':'Buddy (demo)',last:'2026-10-'+(12+i%4),milestones:MILESTONES.map((title,j)=>({title,status:j<count?'Complete':j===count?'In progress':'Not started',due:c?['2026-10-16','2026-10-16','2026-10-16','2026-10-16','2026-10-21','2026-10-23','2026-10-30','2026-11-11'][j]:['2026-10-09','2026-10-09','2026-10-09','2026-10-09','2026-10-14','2026-10-16','2026-10-23','2026-11-04'][j],doc:['DOC-IT','DOC-ON','DOC-ON','DOC-IT','DOC-TS','DOC-EX','DOC-ON','DOC-ON'][j],note:''}))}));
 for(const h of hires.slice(0,2)){h.milestones[4]={...h.milestones[4],status:'Blocked',note:'Missing client engagement code — cannot submit timesheet without the correct project code.'};h.milestones[5].status='In progress';}
 const topics=[['timesheet submission',7,['H1','H2','H3','H4'],false,'How do I submit my timesheet?','DOC-TS'],['expense',6,['H4','H5','H6'],false,'How do I submit an expense?','DOC-EX'],['benefits deadline',4,['H7','H8'],false,'When is the benefits enrollment deadline?','DOC-BE'],['dress code',4,['H7','H8','H9','H10'],true,'What is the client-site dress code?',null],['missing client code',2,['H1','H2'],true,'What is my client engagement code?',null],['timesheet deadline',2,['H1','H2'],false,'When is the timesheet deadline?','DOC-TS']];
 const questions=topics.flatMap(([topic,n,ids,unsupported,text,doc],ti)=>Array.from({length:n},(_,j)=>({id:'Q'+ti+'-'+j,hireId:ids[j%ids.length],topic,unsupported,text,doc,date:'2026-10-'+String(9+j%6).padStart(2,'0')+'T13:00:00Z'})));
 const accesses=questions.filter(q=>q.doc).map((q,i)=>({id:'R'+i,hireId:q.hireId,doc:q.doc,date:q.date}));
 return {hires,questions,accesses,issues:[{id:'I1',title:'Missing client codes for timesheet submission',topic:'missing client code',status:'In progress',owner:'Daniel Rodriguez',hires:['H1','H2'],doc:'DOC-TS',note:'Two hires cannot submit their first timesheet without an approved engagement code.',actions:[],history:[]},{id:'I2',title:'Missing client-site dress-code guidance',topic:'dress code',status:'Open',owner:'Daniel Rodriguez',hires:['H7','H8','H9','H10'],doc:null,note:'Four unsupported questions; no published dress-code source is in the demo library.',actions:[],history:[]}],activity:[]};
}
export function inScope(h,f={}){return (!f.cohort||h.cohort===f.cohort)&&(!f.practice||h.practice===f.practice)&&(!f.stage||h.stage===f.stage);}
export function overdue(m){return m.status!=='Complete' && m.due<'2026-10-15';}
export function needsSupport(h){return h.milestones.some(m=>m.status==='Blocked'||overdue(m));}
export function totals(hires){const all=hires.flatMap(h=>h.milestones);return {people:hires.length,complete:all.filter(m=>m.status==='Complete').length,total:all.length,support:hires.filter(needsSupport).length,blocked:all.filter(m=>m.status==='Blocked').length,overdue:all.filter(overdue).length};}
export function windowEvents(events,hires,filters){const ids=new Set(hires.map(h=>h.id));const days=Number(filters.days)||0;return events.filter(q=>ids.has(q.hireId)&&new Date(q.date)<=new Date(CLOCK)&&(!days||new Date(q.date)>=new Date(new Date(CLOCK).getTime()-days*86400000)));}
export function groupedQuestions(events){return [...new Set(events.map(q=>q.topic))].map(topic=>{const rows=events.filter(q=>q.topic===topic);return {topic,count:rows.length,askers:new Set(rows.map(q=>q.hireId)).size,unsupported:rows.filter(q=>q.unsupported).length,rows};}).sort((a,b)=>b.count-a.count);}
function checklistSummary(label,t){
 return label+' has '+t.people+' hires. Their checklists record '+t.complete+' of '+t.total+' assigned milestones complete. '+t.support+' people need support. '+t.blocked+' milestones are blocked and '+t.overdue+' milestones are overdue.';
}
/** @param {string|null} hireId */
export function evidenceFor(question,state,filters={},hireId=null){
 const q=question.toLowerCase();const scoped=state.hires.filter(h=>inScope(h,filters));const explicit=referencedHires(question,state.hires);
 const named=explicit.length?explicit:state.hires.filter(h=>h.id===hireId);
 const selected=named.length?scoped.filter(h=>named.includes(h)):scoped;
 const events=windowEvents(state.questions,selected,filters);const t=totals(selected);const refs=[];
 if(!selected.length){return [{id:'SCOPE',title:'Scope result',text:named.length?'The named hire is outside the selected filters. Change scope before asking about that hire.':'No hires match the selected scope.',kind:'scope'}];}
 const analytics=/common|question|frequen|repeat|unsupported|missing|attention|issue|asking|asked/.test(q);
 const progress=/cohort|progress|completion|compare|attention|milestone|blocked/.test(q);
 const namedPractices=PRACTICES.filter(practice=>q.includes(practice.toLowerCase()));
 const practiceComparison=namedPractices.length>1?{practices:namedPractices.map(practice=>{
  const counts=totals(selected.filter(h=>h.practice===practice));
  return {practice,...counts,overview:checklistSummary(practice,counts)};
 })}:{};
 if(progress||!named.length)refs.push({id:'SUMMARY',kind:'summary',title:'Calculated program totals',text:JSON.stringify({scope:filters,clock:CLOCK, ...t,overview:checklistSummary([filters.practice,filters.cohort,filters.stage].filter(Boolean).join(' · ')||'The selected scope',t),...practiceComparison,recordedTotals:{people:t.people,completedMilestones:t.complete,assignedMilestones:t.total,peopleNeedingSupport:t.support,blockedMilestones:t.blocked,overdueMilestones:t.overdue},cohorts:COHORTS.map(cohort=>{const counts=totals(selected.filter(h=>h.cohort===cohort));return {cohort,...counts,overview:checklistSummary(cohort,counts)};})})});
 if(named.length||/blocked|attention|timesheet|client.code|follow.up/.test(q))for(const h of selected.filter(h=>named.length||needsSupport(h)))refs.push({id:h.id,kind:'hire',title:h.name+' · milestone record',text:JSON.stringify({name:h.name,practice:h.practice,stage:h.stage,cohort:h.cohort,checklistFacts:h.milestones.map(m=>({name:h.name,milestone:m.title,status:m.status,due:m.due})),milestones:h.milestones})});
 if(analytics)refs.push({id:'QUESTIONS',kind:'activity',title:'Question activity in selected window',text:JSON.stringify(groupedQuestions(events).map(({rows,...rest})=>rest))});
 for(const issue of state.issues.filter(i=>i.hires.some(id=>selected.some(h=>h.id===id))))if(named.length||q.includes(issue.topic)||/attention|issue|blocked|follow.up|missing|timesheet/.test(q))refs.push({id:issue.id,kind:'issue',title:issue.title,text:JSON.stringify({...issue,hires:issue.hires.filter(id=>selected.some(h=>h.id===id)),evidenceNote:'Original demo issue summary; linked hires limited to the requested scope. Supplemental dated case events can clarify the root cause; this summary alone does not establish identical causes.'})});
 const policyTerms={ 'DOC-TS':/timesheet|client.code|engagement|project.code/, 'DOC-EX':/expense|reimburse/, 'DOC-IT':/security|access|login/, 'DOC-BE':/benefit|enroll/, 'DOC-ON':/milestone|onboarding|first.month|deliverable|readiness|review|check.in|expectation/ };
 for(const doc of DOCS.filter(d=>(!filters.practice||d.practices.includes(filters.practice))&&(!filters.stage||d.stages.includes(filters.stage))))if(policyTerms[doc.id].test(q)||(named.length&&selected.some(h=>h.milestones.some(m=>m.doc===doc.id&&m.status==='Blocked'))))for(const section of doc.sections)refs.push({id:section.id,doc:doc.id,kind:'policy',title:doc.title+' · '+section.title,text:section.text});
 if(/\b(?:dress(?:ing)?|attire|wear|clothing|clothes|outfit)\b/.test(q))refs.push({id:'GAP-DRESS',kind:'gap',title:'Content gap',text:'No published client-site dress-code guidance exists in the demo library. Do not invent a policy. Suggested human owner to validate: Talent Development.'});
 return addSupplementalEvidence(refs,question,selected,state.hires,events,hireId);
}
export function evidencePreview(refs){return 'Evidence preview — no language model has run.\n\n'+refs.map(r=>'['+r.id+'] '+r.title+'\n'+r.text).join('\n\n');}

export function matchesMilestoneFilter(m,filter='all'){
 if(filter==='complete')return m.status==='Complete';
 if(filter==='blocked')return m.status==='Blocked';
 if(filter==='overdue')return overdue(m);
 return true;
}
