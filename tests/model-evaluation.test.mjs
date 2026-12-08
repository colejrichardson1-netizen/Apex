import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {answerWithEvidence} from '../app/ask-engine.js';
import {makeSeed,evidenceFor,totals} from '../app/core.js';
import {usageCost,EVALUATION_MODELS,evaluationAllowed} from '../app/evaluation-config.js';
const evidence=[{id:'TEST',title:'Test source',text:'The approved engagement code is unknown.'}];
const valid=JSON.stringify({answer:[{text:'The approved engagement code is unknown.',sources:[{id:'TEST',excerptIndex:0}]}],nextSteps:[{text:'Ask for confirmation of the code.',sources:[{id:'TEST',excerptIndex:0}]}],drafts:[]});
const mock=(content)=>({choices:[{message:{content},finish_reason:'stop'}],usage:{prompt_tokens:100,completion_tokens:20}});
const run=(completion)=>answerWithEvidence({question:'What is the code?',evidence,token:'test-not-a-token',model:EVALUATION_MODELS[0],completion,capture:true});
test('shared pipeline requires generation and positive semantic validation',async()=>{
 let calls=0;const r=await run(async()=>mock(++calls===1?valid:'{"supported":true,"unsupported":[],"reason":"Supported"}'));
 assert.equal(r.body.mode,'live');assert.equal(calls,2);assert.deepEqual(r.telemetry.calls.map(c=>c.stage),['generation','validation']);assert.equal(r.body.citationRepairUsed,false);
});
test('invented sources are rejected, repaired once and never bypass controls',async()=>{
 let calls=0;const r=await run(async()=>mock(++calls===1?valid.replaceAll('TEST','MADE-UP'):calls===2?valid:'{"supported":true,"unsupported":[],"reason":"Supported"}'));
 assert.equal(calls,3);assert.equal(r.body.mode,'live');assert.equal(r.body.citationRepairUsed,true);assert.equal(r.telemetry.attempts[0].structuralOk,false);
});
test('two unsupported generations are withheld, not counted as supported answers',async()=>{
 let calls=0;const r=await run(async()=>mock(++calls%2?valid:'{"supported":false,"unsupported":["Claim unsupported"],"reason":"Unsupported"}'));
 assert.equal(calls,4);assert.equal(r.body.mode,'withheld');assert.ok(r.body.citationWarning);assert.match(r.body.answer,/could not verify/);assert.doesNotMatch(r.body.answer,/no language model has run/);
});
test('timeouts and incomplete usage remain unknown rather than zero-cost success',async()=>{
 const r=await run(async()=>{throw new DOMException('Timed out','TimeoutError')});
 assert.equal(r.status,502);assert.equal(r.telemetry.calls[0].status,'timeout');
 const cost=usageCost(r.telemetry.calls,EVALUATION_MODELS[0]);assert.equal(cost.complete,false);assert.equal(cost.usageKnownCalls,0);
});
test('rates include every returned generation, repair and validation usage',()=>{
 const calls=Array.from({length:4},()=>({usage:{prompt_tokens:1000,completion_tokens:200}}));
 assert.equal(usageCost(calls,EVALUATION_MODELS[0]).estimatedKnownUsd,(4000*.12+800*.24)/1e6);
});
test('evaluation preserves frozen dataset, excludes expected answers from endpoint, covers >=20 questions',()=>{
 const cases=JSON.parse(fs.readFileSync(new URL('../evaluation/cases.json',import.meta.url)));
 assert.ok(cases.length>=20);assert.equal(new Set(cases.map(c=>c.id)).size,cases.length);
 const seed=makeSeed();assert.equal(seed.hires.length,12);assert.equal(totals(seed.hires).complete,52);assert.equal(seed.questions.length,25);
 const route=fs.readFileSync(new URL('../app/api/evaluate/route.ts',import.meta.url),'utf8');assert.ok(!route.includes('expected.json'));
 for(const id of ['E18','E19','E20']){const c=cases.find(c=>c.id===id);assert.deepEqual(evidenceFor(c.question,seed,c.filters).map(e=>e.id),['SCOPE']);}
});

test('evaluation defaults off even when a provider retains the former key',()=>{
 const c={HF_EVALUATION_KEY:'test-secret'};
 assert.equal(evaluationAllowed(c,'test-secret'),false);
 assert.equal(evaluationAllowed({...c,HF_EVALUATION_ENABLED:'false'},'test-secret'),false);
 assert.equal(evaluationAllowed({...c,HF_EVALUATION_ENABLED:'true'},'wrong'),false);
 assert.equal(evaluationAllowed({...c,HF_EVALUATION_ENABLED:'true'},'test-secret'),true);
});

test('one brief provider rejection can recover and every call is counted',async()=>{
 let calls=0;
 const result=await run(async()=>{
  if(++calls===1)throw Object.assign(new Error('busy'),{status:429,retryAfterMs:0});
  return mock(calls===2?valid:'{"supported":true,"unsupported":[]}');
 });
 assert.equal(result.body.mode,'live');
 assert.deepEqual(result.telemetry.calls.map(c=>c.status),['error','ok','ok']);
});
test('provider retries respect long backoffs and never repeat credit or token failures',async()=>{
 for(const status of [429,402,401]){
  const result=await run(async()=>{throw Object.assign(new Error('rejected'),{status,retryAfterMs:10000});});
  assert.equal(result.status,502);
  assert.equal(result.telemetry.calls.length,1);
 }
});
