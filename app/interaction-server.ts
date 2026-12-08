import {env} from 'cloudflare:workers';
import {isOwner} from './hf-server';
import {interactionIdentity,digest,reserveInteraction,finishInteraction,safeResult,purgeExpired,redact,allowedManagerShareScope,teamSharingIdentity} from './interaction-store.js';
import {demoPrincipal} from './shared-services.js';
import {PRACTICES,STAGES,COHORTS,makeSeed} from './core.js';
export const logConfig=()=>env as unknown as Record<string,any>;
export const logOwner=(request:Request)=>isOwner(request);
export async function logIdentity(request:Request){return interactionIdentity(request,logConfig().HF_SECRET_KEY);}
export async function teamViewer(request:Request){
 const c=logConfig();
 try{return await teamSharingIdentity(request.headers.get('oai-authenticated-user-id'),c.APEX_TEAM_IDENTITIES,c.HF_SECRET_KEY);}
 catch{return {kind:'unavailable'};}
}
export function jsonLog(data:any,status=200,cookie:string|null=null){return Response.json(data,{status,headers:{'Cache-Control':'no-store',...(cookie?{'Set-Cookie':cookie}:{})}});}
export async function loggedAsk(request:Request,handler:(request:Request,capture:(x:any)=>void)=>Promise<Response>,shared:boolean|string=false){
 const start=performance.now(),c=logConfig();let body:any;
 // Reject malformed/cross-origin input in the original route. Never persist raw HTTP bodies.
 if(request.headers.get('origin')!==new URL(request.url).origin)return handler(request,()=>{});
 try{const raw=await request.clone().text();if(raw.length>180000)return handler(request,()=>{});body=JSON.parse(raw);}catch{return handler(request,()=>{});}
 if(typeof body?.question!=='string'||!body.question.trim()||body.question.length>1500)return handler(request,()=>{});
 if(c.INTERACTION_LOGGING_DISABLED==='true'||!c.DB||!c.HF_SECRET_KEY){const r=await handler(request,()=>{});return jsonLog({...(await r.json() as object),logging:{status:'unavailable',notice:'This interaction was not saved.'}},r.status);}
 let identity:any,reservation:any,loggedRole:string|null=null,loggedHireId:string|null=null;let capture:any={};const id=crypto.randomUUID();
 const key=request.headers.get('Idempotency-Key')||id;
 if(!/^[A-Za-z0-9_-]{16,100}$/.test(key))return jsonLog({error:'Use a 16–100 character idempotency key.'},400);
 try{
 identity=await logIdentity(request);
 let p:any;try{p=typeof shared==='string'?{role:shared,hireIds:shared==='new_hire'?[body.hireId]:['H1','H2']}:demoPrincipal(shared?body.demoProfile:'daniel');}catch{p={role:'unknown',hireIds:[]};}
 const filters=body.filters||{};const own=p.role==='new_hire'?makeSeed().hires.find(h=>h.id===p.hireIds[0]):null;
 loggedRole=p.role;loggedHireId=own?.id||null;
 const context={hireId:loggedHireId,permissionMode:'demo-only',identityMode:identity.identityMode,roleTrust:'Selected demo persona, not verified employment role',practice:PRACTICES.includes(filters.practice)?filters.practice:own?.practice||(p.role==='manager'?'Strategy':null),stage:STAGES.includes(filters.stage)?filters.stage:own?.stage||null,cohort:COHORTS.includes(filters.cohort)?filters.cohort:own?.cohort||null};
 // Test requests are explicitly excluded from observed-use aggregates. This flag does not grant access.
 const provenance=body.interactionPurpose==='synthetic_test'?'synthetic_test':'logged_demo_use';
 const requestHash=await digest(c.HF_SECRET_KEY,JSON.stringify({path:new URL(request.url).pathname,body}));
 reservation=await reserveInteraction(c.DB,{id,actorId:identity.actorId,requestKey:key,requestHash,role:p.role,context,question:body.question,provenance});
 if(!reservation.created)return jsonLog({error:reservation.conflict?'Idempotency key already used for a different request.':'This request was already accepted. Read the existing interaction instead of running inference again.',interactionId:reservation.id,duplicate:true,logging:{status:'existing'}},409,identity.cookie);
 }catch{reservation=null;}
 let response:Response;
 try{response=await handler(request,x=>{capture=x;});}catch{response=jsonLog({error:'The request could not be completed.'},500);}
 const result:any=await response.json();let saved=false;
 if(reservation){try{
 const safe=safeResult(result,capture.telemetry||{},capture.evidence||result.evidence||[],c.HF_MODEL||null,performance.now()-start);
 safe.redactionApplied=body.question!==redact(body.question,1500)||JSON.stringify(safe).includes('[credential redacted]')||JSON.stringify(safe).includes('[email redacted]')||JSON.stringify(safe).includes('[identifier redacted]');
 await finishInteraction(c.DB,reservation.id,safe,response.status>=400?'error':result.mode||'complete');saved=true;
 // Expired rows are inaccessible immediately. Physical cleanup is opportunistic on requests.
 await purgeExpired(c.DB).catch(()=>{});
 }catch{}}
 const managerShareScope=saved?allowedManagerShareScope(loggedRole,loggedHireId,result.mode,await teamViewer(request)):null;
 return jsonLog({...result,...(reservation?{interactionId:reservation.id}:{}),logging:{status:saved?'saved':'unavailable',managerShareEligible:!!managerShareScope,managerShareScope,notice:saved?'Saved privately for this signed-in account or browser session for up to 30 days. Demo role selection does not grant access to anyone else’s conversation.':'The answer was returned, but its interaction log could not be saved.'}},response.status,identity?.cookie||null);
}
