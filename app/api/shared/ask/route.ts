import {loggedAsk} from '../../../interaction-server';
import {env} from 'cloudflare:workers';
import {demoPrincipal,sharedEvidence,validSharedFilters,DEMO_NOTICE,CONTRACT_VERSION} from '../../../shared-services.js';
import {answerWithEvidence} from '../../../ask-engine.js';
import {hfCompletion} from '../../../hf-inference';
import {getHFToken} from '../../../hf-server';
async function handleAsk(request:Request,capture:(x:any)=>void){
 const send=(body:object,status=200)=>Response.json({...body,contractVersion:CONTRACT_VERSION,permissionMode:'demo-only',notice:DEMO_NOTICE},{status,headers:{'Cache-Control':'no-store'}});
 if(request.headers.get('origin')!==new URL(request.url).origin)return send({error:'Same-origin requests only.'},403);
 let body:any;try{const raw=await request.text();if(raw.length>5000)return send({error:'Request too large.'},413);body=JSON.parse(raw);}catch{return send({error:'Invalid JSON.'},400);}
 if(!body||typeof body.question!=='string'||!body.question.trim()||body.question.length>1500||!validSharedFilters(body.filters??{}))return send({error:'Invalid question or filters.'},400);
 if(body.mode!==undefined && body.mode!=='live') return send({error:'Ask Apex now uses live responses. Refresh the application and try again.'},400);
 // Shared role endpoints never accept caller-supplied employee records or authorization claims.
 if(body.state!==undefined||body.role!==undefined||body.principal!==undefined||body.hireIds!==undefined)return send({error:'Records and permissions are selected on the server; caller overrides are not accepted.'},400);
 let principal;try{principal=demoPrincipal(body.demoProfile);}catch{return send({error:'Unknown demo profile.'},400);}
 const evidence=sharedEvidence({question:body.question,filters:body.filters??{},hireId:typeof body.hireId==='string'?body.hireId:null,principal});
 if(evidence.some((e:any)=>e.kind==='access'||e.kind==='scope'))return send({mode:'scope',answer:evidence[0].text,evidence});
 const config=env as unknown as Record<string,string>;let token;try{token=await getHFToken();}catch{return send({error:'Saved inference connection unavailable.'},503);}
 if(!token||!config.HF_MODEL)return send({error:'Hugging Face is not configured.'},503);
 const result=await answerWithEvidence({question:body.question,filters:body.filters??{},evidence,principal,token,model:config.HF_MODEL,completion:hfCompletion,draftRequested:/draft|write|compose|prepare|follow[ -]?up|email|message/i.test(body.question)});
 capture({telemetry:result.telemetry,evidence});
 return send(result.body,result.status);
}

export async function POST(request:Request){return loggedAsk(request,handleAsk,true);}
