import {makeSeed,evidenceFor,inScope,totals,overdue,windowEvents,groupedQuestions,CLOCK,COHORTS,PRACTICES,STAGES,MILESTONES,DOCS} from './core.js';
import {referencedHires} from './evidence-augmentation.js';
import {knowledgeEvidence,KNOWLEDGE_BOUNDARY,permittedDocuments} from './knowledge.js';
export const ROLES=['new_hire','manager','talent_development'];
// Public, synthetic demonstration contexts, NOT authenticated identities. Managers map only
// the two records whose existing lead is Sarah Chen. No invented reporting relationships.
export const DEMO_PROFILES={
 daniel:{id:'demo-daniel',role:'talent_development',displayName:'Daniel Rodriguez',hireIds:null},
 maya:{id:'demo-maya',role:'new_hire',displayName:'Maya Thompson',hireIds:['H1']},
 sarah:{id:'demo-sarah',role:'manager',displayName:'Sarah Chen',hireIds:['H1','H2']},
};
export const CONTRACT_VERSION='1.0';
export const DEMO_NOTICE='Demo-only permissions over fictional records. Profile selection is not authentication. Do not use this public demo for private employee data.';
export function demoPrincipal(profile){const p=Object.hasOwn(DEMO_PROFILES,profile)?DEMO_PROFILES[profile]:null;if(!p)throw new Error('Unknown demo profile.');return {...p,permissionMode:'demo-only'};}
export function validSharedFilters(f){return f&&typeof f==='object'&&!Array.isArray(f)&&(!f.cohort||COHORTS.includes(f.cohort))&&(!f.practice||PRACTICES.includes(f.practice))&&(!f.stage||STAGES.includes(f.stage))&&(f.days===undefined||f.days===''||/^\d{1,3}$/.test(String(f.days))&&Number(f.days)<=365);}
export function authorizedState(state,principal){
 if(!principal||!ROLES.includes(principal.role))throw new Error('Missing authorized principal.');
 if(principal.role==='talent_development')return structuredClone(state);
 const allowed=new Set(principal.hireIds||[]),hires=state.hires.filter(h=>allowed.has(h.id));
 const ids=new Set(hires.map(h=>h.id));
 return {hires:structuredClone(hires),questions:structuredClone(state.questions.filter(q=>ids.has(q.hireId))),accesses:structuredClone((state.accesses||[]).filter(a=>ids.has(a.hireId))),
 // Free-text issues/history may mention other people. Withhold entire mixed-scope issue;
 // never assume filtering its hire IDs also redacts its prose.
 issues:structuredClone(state.issues.filter(i=>i.hires.length&&i.hires.every(id=>ids.has(id)))),activity:[]};
}
export function trainingEvidence(hires){return MILESTONES.map((title,index)=>{
 const rows=hires.flatMap(h=>h.milestones.filter(m=>m.title===title).map(m=>({h,m})));
 const count={title,assignedPeople:rows.length,complete:rows.filter(x=>x.m.status==='Complete').length,incomplete:rows.filter(x=>x.m.status!=='Complete').length,blocked:rows.filter(x=>x.m.status==='Blocked').length,overdue:rows.filter(x=>overdue(x.m)).length};
 return {id:'TRAINING-'+(index+1),kind:'training_summary',title:'Calculated checklist completion · '+title,text:JSON.stringify({...count,counts:{...count,simulationAsOf:CLOCK},unit:'people with this checklist milestone; not total program milestones or proof of learning',simulationAsOf:CLOCK,incompletePeople:rows.filter(x=>x.m.status!=='Complete').map(x=>({id:x.h.id,name:x.h.name,status:x.m.status,due:x.m.due}))})};
});}
/** @param {any} options */
export function sharedEvidence({question,state=makeSeed(),filters={},hireId=null,principal=demoPrincipal('daniel')}){
 const scoped=authorizedState(state,principal),ids=new Set(scoped.hires.map(h=>h.id));
 if((hireId&&!ids.has(hireId))||referencedHires(question,state.hires).some(h=>!ids.has(h.id)))return [{id:'ACCESS',kind:'access',title:'Record access boundary',text:'That request includes records outside this demo profile’s permitted scope. Ask about your own or assigned records. No other employee details were retrieved.'}];
 const externalOnly=/gitlab/i.test(question)&&!/apex|compare|adapt|our |we |daniel/i.test(question);
 if(externalOnly)return [...knowledgeEvidence(question,principal.role,filters),KNOWLEDGE_BOUNDARY];
 // A personal status question needs a passage joining the person, milestone and status.
 // Keeping that fact together lets both the model and reviewer cite the current checklist.
 const words=question.toLowerCase().replace(/[-–]/g,' ');
 const namedCohorts=COHORTS.filter(cohort=>words.includes(cohort.toLowerCase()));
 if(namedCohorts.length===1){
  if(filters.cohort && filters.cohort!==namedCohorts[0])return [{id:'SCOPE',kind:'scope',title:'Cohort filter',text:'The requested cohort is outside the selected cohort filter. Change the filter to ask about that cohort.'}];
  filters={...filters,cohort:namedCohorts[0]};
 }
 // Interpret named practices for progress questions even when the dashboard filter is clear.
 // Finance Operations and People Operations are workflow owners, not practice selections.
 const progressQuery=/milestone|checklist|training|completion|progress|how many|how much|support|overdue|cohort/.test(words);
 const practiceWords=words.replace(/\b(?:finance|people|talent|business) operations\b/g,'');
 const namedPractices=progressQuery?PRACTICES.filter(practice=>new RegExp('\\b'+practice.toLowerCase()+'\\b').test(practiceWords)):[];
 if(filters.practice && namedPractices.some(practice=>practice!==filters.practice))return [{id:'SCOPE',kind:'scope',title:'Practice filter',text:'The requested practice is outside the selected practice filter. Change the filter to ask about that practice.'}];
 if(namedPractices.length===1){
  filters={...filters,practice:namedPractices[0]};
 }
 const refs=evidenceFor(question,scoped,filters,hireId);
 if(refs.some(r=>r.kind==='scope'))return refs;
 // Give broad program-attention questions current scoped counts, with the people and
 // blockers attached to the same short passages the reviewer can actually inspect.
 const programAttention=principal.role==='talent_development' && /(?:needs?|requires?) my attention/.test(words) && !/why|draft|code|policy/.test(words);
 if(programAttention){
  const summary=refs.find(r=>r.id==='SUMMARY');
  if(summary){
   const counts=JSON.parse(summary.text);
   const passages=[{...summary,text:counts.overview}];
   for(const record of refs.filter(r=>r.kind==='hire')){
    const hire=JSON.parse(record.text);
    const outstanding=hire.checklistFacts.filter(m=>m.status==='Blocked'||(m.status!=='Complete'&&overdue(m)));
    if(outstanding.length)passages.push({...record,text:outstanding.map(m=>hire.name+' in '+hire.cohort+' has “'+m.milestone+'” marked '+m.status+' on the checklist, due '+m.due+'.').join(' ')});
   }
   const activity=refs.find(r=>r.id==='QUESTIONS');
   if(activity)passages.push(activity);
   return passages;
  }
 }
 // For operational outreach preserve each source ID, responsible team and dated
 // attribution, without mixing in unrelated issues or speculative workflow steps.
 if(principal.role==='talent_development' && /draft|write|compose/.test(words) && /(?:engagement|client|project) code|timesheet blocker/.test(words)){
  const cases=refs.filter(r=>r.kind==='case'&&r.id.startsWith('CASE-TS-'));
  if(cases.length){
   const names=new Map(scoped.hires.map(h=>[h.id,h]));
   const result=[];
   for(const source of cases){
    const record=JSON.parse(source.text),hire=names.get(record.hireId);
    if(!hire)continue;
    const milestone=hire.milestones.find(m=>m.title==='First timesheet');
    result.push({...source,text:record.outreachContext+' Recorded case owner: '+record.responsibleTeam+'.'});
    if(milestone)result.push({id:hire.id,kind:'hire',title:hire.name+' · First timesheet',text:hire.name+'’s current first-timesheet checklist status is '+milestone.status+'.'});
    for(const event of refs.filter(r=>r.kind==='case_evidence'&&record.supportingEvidenceIds.includes(r.id))){
     result.push({...event,text:JSON.parse(event.text).attributedReport});
    }
   }
   if(result.length)return result;
  }
 }
 const targetHire=principal.role==='new_hire' && scoped.hires.length===1 && inScope(scoped.hires[0],filters) ? scoped.hires[0] : null;
 // A recurring time-entry deadline and the due date on an individual onboarding
 // milestone answer different questions. Use the timesheet guide for the former.
 const timesheetDeadline=/\b(time ?sheets?|time entry)\b/.test(words) && /\b(deadline|due|when|what time|by what day)\b/.test(words);
 const simpleDeadline=timesheetDeadline && !/\b(and|why|code|blocked|problem|issue|because|if|who|manager|except|extension)\b/.test(words);
 const firstMilestone=/\b(first|milestone|checklist|individual)\b/.test(words);
 if(simpleDeadline && !firstMilestone){
  const doc=DOCS.find(d=>d.id==='DOC-TS');
  if((!filters.stage||doc.stages.includes(filters.stage)) && (!filters.practice||doc.practices.includes(filters.practice))){
   const section=doc.sections.find(s=>s.id==='TS-2');
   return [{id:section.id,doc:doc.id,kind:'policy',sourceType:'fictional_apex_policy',title:doc.title+' · '+section.title,text:section.text}];
  }
 }
 if(simpleDeadline && firstMilestone && targetHire){
  const entry=targetHire.milestones.find(m=>m.title==='First timesheet');
  if(entry)return [{id:targetHire.id+'-MILESTONE-'+(MILESTONES.indexOf(entry.title)+1),kind:'milestone',title:targetHire.name+' · '+entry.title,
   text:targetHire.name+'’s First timesheet milestone is due '+entry.due+' on the onboarding checklist. Its recorded status is '+entry.status+'.'}];
 }
 const targetMilestones=targetHire?.milestones.filter(m=>{
  const title=m.title.toLowerCase().replace(/[-–]/g,' ');
  return words.includes(title) || (title==='security awareness' && /\bsecurity training\b/.test(words));
 }) || [];
 const personalLookUp=/\b(i|my|mine)\b/.test(words) && /\b(status|complete|completed|finish|finished|done|pending|outstanding|left)\b/.test(words);
 const personalRecords=personalLookUp?targetMilestones.map(m=>({
  id:targetHire.id+'-MILESTONE-'+(MILESTONES.indexOf(m.title)+1),kind:'milestone',title:targetHire.name+' · '+m.title,
  text:targetHire.name+'’s onboarding checklist currently marks “'+m.title+'” as “'+m.status+'”. This is the recorded checklist status.'
 })):[];
 const statusOnly=/^(?:have i (?:already )?(?:finished|completed|done)|did i (?:finish|complete)|(?:is|was) my|what(?:’s|'s| is) (?:the status of my|my)) /.test(words)
   && !/\b(and|why|how|when|where|who|need|deadline|proof|policy|understand|passed|certified)\b/.test(words);
 if(personalRecords.length && statusOnly){
  const titles=new Set(targetMilestones.map(m=>m.title));
  return [...personalRecords,...trainingEvidence([targetHire]).filter(r=>titles.has(JSON.parse(r.text).title))];
 }
 refs.unshift(...personalRecords);
 const named=referencedHires(question,scoped.hires);const selected=scoped.hires.filter(h=>inScope(h,filters)&&(!named.length||named.some(n=>n.id===h.id))&&(!hireId||named.length||h.id===hireId));
 // Direct completion counts come from the matching milestone in the selected cohort or team.
 const requestedTitles=MILESTONES.filter(title=>words.includes(title.toLowerCase().replace(/[-–]/g,' ')) || (title==='Security awareness' && /\bsecurity training\b/.test(words)));
 const directCount=requestedTitles.length && /how many|what (?:percentage|percent|fraction|proportion)|completion (?:count|rate)/.test(words)
   && !/and (?:why|how|what|when|who)|gitlab|recommend|policy|draft/.test(words);
 if(directCount){
  const counts=trainingEvidence(selected).filter(r=>requestedTitles.includes(JSON.parse(r.text).title));
  return counts.map(r=>{
   const values=JSON.parse(r.text);
   const scope=[principal.role==='manager'?'Sarah Chen’s assigned team':principal.role==='new_hire'?principal.displayName+'’s checklist':'the selected program records',filters.cohort,filters.practice,filters.stage].filter(Boolean).join(' · ');
   return {...r,text:JSON.stringify({...values,recordedCompletion:'For '+scope+', '+values.complete+' of '+values.assignedPeople+' assigned hires have “'+values.title+'” marked Complete on their onboarding checklist.'})};
  });
 }
 if(/training|learning|security awareness|compliance|incomplete|overdue|required|modules?/i.test(question)){
  refs.push(...trainingEvidence(selected));
  for(const doc of DOCS.filter(d=>['DOC-IT','DOC-ON'].includes(d.id)))for(const section of doc.sections)if(!refs.some(r=>r.id===section.id))refs.push({id:section.id,doc:doc.id,kind:'policy',title:doc.title+' · '+section.title,text:section.text});
 }
 if(/polic(?:y|ies)|resources?|search|materials?/i.test(question)&&/review|repeated|recurring|search|gap/i.test(question)&&!refs.some(r=>r.id==='QUESTIONS'))refs.push({id:'QUESTIONS',kind:'activity',title:'Seeded question activity; not search-query logs',text:JSON.stringify(groupedQuestions(windowEvents(scoped.questions,selected,filters)).map(({rows,...rest})=>rest))});
 const external=knowledgeEvidence(question,principal.role,filters);
 // A citable explicit absence/authority boundary prevents an external reference filling an Apex policy gap.
 refs.push(...external,KNOWLEDGE_BOUNDARY);
 return refs.map(r=>r.kind==='policy'?{...r,sourceType:'fictional_apex_policy',organization:'Apex Advisory Group (fictional)',policyStatus:'Existing fictional demo guidance; proposed passages retain their proposal label'}:r);
}
export function sharedSnapshot(principal,filters={}){
 const state=authorizedState(makeSeed(),principal),hires=state.hires.filter(h=>inScope(h,filters));const ids=new Set(hires.map(h=>h.id));
 return {contractVersion:CONTRACT_VERSION,permissionMode:'demo-only',notice:DEMO_NOTICE,principal,clock:CLOCK,hires,totals:totals(hires),issues:state.issues.filter(i=>i.hires.every(id=>ids.has(id))),questions:windowEvents(state.questions,hires,filters),accesses:windowEvents(state.accesses,hires,filters),documents:[...DOCS.filter(d=>(!filters.practice||d.practices.includes(filters.practice))&&(!filters.stage||d.stages.includes(filters.stage))).map(d=>({...d,sourceType:'fictional_apex_policy'})),...permittedDocuments(principal.role,filters)],definitions:{roles:ROLES,cohorts:COHORTS,practices:PRACTICES,stages:STAGES,milestoneTitles:MILESTONES}};
}
