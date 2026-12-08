import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeSeed,totals,needsSupport,windowEvents,groupedQuestions,CLOCK} from '../app/core.js';
import {nextAction,upcoming,lockedByProgram,validateEmployeeUpdate,applyEmployeeUpdate,employeeScope,employeeEvidence,isUnsupported,classifyQuestion,recordQuestion,recordDocOpen,guidesFor,issuesFor} from '../app/employee-core.js';

const NOW='2026-10-15T15:00:00.000Z';
const hire=(s,id)=>s.hires.find(h=>h.id===id);

test('next action puts a recorded blocker first', ()=>{
const s=makeSeed();
assert.equal(nextAction(hire(s,'H1')).title,'First timesheet');
assert.equal(nextAction(hire(s,'H1')).index,4);
});

test('next action is null once every milestone is complete', ()=>{
assert.equal(nextAction(hire(makeSeed(),'H3')),null);
assert.deepEqual(upcoming(hire(makeSeed(),'H3')),[]);
});

test('upcoming lists incomplete milestones by due date', ()=>{
const due=upcoming(hire(makeSeed(),'H7'),3).map(m=>m.due);
assert.deepEqual(due,[...due].sort());
assert.equal(due.length,3);
});

test('a blocker recorded by Talent Development cannot be cleared by the employee', ()=>{
const s=makeSeed();const m=hire(s,'H1').milestones[4];
assert.ok(lockedByProgram(m));
const {state,error}=applyEmployeeUpdate(s,'H1',4,{status:'Complete',note:''},NOW);
assert.match(error,/Talent Development recorded a blocker/);
assert.equal(state,s);
assert.equal(hire(s,'H1').milestones[4].status,'Blocked');
});

test('reporting a blocker requires a reason and a valid status', ()=>{
const h=hire(makeSeed(),'H7');
assert.match(validateEmployeeUpdate(h,3,{status:'Blocked',note:'  '}),/Describe what is blocking you/);
assert.match(validateEmployeeUpdate(h,3,{status:'Approved',note:''}),/valid status/);
assert.match(validateEmployeeUpdate(h,3,{status:'In progress',note:'x'.repeat(501)}),/500 characters/);
assert.match(validateEmployeeUpdate(h,99,{status:'Complete'}),/does not exist/);
assert.equal(validateEmployeeUpdate(h,3,{status:'Complete',note:''}),null);
});

test('an employee update changes status, keeps Daniel\'s note, and shows in program totals', ()=>{
const s=makeSeed();const before=totals(s.hires);
const {state,error}=applyEmployeeUpdate(s,'H7',3,{status:'Blocked',note:'Security course link is broken'},NOW);
assert.equal(error,null);
const m=hire(state,'H7').milestones[3];
assert.equal(m.status,'Blocked');assert.equal(m.employeeNote,'Security course link is broken');assert.equal(m.note,'');
assert.equal(m.updatedBy,'employee');assert.equal(m.updatedAt,NOW);
assert.equal(totals(state.hires).blocked,before.blocked+1);
assert.ok(needsSupport(hire(state,'H7')));
assert.match(state.activity[0].text,/Ava Patel self-reported Security awareness: Blocked/);
assert.equal(hire(s,'H7').milestones[3].status,'In progress','original state is not mutated');
});

test('an employee can clear a blocker they reported themselves', ()=>{
const first=applyEmployeeUpdate(makeSeed(),'H7',3,{status:'Blocked',note:'Link broken'},NOW).state;
const {state,error}=applyEmployeeUpdate(first,'H7',3,{status:'Complete',note:''},NOW);
assert.equal(error,null);assert.equal(hire(state,'H7').milestones[3].status,'Complete');
});

test('updates to an unknown hire are rejected', ()=>{
const s=makeSeed();
assert.match(applyEmployeeUpdate(s,'H99',0,{status:'Complete'},NOW).error,/not found/);
});

test('employee scope contains only the requesting hire and sanitized issues', ()=>{
const s=makeSeed();s.issues[0].actions.push({text:'Internal follow-up about Ethan',owner:'Finance Operations'});
const scope=employeeScope(s,'H1');
assert.deepEqual(scope.hires.map(h=>h.id),['H1']);
assert.ok(scope.questions.every(q=>q.hireId==='H1'));
assert.deepEqual(scope.issues.map(i=>i.id),['I1']);
assert.deepEqual(scope.issues[0].hires,['H1']);
assert.equal('actions' in scope.issues[0],false);
assert.equal('owner' in scope.issues[0],false);
assert.equal(employeeScope(s,'H99'),null);
});

test('employee evidence never mentions other hires, even when asked by name', ()=>{
const s=makeSeed();
const evidence=employeeEvidence('Is Ethan Walker blocked on his timesheet too? What needs attention?',s,'H1');
const text=JSON.stringify(evidence);
assert.ok(!text.includes('Ethan')&&!text.includes('H2'),'no other hire appears');
assert.ok(evidence.every(r=>r.kind!=='activity'&&r.kind!=='scope'));
assert.deepEqual(evidence.map(r=>r.id),['ACCESS']);
});

test('unsupported questions are detected and classified for Daniel\'s analytics', ()=>{
const s=makeSeed();
assert.ok(isUnsupported(employeeEvidence('What is the client-site dress code?',s,'H7')));
assert.ok(!isUnsupported(employeeEvidence('How do I submit an expense?',s,'H7')));
const blocked=applyEmployeeUpdate(s,'H7',3,{status:'Blocked',note:'Course link broken'},NOW).state;
assert.ok(isUnsupported(employeeEvidence('What is the client-site dress code?',blocked,'H7')),'a blocked milestone policy does not answer a gap question');
assert.equal(classifyQuestion('What is my client engagement code?'),'missing client code');
assert.equal(classifyQuestion('When is the timesheet deadline?'),'timesheet deadline');
assert.equal(classifyQuestion('How do I submit my timesheet?'),'timesheet submission');
assert.equal(classifyQuestion('Can I wear jeans? What is the dress code'),'dress code');
assert.equal(classifyQuestion('What is the client-site dress code?'),'dress code');
assert.equal(classifyQuestion('I am missing my client code'),'missing client code');
assert.equal(classifyQuestion('Where is the cafeteria?'),'other');
});

test('questions do not duplicate shared logs into seeded analytics',()=>{const original=makeSeed();const s=recordQuestion(original,'H7',{id:'Q-test',text:'dress code',topic:'dress code',unsupported:true});assert.equal(s,original);assert.equal(s.questions.length,25);});

test('opening a guide records access for known docs only', ()=>{
const s=makeSeed();const n=s.accesses.length;
const next=recordDocOpen(s,'H1','DOC-TS','R-test');assert.equal(next.accesses.length,n);assert.equal(next.prototypeAccesses.length,1);assert.equal(next.prototypeAccesses[0].provenance,'local_demo_use');
assert.equal(recordDocOpen(s,'H1','DOC-NOPE','R-x'),s);
assert.equal(recordDocOpen(s,'H99','DOC-TS','R-x'),s);
});

test('guides include every doc linked from the checklist', ()=>{
const h=hire(makeSeed(),'H7');const ids=guidesFor(h).map(d=>d.id);
for(const m of h.milestones)assert.ok(ids.includes(m.doc));
assert.deepEqual(issuesFor(makeSeed(),'H7').map(i=>i.id),['I2']);
});
