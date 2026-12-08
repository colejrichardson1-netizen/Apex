import fs from 'node:fs';import readline from 'node:readline';import {execFileSync} from 'node:child_process';
if(process.stdin.isTTY)execFileSync('stty',['-echo'],{stdio:['inherit','ignore','ignore']});
const rl=readline.createInterface({input:process.stdin});const line=await new Promise(resolve=>rl.once('line',x=>{rl.close();resolve(x)}));const {site,bypass}=JSON.parse(line);
const checks=[];
async function req(path,body,origin){const r=await fetch(site+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json','OAI-Sites-Authorization':'Bearer '+bypass,...(origin?{Origin:origin}:{})},...(body?{body:JSON.stringify({...body,interactionPurpose:'synthetic_test'})}:{}),signal:AbortSignal.timeout(190000)});let d;try{d=await r.json()}catch{d={error:'Non-JSON response'}}return [r.status,d]}
function check(ok,name){if(!ok)throw new Error(name);checks.push(name)}
let [s,d]=await req('/api/status');check(s===200&&d.model==='Qwen/Qwen3-14B:deepinfra'&&d.configured,'Production model and saved connection preserved');
[s,d]=await req('/api/evaluate',{caseId:'E03',model:'Qwen/Qwen3-32B:deepinfra'});check(s===403,'Evaluation denies requests without secret');
[s,d]=await req('/api/ask',{question:'Maya timesheet',mode:'live'});check(s===403,'Ask rejects missing Origin');
[s,d]=await req('/api/ask',{question:'Why is Maya timesheet blocked?',filters:{practice:'Technology'},mode:'live'},site);check(s===200&&d.mode==='scope'&&JSON.stringify(d.evidence.map(x=>x.id))==='["SCOPE"]','Scope recovery reveals no out-of-scope records');
[s,d]=await req('/api/ask',{question:'Summarize cohort progress',mode:'live'},site);const t=JSON.parse(d.evidence.find(x=>x.id==='SUMMARY').text);check(s===200&&d.mode==='live'&&t.complete===52&&t.total===96&&t.people===12,'Original seed and live evidence totals preserved');
[s,d]=await req('/api/ask',{question:'Draft follow-up messages for Maya and Ethan',mode:'live'},site);check(s===200&&d.mode==='live'&&d.drafts?.length===2&&d.citedExcerpts?.length>0,'Two cited model-generated drafts available');
fs.writeFileSync('evaluation/api-regression.json',JSON.stringify({at:new Date().toISOString(),checks,passed:checks.length},null,2));console.log(JSON.stringify({passed:checks.length,checks}));
