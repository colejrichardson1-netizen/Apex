import test from 'node:test';
import assert from 'node:assert/strict';
import {makeSeed,evidenceFor,totals,matchesMilestoneFilter} from '../app/core.js';
const state=makeSeed();
const refs=(q,f={},id=null)=>evidenceFor(q,state,f,id);
const ids=r=>r.map(x=>x.id);
test('baseline records and dashboard totals remain intact',()=>{
 assert.equal(state.hires.length,12);assert.equal(state.questions.length,25);assert.equal(state.issues.length,2);
 assert.equal(totals(state.hires).complete,52);assert.equal(totals(state.hires).total,96);
});
test('full retrieval covers all six acceptance cases',()=>{
 for(const [q,expected] of [["Why can't Maya Thompson submit her timesheet?",['H1','EV-TS-001','EV-TS-002','EV-TS-003','TS-1']],['Do Maya and Ethan have the same blocker?',['H1','H2','EV-TS-002','EV-TS-005']], ["When does Ava's benefits enrollment close?",['BE-1','EV-BE-002']],['Can Priya expense the rideshare?',['EX-1','EV-EX-001']],['What should Isabella wear at the client site?',['EV-DR-002']], ["What happened to Jordan's MFA?",['EV-IT-003']]]){
  for(const id of expected)assert.ok(ids(refs(q)).includes(id),q+' missing '+id);
 }
});
test('practice, cohort and stage filters suppress out-of-scope named cases',()=>{
 for(const filters of [{practice:'Technology'},{cohort:'October Analyst Intake'},{stage:'Before Day 1'}])assert.deepEqual(ids(refs('Why is Maya blocked?',filters)),['SCOPE']);
});
test('selected hire context retrieves only their supplemental case and scoped issues',()=>{
 const r=refs('Why is the timesheet blocked?',{},'H2');assert.ok(ids(r).includes('EV-TS-005'));assert.ok(!ids(r).includes('EV-TS-002'));
 assert.deepEqual(JSON.parse(r.find(x=>x.id==='I1').text).hires,['H2']);
});
test('topic specificity avoids irrelevant case injection and substring name matches',()=>{
 assert.ok(!ids(refs('What is the availability of benefits guidance?')).includes('H7'));
 assert.ok(!ids(refs('What benefits guidance applies to Maya?')).some(id=>id.startsWith('EV-TS')));
 assert.ok(!ids(refs('What happened to Jordan MFA?')).some(id=>id.startsWith('EV-TS')));
});
test('program overview retrieves all open cases; question analytics respects date and practice',()=>{
 assert.equal(refs('What needs my attention?').filter(x=>x.kind==='case').length,5);
 const r=refs('What questions were asked?',{practice:'Technology',days:'1'});
 const allowed=new Set(state.hires.filter(h=>h.practice==='Technology').map(h=>h.id));
 for(const e of r.filter(x=>x.kind==='question_event')){const q=JSON.parse(e.text);assert.ok(allowed.has(q.hireId));assert.ok(q.at>='2026-10-14T16:00:00Z');}
});
test('local edits are retained in evidence and milestone filters',()=>{
 const local=structuredClone(state);local.hires[0].milestones[4].status='Complete';local.hires[0].milestones[4].note='Local QA update';
 const r=evidenceFor('Maya timesheet status?',local);assert.match(r.find(x=>x.id==='H1').text,/Local QA update/);
 assert.equal(matchesMilestoneFilter(local.hires[0].milestones[4],'complete'),true);
 assert.equal(matchesMilestoneFilter(local.hires[0].milestones[4],'blocked'),false);
 assert.equal(matchesMilestoneFilter(local.hires[0].milestones[4],'overdue'),false);
 assert.equal(state.hires[0].milestones[4].status,'Blocked');
});
