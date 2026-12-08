import {env} from 'cloudflare:workers';
import {loggedAsk} from './interaction-server';
import {roleRecords,roleEvidence,validateExtension} from './role-records.js';
import {answerWithEvidence} from './ask-engine.js';
import {hfCompletion} from './hf-inference';
import {getHFToken} from './hf-server';
export async function roleAsk(request:Request,role:'new_hire'|'manager'){
 return loggedAsk(request,async(req,capture)=>{
 const send=(data:any,status=200)=>Response.json({...data,permissionMode:'demo-only'},{status});
 if(req.headers.get('origin')!==new URL(req.url).origin)return send({error:'Same-origin requests only.'},403);
 let body:any;try{const raw=await req.text();if(raw.length>180000)return send({error:'Request too large.'},413);body=JSON.parse(raw);}catch{return send({error:'Invalid request.'},400)}
 if(typeof body.question!=='string'||!body.question.trim()||body.question.length>1500)return send({error:'Enter a question of 1–1500 characters.'},400);
 if(body.mode!==undefined && body.mode!=='live') return send({error:'Ask Apex now uses live responses. Refresh the application and try again.'},400);
 let evidence:any[],principal:any;
 try{const state=roleRecords(role,body.hireId,role==='new_hire'?(body.record?[body.record]:[]):body.records||[],body.issues);({evidence,principal}=roleEvidence({question:body.question,role,hireId:body.hireId,state,extension:role==='manager'?validateExtension(body.extension):undefined}));}catch{return send({error:'Invalid or out-of-scope demo records.'},400)}
 capture({evidence});
 if(evidence.some(e=>e.kind==='access'||e.kind==='scope'))return send({mode:'scope',answer:evidence[0].text,evidence});
 let token;try{token=await getHFToken()}catch{return send({error:'Saved inference connection unavailable.'},503)}
 const c=env as unknown as Record<string,string>;
 if(!token||!c.HF_MODEL)return send({error:'Hugging Face is not configured.'},503);
 const result=await answerWithEvidence({question:body.question,filters:{},evidence,principal,token,model:c.HF_MODEL,completion:hfCompletion,draftRequested:/draft|write|compose|follow[ -]?up|nudge/i.test(body.question)});
 capture({evidence,telemetry:result.telemetry});return send(result.body,result.status);
 },role);
}
