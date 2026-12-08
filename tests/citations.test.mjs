import test from 'node:test';
import assert from 'node:assert/strict';
import {validateCitedAnswer} from '../app/citation-check.js';
import {CASE_PACK} from '../app/case-data.js';
import {makeSeed,evidenceFor,DOCS} from '../app/core.js';
const evidence=[{id:'EV-TS-002',title:'Finance ticket',text:JSON.stringify({reportedContent:'Missing engagement assignment remains unresolved.'})},{id:'TS-1',title:'Time-entry guide',text:'Ask your team lead or Finance Operations if the code is missing.'}];
const valid=()=>({answer:[{text:'The recorded assignment issue is unresolved.',sources:[{id:'EV-TS-002',quote:'Missing engagement assignment remains unresolved.'}]}],nextSteps:[{text:'Ask Finance Operations to review the missing code.',sources:[{id:'TS-1',quote:'Ask your team lead or Finance Operations if the code is missing.'}]}]});
test('cited answer renders exact retrieved IDs and traceable excerpts',()=>{
 const r=validateCitedAnswer(JSON.stringify(valid()),evidence);assert.equal(r.ok,true);assert.match(r.answer,/\[EV-TS-002\]/);assert.match(r.answer,/\[TS-1\]/);assert.equal(r.excerpts.length,2);
});
test('uncited answers, fabricated IDs and invented quotes are withheld',()=>{
 for(const mutate of [x=>x.answer[0].sources=[],x=>x.answer[0].sources[0].id='EV-FAKE',x=>x.answer[0].sources[0].quote='Finance has approved the assignment.',x=>x.answer[0].text+=' [FAKE]',x=>x.nextSteps=[]]){const x=valid();mutate(x);assert.equal(validateCitedAnswer(JSON.stringify(x),evidence).ok,false);}
 assert.equal(validateCitedAnswer('A fluent but uncited answer.',evidence).ok,false);
});
test('JSON fences and harmless whitespace variation do not cause false citation warnings',()=>{
 const x=valid();x.answer[0].sources[0].quote='Missing engagement assignment\n remains unresolved.';
 assert.equal(validateCitedAnswer('```json\n'+JSON.stringify(x)+'\n```',evidence).ok,true);
});
test('realistic workflows distinguish Daniel coordination from domain decisions and closure proof',()=>{
 for(const c of CASE_PACK.cases){assert.ok(c.workflow.businessContext);assert.ok(c.workflow.decisionOwner);assert.ok(c.workflow.danielAction);assert.ok(c.workflow.closureEvidence);assert.match(c.workflow.status,/Proposed/);}
 const r=evidenceFor('What should Daniel do about Ethan allocation?',makeSeed());assert.match(r.find(x=>x.id==='CASE-TS-002').text,/Engagement Lead approves/);
 const on=DOCS.find(d=>d.id==='DOC-ON').sections.find(x=>x.id==='ON-2');assert.match(on.text,/team lead agrees the task/);assert.match(on.text,/does not prove competence/);
});

import {sourcePassages,evidenceWithPassages} from '../app/citation-check.js';
test('indexed passages are original source excerpts, not model-generated quotes',()=>{
 const passages=sourcePassages(evidence[0]);assert.ok(passages.length);assert.equal(evidenceWithPassages(evidence)[0].passages.length,passages.length);
 const x=valid();for(const item of [...x.answer,...x.nextSteps])for(const s of item.sources){const ref=evidence.find(e=>e.id===s.id);s.excerptIndex=sourcePassages(ref).find(p=>p.quote===s.quote).index;delete s.quote;}
 const r=validateCitedAnswer(JSON.stringify(x),evidence);assert.equal(r.ok,true);assert.equal(r.excerpts[0].quote,'Missing engagement assignment remains unresolved.');
 for(const bad of [-1,999999,'0',0.5]){const y=structuredClone(x);y.answer[0].sources[0].excerptIndex=bad;assert.equal(validateCitedAnswer(JSON.stringify(y),evidence).ok,false);}
});
test('resolved MFA case exposes a precise, selectable resolution passage',()=>{
 const evidence=evidenceFor('What happened to Jordan MFA?',makeSeed());
 const ref=evidence.find(e=>e.id==='EV-IT-003');const p=sourcePassages(ref).find(p=>p.quote.startsWith('Ticket IT-1188 closed'));
 assert.ok(p);assert.match(p.quote,/successful time-entry sign-in/);
 const result=validateCitedAnswer(JSON.stringify({answer:[{text:'The fictional ticket records a resolution on October 14.',sources:[{id:ref.id,excerptIndex:p.index}]}],nextSteps:[{text:'Review the resolution before reopening the historic incident.',sources:[{id:ref.id,excerptIndex:p.index}]}]}),evidence);
 assert.equal(result.ok,true);
});
test('long plain-text guidance retains selectable exact passages',()=>{
 const ref={id:'ON-2',title:'Readiness',text:DOCS.find(d=>d.id==='DOC-ON').sections.find(s=>s.id==='ON-2').text};
 const passages=sourcePassages(ref);assert.ok(passages.length);for(const p of passages)assert.ok(ref.text.includes(p.quote));assert.ok(passages.some(p=>p.quote.includes('team lead agrees')));
});
import {groundingVerdict} from '../app/citation-check.js';
test('grounding check fails closed on unsupported claims and malformed verdicts',()=>{
 assert.equal(groundingVerdict('{"supported":true,"unsupported":[],"reason":"Supported"}').supported,true);
 for(const raw of ['{}','not JSON','{"supported":"true","unsupported":[]}','{"supported":true,"unsupported":["Unsupported date"]}','{"supported":false,"unsupported":[]}'])assert.equal(groundingVerdict(raw).supported,false);
});
test('draft requests require a usable message and validate its factual sources',()=>{
 const x=valid();
 assert.equal(validateCitedAnswer(JSON.stringify(x),evidence,{requireDraft:true}).ok,false);
 x.drafts=[{recipient:'Finance Operations',subject:'Missing engagement code',body:[{text:'Hi Finance Operations, please confirm the missing code and next update time. Thanks, Daniel.',sources:[{id:'TS-1',quote:'Ask your team lead or Finance Operations if the code is missing.'}]}]}];
 const r=validateCitedAnswer(JSON.stringify(x),evidence,{requireDraft:true});assert.equal(r.ok,true);assert.match(r.drafts[0].body,/next update time/);assert.deepEqual(r.drafts[0].sourceIds,['TS-1']);assert.ok(!r.drafts[0].body.includes('[TS-1]'));
 x.drafts[0].body[0].sources[0].id='MADE-UP';assert.equal(validateCitedAnswer(JSON.stringify(x),evidence,{requireDraft:true}).ok,false);
});
import {followUpTemplates} from '../app/follow-up-templates.js';
test('client-code draft recovery respects retrieved case scope and distinct owners',()=>{
 assert.deepEqual(followUpTemplates([{id:'SCOPE'}]),[]);
 const maya=followUpTemplates([{id:'CASE-TS-001'}]);assert.equal(maya.length,1);assert.equal(maya[0].recipient,'Finance Operations');assert.match(maya[0].body,/FIN-2041/);assert.ok(!maya[0].body.includes('Ethan'));
 const ethan=followUpTemplates([{id:'CASE-TS-002'}]);assert.equal(ethan[0].recipient,'Engagement Lead');assert.match(ethan[0].body,/allocation/);assert.ok(!ethan[0].body.includes('FIN-2041'));
 assert.equal(followUpTemplates([{id:'CASE-TS-001'},{id:'CASE-TS-002'}]).length,2);
});

test('direct informational lookup can omit advice while retaining mandatory source checks',()=>{
 const data={...valid(),nextSteps:[]};
 const check=()=>validateCitedAnswer(JSON.stringify(data),evidence,{allowEmptyNextSteps:true});
 assert.equal(check().ok,true);
 assert.doesNotMatch(check().answer,/Suggested next step/);
 data.answer[0].sources=[];
 assert.equal(check().ok,false);
});

test('summary support counts cannot be rendered as ticket counts',()=>{
 const summary=[{id:'SUMMARY',text:'{"people":12,"support":2}'}];
 const check=text=>validateCitedAnswer(JSON.stringify({answer:[{text,sources:[{id:'SUMMARY',excerptIndex:0}]}],nextSteps:[]}),summary,{allowEmptyNextSteps:true});
 for(const text of ['There are 2 support tickets open.','Two open support tickets need attention.','Open tickets: 2.'])assert.equal(check(text).ok,false);
 assert.equal(check('Two people need support.').ok,true);
});
