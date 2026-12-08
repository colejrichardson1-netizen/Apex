import {makeSeed} from './core.js';
import {managerIds} from './manager/integration.js';
// Explicit allowlists prevent request prompts, tokens and arbitrary provider payloads entering logs.
export const FEEDBACK_REASONS=['incorrect','incomplete','source_issue','human_assistance','other'];
export const RETENTION_DAYS=30;
export function redact(value,max=18000){return String(value??'').slice(0,max).replace(/\b(?:hf_[A-Za-z0-9]{8,}|sk-[A-Za-z0-9_-]{8,}|Bearer\s+[A-Za-z0-9._~+\/-]{8,})\b/gi,'[credential redacted]').replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,'[email redacted]').replace(/\b\d{3}-\d{2}-\d{4}\b/g,'[identifier redacted]');}
export function categoryFor(q){for(const [name,re] of [['client_attire',/\b(?:attire|dress|clothing|clothes|outfit|wear)\b/i],['timesheets',/timesheet|engagement|client.code/i],['expenses',/expense|reimburse|receipt|stipend/i],['training',/train|learning|milestone|completion/i],['access',/access|login|account|MFA/i],['benefits',/benefit|enroll/i],['onboarding_support',/buddy|support|onboard|guidance/i]])if(re.test(q))return name;return 'other';}
export async function digest(secret,value){const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);return Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode('apex-interaction-v1:'+value))),b=>b.toString(16).padStart(2,'0')).join('');}
export async function interactionIdentity(request,secret){
 if(!secret)throw new Error('Logging identity unavailable');
 const uid=request.headers.get('oai-authenticated-user-id');
 if(uid)return {actorId:await digest(secret,'user:'+uid),cookie:null,identityMode:'platform-user'};
 const old=request.headers.get('cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith('apex_log_session='))?.split('=')[1];
 const session=/^[a-f0-9]{64}$/.test(old||'')?old:Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
 return {actorId:await digest(secret,'browser:'+session),identityMode:'anonymous-browser',cookie:session===old?null:`apex_log_session=${session}; Path=/; HttpOnly; SameSite=Strict; Secure; Max-Age=2592000`};
}
export function safeResult(body={},telemetry={},evidence=[],model=null,elapsedMs=0){
 const calls=(telemetry.calls||[]).map(c=>({stage:c.stage,status:c.status,elapsedMs:Math.round(c.elapsedMs||0),returnedModel:c.returnedModel||null,inputTokens:Number.isFinite(c.usage?.prompt_tokens)?c.usage.prompt_tokens:null,outputTokens:Number.isFinite(c.usage?.completion_tokens)?c.usage.completion_tokens:null,errorType:c.errorType||null,httpStatus:c.httpStatus||null}));
 const gapIds=new Set(evidence.filter(e=>e.kind==='gap'&&e.id!=='GAP-KNOWLEDGE').map(e=>e.id));
 const citesSpecificGap=(body.citedExcerpts||[]).some(citation=>gapIds.has(citation.id));
 const signalsMissingInformation=body.mode==='live'&&/\b(?:no (?:(?:published|documented|available|specific|attire|dress.code|client.site) ){0,3}(?:policy|guidance|information|source)|(?:policy|guidance|information|evidence|records?) (?:is |are |does |do )?not (?:available|documented|specified|establish|specify|confirm|include|provide|contain)|(?:cannot|can’t|can.t) (?:confirm|verify|determine)|insufficient (?:information|evidence))\b/i.test(body.answer||'');
 const complete=calls.every(c=>c.inputTokens!==null&&c.outputTokens!==null);
 return {response:body.mode==='live'?redact(body.answer):null,displayedAnswer:body.mode==='preview'?null:redact(body.answer),drafts:(body.drafts||[]).map(d=>({recipient:redact(d.recipient,140),subject:redact(d.subject,180),body:redact(d.body,3000),sourceIds:d.sourceIds||[]})),
 sources:evidence.map(e=>({id:e.id,kind:e.kind,doc:e.doc||null,sourceUrl:e.sourceUrl||null,license:e.license?.id||null})),citations:(body.citedExcerpts||[]).map(e=>({id:e.id,quote:redact(e.quote,700),sourceUrl:e.sourceUrl||null,license:e.license?.id||null})),
 modelIdentifier:model,modelVersion:null,modelVersionNote:'Provider does not expose an immutable model revision; returned model identifiers are recorded per call.',provider:model?.split(':')[1]||null,
 latencyMs:Math.round(elapsedMs),calls,inputTokens:complete?calls.reduce((n,c)=>n+c.inputTokens,0):null,outputTokens:complete?calls.reduce((n,c)=>n+c.outputTokens,0):null,knownInputTokens:calls.reduce((n,c)=>n+(c.inputTokens||0),0),knownOutputTokens:calls.reduce((n,c)=>n+(c.outputTokens||0),0),usageComplete:complete,
 mode:body.mode||'error',error:redact(body.error,400)||null,fallback:body.mode==='template'||!!body.inferenceAttempted,repairUsed:!!body.citationRepairUsed,
 citationStatus:body.citationStatus||null,sourceGap:body.mode==='withheld'||citesSpecificGap||signalsMissingInformation,
 gapNote:'Counts withheld answers, citations to a specific gap, or an answer stating that information is missing.',redactionApplied:false};
}
export async function reserveInteraction(db,{id,actorId,requestKey,requestHash,role,context,question,provenance='logged_demo_use',now=new Date().toISOString()}){
 const expires=new Date(Date.parse(now)+RETENTION_DAYS*86400000).toISOString();
 const result=await db.prepare('INSERT OR IGNORE INTO ask_interactions (id,actor_id,request_key,request_hash,created_at,expires_at,role,context_json,question,category,provenance,status,review_status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(id,actorId,requestKey,requestHash,now,expires,role,JSON.stringify(context),redact(question,1500),categoryFor(question),provenance,'pending','unreviewed').run();
 if(result.meta.changes)return {id,created:true};
 const prior=await db.prepare('SELECT id,request_hash,status FROM ask_interactions WHERE actor_id=? AND request_key=?').bind(actorId,requestKey).first();
 return {id:prior.id,created:false,conflict:prior.request_hash!==requestHash,status:prior.status};
}
export async function finishInteraction(db,id,result,status){await db.prepare('UPDATE ask_interactions SET status=?,result_json=? WHERE id=? AND status=?').bind(status,JSON.stringify(result),id,'pending').run();}
export async function ownInteraction(db,id,actorId){return db.prepare('SELECT i.*,f.helpful,f.reason,f.share_review,f.updated_at AS feedback_updated_at FROM ask_interactions i LEFT JOIN ask_feedback f ON f.interaction_id=i.id WHERE i.id=? AND i.actor_id=? AND i.expires_at>?').bind(id,actorId,new Date().toISOString()).first();}
export function publicInteraction(row,viewer={kind:'session'}){const context=JSON.parse(row.context_json);
 const managerShareScope=allowedManagerShareScope(row.role,context.hireId,row.status,viewer);
 return {managerShared:context.managerShared===true,managerShareEligible:!!managerShareScope,
  managerShareScope:context.managerShared?(context.managerShareScope||'session'):managerShareScope,id:row.id,createdAt:row.created_at,role:row.role,context,question:row.question,category:row.category,provenance:row.provenance,status:row.status==='pending'&&Date.now()-Date.parse(row.created_at)>600000?'interrupted_or_unfinished':row.status,result:row.result_json?JSON.parse(row.result_json):null,reviewStatus:row.review_status,feedback:row.helpful?{helpful:row.helpful==='yes',reason:row.reason,shareForReview:row.share_review==='yes'}:null,expiresAt:row.expires_at};}
export async function setFeedback(db,id,actorId,data){
 if(typeof data.helpful!=='boolean'||data.reason!=null&&!FEEDBACK_REASONS.includes(data.reason)||typeof data.shareForReview!=='boolean')throw new Error('Invalid feedback');
 if(!await ownInteraction(db,id,actorId))return false;
 await db.batch([
 db.prepare('INSERT INTO ask_feedback(interaction_id,helpful,reason,share_review,updated_at) VALUES(?,?,?,?,?) ON CONFLICT(interaction_id) DO UPDATE SET helpful=excluded.helpful,reason=excluded.reason,share_review=excluded.share_review,updated_at=excluded.updated_at').bind(id,data.helpful?'yes':'no',data.helpful?null:data.reason||null,data.shareForReview?'yes':'no',new Date().toISOString()),
 db.prepare('UPDATE ask_interactions SET review_status=? WHERE id=? AND actor_id=?').bind(data.helpful?'unreviewed':'needs_review',id,actorId),
 db.prepare('UPDATE ask_examples SET status=? WHERE interaction_id=?').bind('revoked',id),
 ]);return true;
}
export async function purgeExpired(db){const now=new Date().toISOString();await db.batch([
 db.prepare('DELETE FROM ask_examples WHERE interaction_id IN (SELECT id FROM ask_interactions WHERE expires_at<=?)').bind(now),
 db.prepare('DELETE FROM ask_feedback WHERE interaction_id IN (SELECT id FROM ask_interactions WHERE expires_at<=?)').bind(now),
 db.prepare('DELETE FROM ask_interactions WHERE expires_at<=?').bind(now),
 ]);}
export async function aggregateInteractions(db){
 // No raw question text, actor IDs, answers, timestamps or per-person/cohort breakdowns.
 const rows=(await db.prepare("SELECT i.category,COUNT(*) AS count,SUM(CASE WHEN f.helpful='no' THEN 1 ELSE 0 END) AS negativeFeedback,SUM(CASE WHEN f.reason='human_assistance' THEN 1 ELSE 0 END) AS humanAssistance,SUM(CASE WHEN i.status='error' THEN 1 ELSE 0 END) AS errors,SUM(CASE WHEN json_extract(i.result_json,'$.sourceGap')=1 THEN 1 ELSE 0 END) AS sourceGapSignals FROM ask_interactions i LEFT JOIN ask_feedback f ON f.interaction_id=i.id WHERE i.expires_at>? AND i.provenance=? GROUP BY i.category").bind(new Date().toISOString(),'logged_demo_use').all()).results;
 return {provenance:'Observed requests to a fictional-data demo; not actual Apex employee behavior. Synthetic evaluation traffic excluded.',total:rows.reduce((n,r)=>n+r.count,0),categories:rows.map(r=>r.count>=3?r:{category:r.category,count:null,suppressed:true}),privacy:'Categories with fewer than three requests are suppressed. No exact-question or cohort breakdowns.',window:'Unexpired records, up to 30 days'};
}
export async function reviewableInteraction(db,id,actorId){return db.prepare('SELECT i.*,f.share_review FROM ask_interactions i LEFT JOIN ask_feedback f ON f.interaction_id=i.id WHERE i.id=? AND i.expires_at>? AND (i.actor_id=? OR f.share_review=?)').bind(id,new Date().toISOString(),actorId,'yes').first();}
export function validateExample(data,record){
 if(!data||data.deidentified!==true||data.rightsConfirmed!==true||data.consentConfirmed!==true||!['approved','rejected'].includes(data.status))return 'Explicit review, rights and de-identification checks required.';
 if(typeof data.question!=='string'||!data.question.trim()||data.question.length>1500||typeof data.answer!=='string'||!data.answer.trim()||data.answer.length>10000||typeof data.sourceRightsNote!=='string'||data.sourceRightsNote.trim().length<10||data.sourceRightsNote.length>1000)return 'Provide bounded reviewed question, answer and source-rights note.';
 if(redact(data.question)!==data.question||redact(data.answer)!==data.answer||redact(data.sourceRightsNote)!==data.sourceRightsNote)return 'Remove identifying information and credentials before approval.';
 if(/Maya Thompson|Ethan Walker|Jordan Lee|Noah Brooks|Priya Nair|Sofia Marin|Ava Patel|Emma Wilson|Isabella Cruz|Liam Chen|Lucas Reed|Oliver Davis|Daniel Rodriguez|Sarah Chen|FIN-2041|IT-1188/i.test(data.question+' '+data.answer+' '+data.sourceRightsNote))return 'Replace named people and case identifiers with neutral placeholders.';
 const result=record.result_json?JSON.parse(record.result_json):{};const allowed=new Set((result.sources||[]).map(s=>s.id));
 if(!Array.isArray(data.sourceIds)||data.sourceIds.length>30||data.sourceIds.some(id=>!allowed.has(id)))return 'Source IDs must come from this interaction.';
 return null;
}
export async function curateExample(db,id,actorId,data){const row=await reviewableInteraction(db,id,actorId);if(!row)return {status:404,error:'Interaction not available for review.'};const error=validateExample(data,row);if(error)return {status:400,error};
 await db.batch([db.prepare('INSERT INTO ask_examples(id,interaction_id,reviewer_id,updated_at,status,question,answer,source_ids_json,source_rights_note,consent_confirmed) VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(interaction_id) DO UPDATE SET reviewer_id=excluded.reviewer_id,updated_at=excluded.updated_at,status=excluded.status,question=excluded.question,answer=excluded.answer,source_ids_json=excluded.source_ids_json,source_rights_note=excluded.source_rights_note,consent_confirmed=excluded.consent_confirmed').bind(crypto.randomUUID(),id,actorId,new Date().toISOString(),data.status,data.question,data.answer,JSON.stringify(data.sourceIds),data.sourceRightsNote,'yes'),db.prepare('UPDATE ask_interactions SET review_status=? WHERE id=?').bind(data.status==='approved'?'approved_for_example':'rejected',id)]);return {status:200,ok:true};}
export async function exportExamples(db){const rows=(await db.prepare('SELECT e.* FROM ask_examples e JOIN ask_interactions i ON i.id=e.interaction_id LEFT JOIN ask_feedback f ON f.interaction_id=i.id WHERE e.status=? AND e.consent_confirmed=? AND i.expires_at>? AND (i.actor_id=e.reviewer_id OR f.share_review=?)').bind('approved','yes',new Date().toISOString(),'yes').all()).results;return rows.map(r=>({id:r.id,messages:[{role:'user',content:r.question},{role:'assistant',content:r.answer}],sourceIds:JSON.parse(r.source_ids_json).map((id,i)=>/^(?:GL-|DOC-|TS-|IT-|EX-|BE-|ON-|TRAINING-|SUMMARY$|GAP-)/.test(id)?id:'PRIVATE-SOURCE-'+(i+1)),sourceRightsNote:r.source_rights_note,purpose:'Reviewed candidate; not automatically approved for external model training',provenance:'Human-reviewed de-identified example from the fictional-data demo'}));}

// Review requests reuse the explicit sharing and human-assistance feedback fields.
// Rechecking consent at update time also handles a user withdrawing a request.
const openReviewFilter = `i.review_status='needs_review' AND i.provenance='logged_demo_use'
 AND i.expires_at>? AND f.reason='human_assistance' AND f.share_review='yes'`;

export async function listReviewRequests(db) {
 const {results} = await db.prepare(`SELECT i.id,i.question,i.category,i.result_json,i.created_at
  FROM ask_interactions i JOIN ask_feedback f ON f.interaction_id=i.id
  WHERE ${openReviewFilter} ORDER BY f.updated_at ASC, i.id ASC LIMIT 50`)
  .bind(new Date().toISOString()).all();
 return results.map(row=>{
  const result=JSON.parse(row.result_json||'{}');
  return {id:row.id,question:row.question,category:row.category,createdAt:row.created_at,
   response:result.response||result.displayedAnswer||result.error||'',citations:result.citations||[]};
 });
}

export async function completeReviewRequest(db,id) {
 const result=await db.prepare(`UPDATE ask_interactions SET review_status='reviewed'
  WHERE id=? AND id IN (SELECT i.id FROM ask_interactions i JOIN ask_feedback f ON f.interaction_id=i.id
  WHERE ${openReviewFilter})`).bind(id,new Date().toISOString()).run();
 return result.meta.changes===1;
}


const demoTeamIds=managerIds();
const teamPlaceholders=demoTeamIds.map(()=>'?').join(',');
const shareableStatuses=['live','withheld'];
// This optional mapping uses authenticated platform IDs only. It never trusts a
// role, employee ID, manager name, forwarded email or sharing scope from a client.
export async function teamSharingIdentity(uid,setting,secret){
 if(!uid||!setting)return {kind:'session'};
 const config=JSON.parse(setting);
 if(!config||!config.employees||!config.managers||typeof config.employees!=='object'||typeof config.managers!=='object'||
  Array.isArray(config.employees)||Array.isArray(config.managers))throw Error('Invalid team identity configuration');
 const employees=Object.entries(config.employees),managers=Object.entries(config.managers);
 if(employees.some(([id,hireId])=>!id||!demoTeamIds.includes(hireId))||
  managers.some(([id,name])=>!id||name!=='Sarah Chen'||Object.hasOwn(config.employees,id))||
  managers.length!==1||new Set(employees.map(([,hireId])=>hireId)).size!==employees.length)throw Error('Invalid team roster');
 if(Object.hasOwn(config.employees,uid))return {kind:'employee',hireId:config.employees[uid]};
 if(!Object.hasOwn(config.managers,uid))return {kind:'session'};
 const team=await Promise.all(employees.map(async([account,hireId])=>({hireId,actorId:await digest(secret,'user:'+account)})));
 return {kind:'manager',team};
}

export function allowedManagerShareScope(role,hireId,status,viewer){
 if(role!=='new_hire'||!demoTeamIds.includes(hireId)||!shareableStatuses.includes(status))return null;
 if(viewer.kind==='session')return 'session';
 return viewer.kind==='employee'&&viewer.hireId===hireId?'verified_team':null;
}

export async function setManagerSharing(db,id,actorId,shared,viewer={kind:'session'},requestedScope='session'){
 const row=await ownInteraction(db,id,actorId);
 if(!row)return false;
 const context=JSON.parse(row.context_json);
 const scope=allowedManagerShareScope(row.role,context.hireId,row.status,viewer);
 if(shared&&(!scope||scope!==requestedScope))return false;
 if(!shared&&!context.managerShared&&!scope)return false;
 const result=await db.prepare(`UPDATE ask_interactions
  SET context_json=json_set(context_json,'$.managerShared',json(?),'$.managerShareScope',?,'$.managerShareContent',?)
  WHERE id=? AND actor_id=? AND expires_at>?`)
  .bind(JSON.stringify(shared),shared?scope:null,shared?'question_answer_citations':null,id,actorId,new Date().toISOString()).run();
 return result.meta.changes===1;
}

export async function managerQuestions(db,actorId,test=false,viewer={kind:'session'}){
 if(viewer.kind==='employee'||viewer.kind==='unavailable')return {scope:'session',questions:[]};
 const verified=viewer.kind==='manager';
 const scope=verified?'verified_team':'session';
 const team=verified?viewer.team:[];
 if(verified&&!team.length)return {scope,questions:[]};
 const actorFilter=verified?team.map(()=>"(actor_id=? AND json_extract(context_json,'$.hireId')=?)").join(' OR '):'actor_id=?';
 const actorArgs=verified?team.flatMap(({actorId,hireId})=>[actorId,hireId]):[actorId];
 const {results}=await db.prepare(`SELECT id,question,category,created_at AS createdAt,status,result_json,
   json_extract(context_json,'$.hireId') AS hireId
  FROM ask_interactions WHERE (${actorFilter}) AND role='new_hire' AND expires_at>?
    AND provenance=? AND status IN ('live','withheld')
    AND json_extract(context_json,'$.managerShared')=1
    AND json_extract(context_json,'$.managerShareScope')=?
    AND json_extract(context_json,'$.managerShareContent')='question_answer_citations'
    AND json_extract(context_json,'$.hireId') IN (${teamPlaceholders})
  ORDER BY created_at DESC,id DESC LIMIT 50`)
  .bind(...actorArgs,new Date().toISOString(),test?'synthetic_test':'logged_demo_use',scope,...demoTeamIds).all();
 const names=new Map(makeSeed().hires.map(hire=>[hire.id,hire.name]));
 return {scope,questions:results.map(({status,result_json,...row})=>{
  const result=JSON.parse(result_json||'{}');
  const response=status==='live'&&typeof result.response==='string'?result.response:null;
  const citations=Array.isArray(result.citations)?result.citations:[];
  return {...row,hireName:names.get(row.hireId),response,
   answerStatus:response?'answered':status==='withheld'?'withheld':'unavailable',
   citationIds:response?[...new Set(citations.map(c=>c.id).filter(id=>typeof id==='string'))]:[]};
 })};
}
export async function sessionQuestionTopics(db,actorId,test=false){
 const {results}=await db.prepare(`SELECT category, COUNT(*) AS count,
  SUM(CASE WHEN status='withheld' OR json_extract(result_json,'$.sourceGap')=1 THEN 1 ELSE 0 END) AS sourceGapSignals
  FROM ask_interactions WHERE actor_id=? AND expires_at>? AND provenance=? AND role='new_hire'
    AND status IN ('live','withheld','error','scope')
  GROUP BY category ORDER BY count DESC,category ASC`)
  .bind(actorId,new Date().toISOString(),test?'synthetic_test':'logged_demo_use').all();
 return {scope:'session',categories:results,total:results.reduce((sum,row)=>sum+row.count,0)};
}
