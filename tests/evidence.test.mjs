import test from 'node:test';
import assert from 'node:assert/strict';
import {CASE_PACK} from '../app/case-data.js';
import {referencedHires,caseEvidenceFor,addSupplementalEvidence,questionEventEvidence} from '../app/evidence-augmentation.js';
const hires=[
{id:'H1',name:'Maya Thompson'}, {id:'H2',name:'Ethan Walker'}, {id:'H3',name:'Jordan Lee'},
{id:'H5',name:'Priya Nair'}, {id:'H7',name:'Ava Patel'}, {id:'H9',name:'Isabella Cruz'}
];
const ids = r=>r.map(x=>x.id);
test('all six cases have unique and parseable evidence source IDs',()=>{
 assert.equal(CASE_PACK.cases.length,6);
 const unique=new Set();
 for(const c of CASE_PACK.cases){
   assert.ok(hires.some(h=>h.id===c.hireId));
   for(const e of c.facts){assert.ok(!unique.has(e.id));unique.add(e.id);assert.ok(!Number.isNaN(Date.parse(e.at)));assert.ok(e.at<=CASE_PACK.asOf);}
 }
 assert.equal(unique.size,14);
});
test('whole name matching avoids partial-word cross-match',()=>{
 assert.deepEqual(referencedHires('Is Ava available?',hires).map(h=>h.id),['H7']);
 assert.deepEqual(referencedHires('Is availability improving?',hires),[]);
 assert.deepEqual(referencedHires('Maya Thompson and Ethan Walker',hires).map(h=>h.id),['H1','H2']);
 assert.deepEqual(referencedHires('Is Maya’s first timesheet blocked?',hires).map(h=>h.id),['H1']);
});
test('Maya and Ethan have different causal evidence',()=>{
 const r=caseEvidenceFor('Do Maya and Ethan have the same timesheet blocker?',hires,hires);
 assert.ok(ids(r).includes('EV-TS-002'));
 assert.ok(ids(r).includes('EV-TS-005'));
 assert.ok(!ids(r).includes('EV-IT-001'));
});
test('benefits, expense, and dress-code gaps are explicitly represented',()=>{
 assert.ok(ids(caseEvidenceFor('Ava benefits deadline?',hires,hires)).includes('EV-BE-002'));
 assert.ok(ids(caseEvidenceFor('Can Priya expense the rideshare?',hires,hires)).includes('EV-EX-001'));
 assert.ok(ids(caseEvidenceFor('What should Isabella wear?',hires,hires)).includes('EV-DR-002'));
});
test('scope prevents evidence leakage from out-of-scope named people',()=>{
 const tech=hires.filter(h=>h.id==='H3');
 assert.deepEqual(caseEvidenceFor('What is Maya’s time-sheet blocker?',tech,hires),[]);
 assert.deepEqual(addSupplementalEvidence([{id:'SCOPE',kind:'scope'}],'Maya',tech,hires,[]),[{id:'SCOPE',kind:'scope'}]);
});
test('Jordan incident is historically resolved without contradicting the completed baseline',()=>{
 const it=CASE_PACK.cases.find(c=>c.id==='CASE-IT-001');
 assert.match(it.status,/Resolved/);
 assert.ok(it.facts.some(x=>x.id==='EV-IT-003'));
 assert.ok(ids(caseEvidenceFor('What caused Jordan’s MFA blocker?',hires,hires)).includes('EV-IT-003'));
});
test('question evidence retains exact event IDs and does not pretend a live answer',()=>{
 const events=[{id:'Q1-2',hireId:'H1',topic:'timesheet',text:'How?',date:'2026-10-12T00:00:00Z',unsupported:false,doc:'DOC-TS'}];
 const r=questionEventEvidence(events,'What questions were asked?');
 assert.deepEqual(ids(r),['Q1-2']);
 assert.match(r[0].text,/not proof/);
});
