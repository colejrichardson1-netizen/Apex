// Run with Node 22+: node scripts/validate-demo-questions.mjs <site-origin> [case-id ...]
// Requests use synthetic Apex records. Output contains outcomes and timings, never private history.
import { makeSeed } from '../app/core.js';
import { checks, classify } from './demo-evaluation-cases.mjs';
import { extensionOnly, managerState } from '../app/manager/integration.js';

const origin = new URL(process.argv[2]).origin;
const requestedCases = new Set(process.argv.slice(3));
const seed = makeSeed();
const team = managerState(seed);
const byRole = {
  daniel: {path:'/api/ask', fields:{state:seed,filters:{days:'7'}}},
  manager: {path:'/api/manager/ask', fields:{records:team.hires,extension:extensionOnly(team)}},
  hire: {path:'/api/employee/ask', fields:{hireId:'H1',record:seed.hires.find(h=>h.id==='H1')}},
};
async function run([id,role,question,patterns,options={}]) {
  const {path,fields}=byRole[role];
  const start=Date.now();
  try {
    const response=await fetch(origin+path,{method:'POST', headers:{Origin:origin,'Content-Type':'application/json','Idempotency-Key':crypto.randomUUID()},body:JSON.stringify({...fields,question,interactionPurpose:'synthetic_test'}),signal:AbortSignal.timeout(195000)});
    const data=await response.json();
    return {id,role,...classify(data,response.status,patterns,options),elapsedMs:Date.now()-start};
  } catch (error) {
    return {id,role,outcome:'transport_error',elapsedMs:Date.now()-start,error:error.name};
  }
}

const pending=checks.filter(([id])=>!requestedCases.size || requestedCases.has(id));
if(pending.length!==requestedCases.size && requestedCases.size)throw Error('Unrecognized case identifier');
const results=[];
async function worker(){for(let item;(item=pending.shift());){const result=await run(item); results.push(result); console.log(JSON.stringify(result));}}
await Promise.all([worker(),worker()]);
const counts=Object.groupBy(results,row=>row.outcome);
console.log(JSON.stringify(Object.fromEntries(Object.entries(counts).map(([key,rows])=>[key,rows.length]))));
if(results.some(row=>!['cited_answer','cited_gap','safe_abstention'].includes(row.outcome)))process.exitCode=1;
