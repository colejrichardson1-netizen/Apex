import {loggedAsk} from '../../interaction-server';
import {sharedEvidence,demoPrincipal} from '../../shared-services.js';
import {env} from 'cloudflare:workers';
import {hfCompletion} from '../../hf-inference';
import {answerWithEvidence} from '../../ask-engine.js';
import {getHFToken} from '../../hf-server';
import {makeSeed,COHORTS,PRACTICES,STAGES} from '../../core.js';

const response=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
const fail=(error:string,status:number)=>response({error},status);
const isObj=(x:any):x is Record<string,any>=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const short=(s:any,max=4000)=>typeof s==='string'&&s.length<=max;
function isValidState(s:any):boolean {
 if(!isObj(s)||!Array.isArray(s.hires)||s.hires.length>30||!Array.isArray(s.questions)||s.questions.length>250||!Array.isArray(s.issues)||s.issues.length>60)return false;
 if(!s.hires.every((h:any)=>isObj(h)&&short(h.id,80)&&short(h.name,100)&&short(h.cohort,100)&&short(h.practice,100)&&short(h.stage,100)&&Array.isArray(h.milestones)&&h.milestones.length<=20&&h.milestones.every((m:any)=>isObj(m)&&short(m.title,160)&&['Complete','Not started','In progress','Blocked'].includes(m.status)&&/^\d{4}-\d{2}-\d{2}$/.test(m.due)&&short(m.note,4000))))return false;
 if(!s.questions.every((q:any)=>isObj(q)&&short(q.id,80)&&short(q.hireId,80)&&short(q.topic,120)&&short(q.text,2500)&&short(q.date,50)&&!Number.isNaN(Date.parse(q.date))&&typeof q.unsupported==='boolean'))return false;
 if(!s.issues.every((i:any)=>isObj(i)&&short(i.id,80)&&short(i.title,300)&&short(i.topic,150)&&short(i.status,80)&&short(i.note,4000)&&Array.isArray(i.hires)&&i.hires.length<=30&&i.hires.every((id:any)=>short(id,80))&&Array.isArray(i.actions)&&i.actions.length<=100))return false;
 return true;
}
function validFilters(filters:any):boolean {
 if(!isObj(filters))return false;
 if(filters.cohort&&!COHORTS.includes(filters.cohort))return false;
 if(filters.practice&&!PRACTICES.includes(filters.practice))return false;
 if(filters.stage&&!STAGES.includes(filters.stage))return false;
 if(filters.days!==undefined&&filters.days!==''&&(!/^\d{1,3}$/.test(String(filters.days))||Number(filters.days)>365))return false;
 return true;
}



async function handleAsk(request:Request,capture:(x:any)=>void) {
 if(request.headers.get('origin')!==new URL(request.url).origin)return fail('Same-origin requests only.',403);
 if(Number(request.headers.get('content-length'))>180000)return fail('Request too large.',413);
 let body:any;
 try {const raw=await request.text();if(raw.length>180000)return fail('Request too large.',413);body=JSON.parse(raw);}catch{return fail('Invalid JSON request.',400);}
 if(!isObj(body)||typeof body.question!=='string'||!body.question.trim()||body.question.length>1500)return fail('Enter a question of 1–1500 characters.',400);
 if(body.mode!==undefined && body.mode!=='live') return response({error:'Ask Apex now uses live responses. Refresh the application and try again.'},400);
 if(body.role!==undefined||body.principal!==undefined||body.demoProfile!==undefined)return fail('This is the Daniel demo endpoint. Use the shared demo service for role-specific tests.',400);
 const filters=body.filters??{};
 if(!validFilters(filters))return fail('Invalid scope filters.',400);
 const state=body.state??makeSeed();
 if(!isValidState(state))return fail('Invalid demo records. Reset the demo and retry.',400);
 let evidence:any[];
 try {evidence=sharedEvidence({question:body.question,state,filters,hireId:typeof body.hireId==='string'?body.hireId:null,principal:demoPrincipal('daniel')});}catch{return fail('Could not retrieve evidence from these demo records. Reset the demo and retry.',400);}
 capture({evidence});
 if(evidence.length===1&&evidence[0].kind==='scope')return response({mode:'scope',answer:'Scope notice\n'+evidence[0].text+' This is a filter limitation, not an explanation of an onboarding blocker. [SCOPE]',evidence});
 const draftRequested=/draft|write|compose|prepare|follow[ -]?up|email|message/i.test(body.question);
 const c=env as unknown as Record<string,string>;
 let token:string|null;
 try{token=await getHFToken();}catch{return fail('The saved Hugging Face connection could not be read. Ask the site owner to reconnect.',503);}
 if(!token||!c.HF_MODEL)return fail('Hugging Face is not configured.',503);
 const result=await answerWithEvidence({question:body.question,filters,evidence,token,model:c.HF_MODEL,completion:hfCompletion,draftRequested});
 capture({telemetry:result.telemetry,evidence});
 return response(result.body,result.status);
}

export async function POST(request:Request){return loggedAsk(request,handleAsk,false);}
