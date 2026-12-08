import {applyIssueContext} from './role-issue-context.js';
import {makeSeed,PRACTICES,STAGES} from './core.js';
import {sharedEvidence} from './shared-services.js';
import {managerIds,managerState} from './manager/integration.js';
import {flagReasons,TRAININGS} from './manager/core.mjs';
import {evidenceFor as pathwayEvidence} from './manager/evidence.mjs';
// Server-owned identity and reporting assignments always determine scope.
export function roleRecords(role,hireId,records=[],issues=undefined){
 const state=makeSeed(),ids=role==='manager'?managerIds():[hireId];
 if(ids.some(id=>!state.hires.some(h=>h.id===id)))throw Error('Unknown demo employee');
 if(!Array.isArray(records)||records.length>12)throw Error('Invalid records');
 for(const record of records){
  if(!record||!ids.includes(record.id))throw Error('Record outside selected role');
  const h=state.hires.find(h=>h.id===record.id);
  for(const [field,choices] of [['practice',PRACTICES],['stage',STAGES]]){
   if(record[field]===undefined)continue;
   if(!choices.includes(record[field]))throw Error('Invalid profile context');
   h[field]=record[field];
  }
  if(!Array.isArray(record.milestones)||record.milestones.length!==h.milestones.length)throw Error('Invalid milestones');
  h.milestones=h.milestones.map((m,i)=>{const v=record.milestones[i];if(v.title!==m.title||!['Not started','In progress','Blocked','Complete'].includes(v.status)||typeof v.note!=='string'||v.note.length>4000||typeof (v.employeeNote||'')!=='string'||(v.employeeNote||'').length>500)throw Error('Invalid milestone');return {...m,status:v.status,note:v.note,employeeNote:v.employeeNote||'',updatedBy:v.updatedBy==='employee'?'employee':undefined};});
 }
 applyIssueContext(state,issues,ids);
 return state;
}
export function roleEvidence({question,role,hireId,state,extension}){
 const principal={role,displayName:role==='manager'?'Sarah Chen':state.hires.find(h=>h.id===hireId)?.name,hireIds:role==='manager'?managerIds():[hireId],permissionMode:'demo-only'};
 const evidence=sharedEvidence({question,state,hireId:role==='new_hire'?hireId:hireId||null,principal});
 if(evidence.some(e=>e.kind==='access'||e.kind==='scope'))return {evidence,principal};
 if(role==='manager'&&!evidence.every(r=>r.kind==='training_summary')&&/pathway|learn|step|discuss|conversation|meeting|talking point|coach|one.on.one|schedule|nudge|training|module|recommend|quiz|flag|help|support|attention|check.in|agenda/i.test(question)){
  const ms=managerState(state,extension);
  const directTeamHelp=/^\s*(?:who|which (?:hires|consultants|team members|direct reports)) (?:on my team )?(?:needs?|requires?) (?:my )?(?:help|support|attention)(?: this week| right now| today)?[?.! ]*$/i.test(question);
  if(directTeamHelp){
   const reports=ms.hires.filter(h=>!hireId||h.id===hireId);
   const flagged=reports.map(h=>({name:h.name,reasons:flagReasons(h,ms.clock).map(r=>r.text)})).filter(h=>h.reasons.length);
   const names=flagged.map(h=>h.name).join(' and ');
   const roster=flagged.length?'The assigned hires who need support are '+names+'.':'No assigned hire in this scope has a current learning-pathway flag.';
   const reasons=flagged.map(h=>h.name+' needs support. '+h.reasons.join(' '));
   return {principal,evidence:[{id:'MGR-TEAM-SUPPORT',kind:'manager_simulation',title:'Assigned hires needing support · simulated learning pathway',text:[roster,...reasons].join(' ')}]};
  }
  const pathway=pathwayEvidence(question,ms,hireId);
  const agenda=/\b(?:cover|prepare|agenda|talking points|discuss)\b/i.test(question) && /\b(?:conversation|meeting|discussion|one.on.one|check.in)\b/i.test(question) && !/\b(?:completed|previous|past|last|already)\b/i.test(question);
  if(agenda){
   const pending=pathway.filter(r=>r.kind==='discussion').flatMap(r=>{
    const item=JSON.parse(r.text);
    if(item.status==='Complete'||!item.talkingPoints.length)return [];
    const title=TRAININGS.find(t=>t.id===item.training)?.title||item.training;
    const topics=item.talkingPoints.map(topic=>({hire:item.hire,suggestedDiscussionTopic:topic}));
    const suggestedAgenda=item.hire+'’s '+title+' discussion has this suggested agenda: '+item.talkingPoints.join(' ');
    return [{id:'MGR-'+r.id,kind:'manager_simulation',title:r.title,text:JSON.stringify({hire:item.hire,suggestedAgenda,suggestedTopics:topics})}];
   });
   if(pending.length)return {principal,evidence:pending};
  }
  const extras=pathway
   .filter(r=>['summary','hire','discussion','training','catalog','context'].includes(r.kind))
   .map(r=>{
    const details=JSON.parse(r.text);
    // Keep each excerpt attributable when the model selects a single passage for review.
    const anchored= r.kind==='hire'
     ? {flagEvidence:details.flagReasons.map(reason=>({hire:details.name,simulatedFlag:reason}))}
     : r.kind==='discussion'
      ? {discussionState:{hire:details.hire,training:details.training,status:details.status,due:details.due,scheduledFor:details.scheduledFor},
         suggestedTopics:details.talkingPoints.map(topic=>({hire:details.hire,training:details.training,suggestedDiscussionTopic:topic}))} : {};
    return {...r,id:'MGR-'+r.id,kind:'manager_simulation',title:'Simulated learning extension · '+r.title,
     text:JSON.stringify({scope:'Simulated learning pathway; Discuss steps never block checklist progress.',...anchored,...details})};
   });
  evidence.push(...extras);
 }
 return {evidence,principal};
}
export function validateExtension(x){
 if(x==null)return undefined;
 if(typeof x!=='object'||![ '2026-10-15T12:00','2026-11-02T12:00'].includes(x.clock))throw Error('Invalid simulation date');
 const bounded=(a,max)=>Array.isArray(a)&&a.length<=max&&a.every(v=>v&&typeof v==='object'&&JSON.stringify(v).length<6000);
 for(const k of ['discussions','assignments','nudges','autoNudges','activity','submissions','teamModules'])if(!bounded(x[k],200))throw Error('Invalid simulation');
 const ids=new Set(managerIds());
 for(const k of ['discussions','assignments','nudges','autoNudges'])if(x[k].some(v=>!ids.has(v.hireId)))throw Error('Outside manager team');
 for(const d of x.discussions)if(typeof d.reached!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d.reached)||!['To schedule','Scheduled','Complete'].includes(d.status))throw Error('Invalid discussion');
 return Object.fromEntries(['clock','discussions','assignments','nudges','autoNudges','activity','submissions','teamModules'].map(k=>[k,x[k]]));
}
