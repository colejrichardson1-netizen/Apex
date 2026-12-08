import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {KNOWLEDGE_DOCUMENTS,knowledgeEvidence,permittedDocuments} from '../app/knowledge.js';
import {makeSeed,totals} from '../app/core.js';
import {sharedEvidence,sharedSnapshot,demoPrincipal,authorizedState,trainingEvidence} from '../app/shared-services.js';
import {sourcePassages,validateCitedAnswer} from '../app/citation-check.js';
const cases=JSON.parse(fs.readFileSync('evaluation/knowledge/questions.json')),expected=JSON.parse(fs.readFileSync('evaluation/knowledge/expected.json'));
for(const c of cases)test(c.id+' retrieves evidence for '+c.role+' · '+c.category,()=>{
 const refs=sharedEvidence({question:c.question,principal:demoPrincipal(c.demoProfile),filters:c.filters});
 for(const id of expected[c.id].requiredEvidenceIds)assert.ok(refs.some(r=>r.id===id),'Missing '+id);
 for(const r of refs)assert.ok(sourcePassages(r).length,'No citable passages '+r.id);
});
test('eight attributed sources have unique stable IDs, original URLs, license and explicit unknown dates',()=>{
 assert.equal(KNOWLEDGE_DOCUMENTS.length,8);const ids=[];
 for(const d of KNOWLEDGE_DOCUMENTS){assert.match(d.sourceUrl,/^https:\/\/handbook.gitlab.com\//);assert.equal(d.license.id,'CC-BY-SA-4.0');assert.equal(d.reviewedAt,null);assert.equal(d.contentOwner,null);assert.match(d.modificationNotice,/Not approved Apex policy/);ids.push(d.id,...d.sections.map(s=>s.id));}assert.equal(ids.length,new Set(ids).size);
});
test('all original seed records preserved after shared queries and local updates stay in Daniel path',()=>{
 const s=makeSeed(),copy=structuredClone(s);sharedEvidence({question:'training',state:s});assert.deepEqual(s,copy);assert.deepEqual(totals(s.hires),{people:12,complete:52,total:96,support:2,blocked:2,overdue:2});
 s.hires[0].milestones[3].status='In progress';const r=sharedEvidence({question:'security awareness',state:s});assert.equal(JSON.parse(r.find(r=>r.id==='TRAINING-4').text).complete,7);
});
test('training numerator and denominator calculated by milestone not overall totals',()=>{
 let r=trainingEvidence(makeSeed().hires).find(r=>r.id==='TRAINING-4');assert.equal(JSON.parse(r.text).complete,8);assert.equal(JSON.parse(r.text).assignedPeople,12);
});
test('new hire query and shared snapshot exclude all other hires, their question events and mixed issues',()=>{
 const p=demoPrincipal('maya'),s=sharedSnapshot(p);assert.deepEqual(s.hires.map(h=>h.id),['H1']);assert.equal(s.issues.length,0);assert.ok(s.questions.every(q=>q.hireId==='H1'));
 const r=sharedEvidence({question:'What issues and training questions need attention?',principal:p});assert.ok(!JSON.stringify(r).includes('Ethan'));assert.ok(!JSON.stringify(r).includes('Ava Patel'));
});
test('manager assignment set comes from existing Sarah lead relationship, not all hires',()=>{
 const s=sharedSnapshot(demoPrincipal('sarah'));assert.deepEqual(s.hires.map(h=>h.id),['H1','H2']);assert.equal(s.totals.complete,8);assert.ok(s.hires.every(h=>h.lead==='Sarah Chen'));assert.ok(s.questions.every(q=>['H1','H2'].includes(q.hireId)));
});
test('unknown profile and missing principal fail closed',()=>{assert.throws(()=>demoPrincipal('admin'));assert.throws(()=>authorizedState(makeSeed(),null));});
test('explicit forbidden hire ID and mixed authorized/unauthorized names reveal no records',()=>{
 for(const args of [{question:'training',hireId:'H3'},{question:'Compare Maya and Jordan'}])assert.deepEqual(sharedEvidence({...args,principal:demoPrincipal('sarah')}).map(r=>r.id),['ACCESS']);
});
test('scope filters narrow but never expand manager access',()=>{const r=sharedEvidence({question:'progress',principal:demoPrincipal('sarah'),filters:{practice:'Technology'}});assert.deepEqual(r.map(r=>r.id),['SCOPE']);});
test('manager-only reference passages are excluded from new hire retrieval and document snapshot',()=>{
 const r=knowledgeEvidence('GitLab manager onboarding','new_hire');assert.ok(!r.some(x=>x.id==='GL-ONBOARD-S3'));assert.ok(!permittedDocuments('new_hire').flatMap(d=>d.sections).some(s=>s.id==='GL-ONBOARD-S3'));
});
test('external-only question does not send Apex employee data',()=>{
 const r=sharedEvidence({question:'How does GitLab support onboarding?'});assert.ok(r.some(r=>r.kind==='external_reference'));assert.ok(r.every(r=>r.kind==='external_reference'||r.kind==='gap'));
});
test('external references cannot silently become Apex policy in cited answer',()=>{
 const r=knowledgeEvidence('GitLab access'),ref=r[0],i=sourcePassages(ref)[0].index;
 const data={answer:[{text:'Use Compass to request access.',sources:[{id:ref.id,excerptIndex:i}]}],nextSteps:[{text:'Check the GitLab reference; it is not Apex policy.',sources:[{id:ref.id,excerptIndex:i}]}]};assert.equal(validateCitedAnswer(JSON.stringify(data),r).ok,false);
 data.answer[0].text='The GitLab reference describes its access-request process; it is not Apex policy.';const checked=validateCitedAnswer(JSON.stringify(data),r);assert.equal(checked.ok,true);assert.equal(checked.excerpts[0].sourceUrl,ref.sourceUrl);assert.equal(checked.excerpts[0].license.id,'CC-BY-SA-4.0');
 data.answer[0].sources[0].excerptIndex=999;assert.equal(validateCitedAnswer(JSON.stringify(data),r).ok,false);
});
test('expected answer dataset is never imported by runtime code',()=>{
 for(const p of ['app/shared-services.js','app/knowledge.js','app/api/shared/ask/route.ts','app/api/ask/route.ts','app/ask-engine.js'])assert.doesNotMatch(fs.readFileSync(p,'utf8'),/expected\.json|questions\.json/);
 assert.equal(cases.length,40);assert.equal(cases.filter(c=>c.provenance==='observed public question').length,3);
});
test('existing fictional expense policy is retained beside separate GitLab references',()=>{
 const r=sharedEvidence({question:'Apex expense reimbursement'});assert.equal(r.find(x=>x.id==='EX-1').sourceType,'fictional_apex_policy');assert.ok(r.some(x=>x.kind==='external_reference'));assert.match(r.find(x=>x.id==='GAP-KNOWLEDGE').text,/not approved fictional Apex policy/);
});
test('all milestone aggregates retain a citable compact numeric passage even with many incomplete hires',()=>{
 for(const r of trainingEvidence(makeSeed().hires)){const count=JSON.parse(r.text);assert.ok(sourcePassages(r).some(p=>{try{const d=JSON.parse(p.quote);return d.title===count.title&&d.assignedPeople===count.assignedPeople&&d.complete===count.complete&&d.incomplete===count.incomplete}catch{return false}}));}
});
test('shared context activity window matches existing analytics clock and document scope',()=>{
 const s=sharedSnapshot(demoPrincipal('daniel'),{days:'1',stage:'Before Day 1'});assert.equal(s.questions.length,0);assert.ok(!s.documents.some(d=>d.id==='DOC-TS'));
 const t=sharedSnapshot(demoPrincipal('daniel'),{days:'1'});assert.ok(t.questions.every(q=>q.date>='2026-10-14T16:00:00Z'));assert.ok(t.accesses.every(q=>q.date>='2026-10-14T16:00:00Z'));
});
