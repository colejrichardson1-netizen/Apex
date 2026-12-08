import {env} from 'cloudflare:workers';
import {getHFToken} from '../../hf-server';
import {hfCompletion} from '../../hf-inference';
import {answerWithEvidence} from '../../ask-engine.js';
import {evidenceFor,makeSeed} from '../../core.js';
import {EVALUATION_MODELS,EVALUATION_REQUEST_AT,usageCost,evaluationAllowed} from '../../evaluation-config.js';
import demoFixtures from '../../../evaluation/demo-fixtures.json';
import cases from '../../../evaluation/cases.json';
// Disabled unless an owner-configured evaluation secret exists. No arbitrary prompts,
// employee updates, access-role grants, token export or production-model override.
export async function POST(request:Request){
 const started=performance.now();const c=env as unknown as Record<string,string>;
 const headers={'Cache-Control':'no-store'};
 const out=(x:unknown,status=200)=>Response.json(x,{status,headers});
 if(!evaluationAllowed(c,request.headers.get('X-Apex-Evaluation-Key')))return out({error:'Evaluation is disabled or unauthorized.'},403);
 let body:any;try{const raw=await request.text();if(raw.length>1000)return out({error:'Too large'},413);body=JSON.parse(raw);}catch{return out({error:'Invalid JSON'},400);}
 if(!EVALUATION_MODELS.includes(body.model))return out({error:'Model is outside the evaluation allowlist.'},400);
 const demo=demoFixtures.find(q=>q.id===body.caseId);
 const fixture=demo||cases.find(q=>q.id===body.caseId);if(!fixture)return out({error:'Unknown test case.'},400);
 const state=makeSeed();const evidence=demo?.evidence||evidenceFor(fixture.question,state,fixture.filters);
 const sha=async(value:unknown)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value)))),b=>b.toString(16).padStart(2,'0')).join('');
 const datasetHash=await sha(state),evidenceHash=await sha(evidence);
 if(evidence.length===1&&evidence[0].kind==='scope')return out({caseId:fixture.id,model:body.model,datasetHash,evidenceHash,body:{mode:'scope',answer:'Scope notice\n'+evidence[0].text+' This is a filter limitation, not an explanation of an onboarding blocker. [SCOPE]',evidence},status:200,telemetry:{elapsedMs:performance.now()-started,calls:[],attempts:[]},cost:usageCost([],body.model)});
 const token=await getHFToken();if(!token)return out({error:'No saved Hugging Face connection.'},503);
 const draftRequested=demo?.draftRequested??/draft|write|compose|prepare|follow[ -]?up|email|message/i.test(fixture.question);
 const result=await answerWithEvidence({question:fixture.question,filters:fixture.filters,evidence,principal:demo?.principal??null,token,model:body.model,completion:hfCompletion,draftRequested,requestAt:EVALUATION_REQUEST_AT,capture:true});
 return out({caseId:fixture.id,model:body.model,datasetHash,evidenceHash,...result,serverElapsedMs:performance.now()-started,cost:usageCost(result.telemetry.calls,body.model)});
}
