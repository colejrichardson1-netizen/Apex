// Pass {key,site,bypass,models?,caseIds?,repeat?} through stdin. Never persist credentials.
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
if(process.stdin.isTTY)execFileSync('stty',['-echo'],{stdio:['inherit','ignore','ignore']});
import readline from 'node:readline';
import {performance} from 'node:perf_hooks';
const rl=readline.createInterface({input:process.stdin});const [line]=await new Promise(resolve=>rl.once('line',line=>{rl.close();resolve([line]);}));
const settings=JSON.parse(line),cases=JSON.parse(fs.readFileSync(settings.suite==='three-role'?'evaluation/demo-fixtures.json':'evaluation/cases.json'));
const models=settings.models||['Qwen/Qwen3-14B:deepinfra','Qwen/Qwen3-32B:deepinfra'];
const selected=settings.caseIds?cases.filter(c=>settings.caseIds.includes(c.id)):cases;
const jobs=[];for(let i=0;i<selected.length;i++){const ordered=i%2?[...models].reverse():models;for(const model of ordered)jobs.push({caseId:selected[i].id,model,repeat:1});}
if(settings.repeat)for(const caseId of (settings.suite==='three-role'?['daniel-5','daniel-6','manager-3','manager-4','p-h','gap-h']:['E03','E06','E08','E12','E16','E17']))for(const model of [...models].reverse())jobs.push({caseId,model,repeat:2});
const runId=new Date().toISOString().replaceAll(':','-').replaceAll('.','-');const file=`evaluation/results/${settings.label||'comparison'}-${runId}.jsonl`;
fs.writeFileSync(file,'');let cursor=0,done=0;
async function worker(){while(cursor<jobs.length){const job=jobs[cursor++],start=performance.now();let record;
 try{const res=await fetch(settings.site+'/api/evaluate',{method:'POST',headers:{'Content-Type':'application/json','X-Apex-Evaluation-Key':settings.key,...(settings.bypass?{'OAI-Sites-Authorization':'Bearer '+settings.bypass}:{})},body:JSON.stringify({model:job.model,caseId:job.caseId}),signal:AbortSignal.timeout(220000)});const text=await res.text();let data;try{data=JSON.parse(text)}catch{data={gatewayError:text.slice(0,500)}}record={...job,at:new Date().toISOString(),httpStatus:res.status,clientElapsedMs:performance.now()-start,...data};}
 catch(e){record={...job,at:new Date().toISOString(),clientElapsedMs:performance.now()-start,transportError:e.name+': '+e.message};}
 fs.appendFileSync(file,JSON.stringify(record)+'\n');console.log(JSON.stringify({done:++done,total:jobs.length,caseId:job.caseId,model:job.model,repeat:job.repeat,mode:record.body?.mode||record.error||record.transportError||'error',seconds:Math.round(record.clientElapsedMs/100)/10,calls:record.telemetry?.calls?.length??null}));
 }}
console.log(JSON.stringify({file,jobs:jobs.length,concurrency:2}));await Promise.all([worker(),worker()]);console.log(JSON.stringify({completed:true,file}));
