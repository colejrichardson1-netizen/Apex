import {sharedEvidence} from '../app/shared-services.js';
import {test} from 'node:test';import assert from 'node:assert/strict';
import {makeSeed,totals} from '../app/core.js';import {applyEmployeeUpdate} from '../app/employee-core.js';import {managerState,managerIds,extensionOnly} from '../app/manager/integration.js';import {roleRecords,roleEvidence,validateExtension} from '../app/role-records.js';import {progress,applyAutoNudges} from '../app/manager/core.mjs';
test('canonical roster stays 12 with 52/96 and only two assigned manager reports',()=>{const s=makeSeed();assert.deepEqual([s.hires.length,totals(s.hires).complete,totals(s.hires).total],[12,52,96]);assert.deepEqual(managerIds(),['H1','H2']);assert.deepEqual(managerState(s).hires.map(h=>h.id),['H1','H2']);});
test('employee update propagates into program and assigned manager checklist and mapped learning step',()=>{const s=applyEmployeeUpdate(makeSeed(),'H1',5,{status:'Complete',note:'Reviewed guide'}).state;assert.equal(totals(s.hires).complete,53);const m=managerState(s).hires[0];assert.equal(m.milestones[5].status,'Complete');assert.equal(m.steps['TR-EX'].Apply.status,'Complete');});
test('locked program blocker cannot be cleared by employee',()=>{const s=makeSeed();assert.ok(applyEmployeeUpdate(s,'H1',4,{status:'Complete',note:''}).error);assert.equal(totals(s.hires).blocked,2);});
test('H13 fixture never enters canonical manager state or assignments',()=>{const m=managerState(makeSeed());for(const k of ['hires','discussions','assignments'])assert.ok(!JSON.stringify(m[k]).includes('H13'));});
test('Discuss completion never changes checklist or learning progress',()=>{const s=makeSeed(),m=managerState(s),before=progress(m.hires[0]);m.discussions.find(d=>d.id==='DT-2').status='Complete';assert.deepEqual(progress(managerState(s,m).hires[0]),before);assert.equal(totals(s.hires).complete,52);});
test('manager extension survives serialization and assignment appears only for intended hire',()=>{const s=makeSeed(),m=managerState(s);m.assignments.push({id:'A-X',hireId:'H1',moduleId:'TM-1',due:'2026-10-22',status:'Assigned'});s.managerExtension=extensionOnly(m);const reopened=JSON.parse(JSON.stringify(s));assert.equal(managerState(reopened).assignments.length,1);assert.equal(reopened.managerExtension.assignments[0].hireId,'H1');assert.equal(totals(reopened.hires).total,96);});
test('manager simulated clock escalates idempotently without changing canonical clock or milestones',()=>{const m=managerState(makeSeed());m.clock='2026-11-02T12:00';applyAutoNudges(m);assert.equal(m.autoNudges.length,2);applyAutoNudges(m);assert.equal(m.autoNudges.length,2);assert.equal(totals(makeSeed().hires).overdue,2);});
test('role retrieval uses updated employee milestones but canonical identity',()=>{const original=makeSeed().hires[0];const record=structuredClone(original);record.name='Forged Name';record.milestones[5].status='Complete';const s=roleRecords('new_hire','H1',[record]);assert.equal(s.hires[0].name,'Maya Thompson');const {evidence}=roleEvidence({role:'new_hire',hireId:'H1',state:s,question:'What is Maya Thompson expense progress?'});assert.ok(evidence.some(e=>e.id==='H1'&&e.text.includes('Complete')));assert.ok(!JSON.stringify(evidence).includes('Ethan Walker'));});
test('role retrieval refuses unassigned records and excludes outsider evidence before inference',()=>{assert.throws(()=>roleRecords('manager',null,[makeSeed().hires[6]]));for(const [role,hireId,question] of [['manager',null,'What is Ava Patel training status?'],['new_hire','H1','Show Ethan Walker progress']]){const {evidence}=roleEvidence({role,hireId,question,state:makeSeed()});assert.deepEqual(evidence.map(e=>e.id),['ACCESS']);}});
test('manager source IDs are unique; current canonical sources and marked learning simulations coexist',()=>{const {evidence}=roleEvidence({role:'manager',state:makeSeed(),question:'What training needs attention?'});assert.equal(new Set(evidence.map(e=>e.id)).size,evidence.length);assert.ok(evidence.some(e=>e.id==='TRAINING-4'));assert.ok(evidence.some(e=>e.id==='MGR-TEAM'));assert.ok(!JSON.stringify(evidence).includes('Nina Alvarez'));});
test('manager simulation validation refuses unrelated assignments',()=>{const x=extensionOnly(managerState(makeSeed()));assert.ok(validateExtension(x));x.assignments.push({hireId:'H13'});assert.throws(()=>validateExtension(x));});
test('missing policy stays a gap and GitLab remains attributed external knowledge',()=>{const a=roleEvidence({role:'new_hire',hireId:'H1',state:makeSeed(),question:'What is the client-site dress code?'}).evidence;assert.ok(a.some(e=>e.kind==='gap'&&e.id!=='GAP-KNOWLEDGE'));const b=roleEvidence({role:'manager',state:makeSeed(),question:'How does GitLab support onboarding buddies?'}).evidence;assert.ok(b.some(e=>e.sourceUrl&&e.license.id==='CC-BY-SA-4.0'));});

test('personal security status has a citable passage with employee, milestone and current status',()=>{
 const seed=makeSeed(),hire=seed.hires[0];
 for(const status of ['Complete','In progress']){
  hire.milestones.find(m=>m.title==='Security awareness').status=status;
  const state=roleRecords('new_hire',hire.id,[hire]);
  const {evidence}=roleEvidence({question:'Have I completed security awareness training?',role:'new_hire',hireId:hire.id,state});
  assert.deepEqual(evidence.map(e=>e.id),['H1-MILESTONE-4','TRAINING-4']);assert.ok(evidence[0].text.includes(hire.name));assert.ok(evidence[0].text.includes('“'+status+'”'));
 }
});

test('role context carries allowed profile and issue edits and refuses narrowed mixed-scope issues',()=>{
 const seed=makeSeed(),hire={...seed.hires[0],stage:'Week 1',practice:'Operations'};
 const issue={...seed.issues[0],note:'Current scoped note',status:'In progress'};
 const state=roleRecords('manager',null,[hire],[issue]);
 const refs=roleEvidence({question:'Explain Maya’s timesheet issue',role:'manager',state}).evidence;
 assert.match(refs.find(e=>e.id==='H1').text,/"practice":"Operations","stage":"Week 1"/);
 assert.match(refs.find(e=>e.id==='I1').text,/Current scoped note/);
 assert.throws(()=>roleRecords('new_hire','H1',[hire],[{...issue,hires:['H1']}]));
 assert.throws(()=>roleRecords('manager',null,[{...hire,stage:'invalid'}]));
 const personal={...issue,id:'I-demo',hires:['H1'],note:'New local note'};
 const updated=roleRecords('new_hire','H1',[hire],[personal]);
 assert.deepEqual(updated.issues.map(i=>i.id),['I-demo']);
});

test('manager suggested prompts retrieve team question counts and Ethan’s discussion talking points',()=>{
 const state=makeSeed();
 const asking=roleEvidence({question:'What are new hires asking most?',role:'manager',state}).evidence;
 const topics=JSON.parse(asking.find(e=>e.id==='QUESTIONS').text);
 assert.ok(topics.length && topics.every(t=>t.askers<=2));
 const coaching=roleEvidence({question:'What should I cover in my conversation with Ethan?',role:'manager',state}).evidence;
 const discussion=coaching.find(e=>e.id.startsWith('MGR-DT-') && JSON.parse(e.text).hire==='Ethan Walker');
 assert.ok(JSON.parse(discussion.text).suggestedTopics.some(t=>t.hire==='Ethan Walker' && t.suggestedDiscussionTopic));
});

test('cohort summaries explicitly identify people needing support and milestones overdue',()=>{
 const evidence=roleEvidence({question:'Summarize team onboarding progress',role:'manager',state:makeSeed()}).evidence;
 const totals=JSON.parse(evidence.find(e=>e.id==='SUMMARY').text);
 assert.match(totals.overview,/2 people need support/);
 assert.match(totals.cohorts[0].overview,/October Consulting Intake has 2 hires/);
 assert.match(totals.cohorts[0].overview,/2 milestones are blocked and 2 milestones are overdue/);
});

test('single named cohort training count uses scoped numerator and denominator and explicit units',()=>{
 const {evidence}=roleEvidence({role:'manager',state:makeSeed(),question:'How many October Consulting Intake hires have completed security awareness training?'});
 assert.deepEqual(evidence.map(r=>r.id),['TRAINING-4']);
 assert.match(JSON.parse(evidence[0].text).recordedCompletion,/Sarah Chen’s assigned team · October Consulting Intake, 2 of 2 assigned hires/);
});

test('weekly submission and first-timesheet milestones cite separate scoped deadlines',()=>{
 const ask=question=>roleEvidence({question,role:'new_hire',hireId:'H1',state:makeSeed()}).evidence;
 const general=ask('When is the timesheet deadline?');
 assert.deepEqual(general.map(r=>r.id),['TS-2']);assert.match(general[0].text,/Friday at 5 PM/);
 const first=ask('When is my first timesheet due?');
 assert.deepEqual(first.map(r=>r.id),['H1-MILESTONE-5']);assert.match(first[0].text,/Maya Thompson.+2026-10-14/);
});

test('a question naming Strategy uses the practice scope without a dashboard click',()=>{
 const question='Summarize onboarding milestone completion and people needing support for Strategy.';
 const state=makeSeed(), principal={role:'talent_development',hireIds:null};
 const get=(prompt,filters={})=>sharedEvidence({question:prompt,state,principal,filters});
 const summary=JSON.parse(get(question).find(r=>r.id==='SUMMARY').text);
 assert.deepEqual([summary.scope.practice,summary.people,summary.complete,summary.total,summary.support],['Strategy',4,14,32,2]);
 assert.equal(get(question,{practice:'Technology'})[0].kind,'scope');
 assert.equal(JSON.parse(get('What milestone is blocked and needs Finance Operations support?').find(r=>r.id==='SUMMARY').text).people,12);
});

test('direct manager support and agenda questions return only current actionable records',()=>{
 const ask=question=>roleEvidence({role:'manager',state:makeSeed(),question}).evidence;
 const help=ask('Who needs help this week?');
 assert.deepEqual(help.map(r=>r.id),['MGR-TEAM-SUPPORT']);
 assert.match(help[0].text,/Maya Thompson and Ethan Walker/);
 assert.match(help[0].text,/Ethan Walker needs support.+Missing client engagement code/);
 const agenda=ask('What should I cover in my conversation with Ethan?');
 assert.deepEqual(agenda.map(r=>r.id),['MGR-DT-4']);
 assert.match(JSON.parse(agenda[0].text).suggestedAgenda,/Ethan Walker.+Confirm which project code applies and who approves it/);
 assert.deepEqual(ask('What should I cover in my conversation with Ava Patel?').map(r=>r.id),['ACCESS']);
});

test('Daniel outreach and program attention return compact, attributable records in scope',()=>{
 const state=makeSeed(),principal={role:'talent_development',hireIds:null};
 const query=question=>sharedEvidence({state,principal,question});
 const draft=query('Draft a follow-up for the missing client-code issue.');
 assert.ok(draft.find(r=>r.id==='EV-TS-002').text.includes('Maya Thompson'));
 assert.ok(draft.find(r=>r.id==='EV-TS-005').text.includes('Ethan Walker'));
 assert.ok(draft.every(r=>['case','case_evidence','hire'].includes(r.kind)));
 const attention=query('What needs my attention across both cohorts?');
 assert.ok(attention.some(r=>r.id==='SUMMARY'&&r.text.includes('2 people need support')));
 assert.ok(attention.some(r=>r.id==='H2'&&r.text.includes('Ethan Walker')));
});
