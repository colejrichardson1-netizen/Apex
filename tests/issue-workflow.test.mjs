import test from 'node:test';
import assert from 'node:assert/strict';
import {makeSeed,totals} from '../app/core.js';
import {normalizeWorkflowState,updateIssueDetails,addIssueConfirmation,transitionIssue,resolutionEligibility,recordMilestoneEvent,queueSummary,issueTimeline,appendIssueEvent} from '../app/issue-workflow.js';
const seed=()=>normalizeWorkflowState(makeSeed());
const proof=(hireIds,kind='Resolution confirmation')=>({hireIds,kind,reference:'DEMO-confirmation-1',summary:'Owner confirms the dependency is resolved for the listed hires.',confirmedBy:'Finance Operations',reviewed:true,confirmsResolution:true});
test('additive normalization preserves old local edits, IDs, actions and baseline counts',()=>{
 const s=makeSeed();s.hires[0].milestones[4].note='Saved local note';s.issues[0].actions.push({id:'saved',text:'Existing action',complete:true});s.issues[0].owner='Saved owner';s.issues[0].history.push({from:'Open',to:'In progress',date:'2026-10-15T12:00:00Z'});
 const x=normalizeWorkflowState(s);assert.equal(x.hires[0].milestones[4].note,'Saved local note');assert.equal(x.issues[0].owner,'Saved owner');assert.equal(x.issues[0].actions[0].id,'saved');assert.equal(x.issues[0].history.length,1);assert.equal(x.issues[0].decisionOwner,'Finance Operations / Engagement Lead');assert.equal(x.issues[1].category,'Content gap');assert.equal(totals(x.hires).complete,52);assert.equal(x.hires.length,12);assert.deepEqual(normalizeWorkflowState(x),x);
});
test('queue distinguishes absent review times from overdue times and resolved records',()=>{
 const i=seed().issues[0];const now=Date.parse('2026-11-04T12:00:00Z');assert.equal(queueSummary(i,now).label,'Next update not set');i.nextUpdateAt='2026-11-04T10:00:00Z';assert.equal(queueSummary(i,now).label,'Update overdue');i.status='Resolved';assert.equal(queueSummary(i,now).label,'Resolved');
});
test('ownership changes create an attributed event without inventing response or due date',()=>{
 const i=seed().issues[0];updateIssueDetails(i,{owner:'Daniel',category:'Operational blocker',decisionOwner:'Finance',dependency:'Awaiting assignment',nextUpdateAt:'',closureRequirement:'Owner confirmation'},'2026-11-04T12:00:00Z');assert.equal(i.history.length,1);assert.equal(i.history[0].type,'ownership_update');assert.equal(i.nextUpdateAt,'');assert.match(i.history[0].provenance,/no external/);
});
test('completed actions, historic case records and progress notes cannot resolve a blocker',()=>{
 const s=seed(),i=s.issues[0];i.actions.push({id:'done',complete:true});appendIssueEvent(i,'note_recorded','Owner is checking the assignment');assert.equal(resolutionEligibility(i,s).canResolve,false);assert.throws(()=>transitionIssue(i,'Resolved',s));assert.equal(i.status,'In progress');
});
test('resolution needs cleared linked blockers and reviewed confirmation covering every hire',()=>{
 const s=seed(),i=s.issues[0];addIssueConfirmation(i,proof(['H1']),'2026-11-04T12:00:00Z');assert.equal(resolutionEligibility(i,s).canResolve,false);
 recordMilestoneEvent(s,'H1','First timesheet','In progress','Code visible','2026-11-04T12:01:00Z');recordMilestoneEvent(s,'H2','First timesheet','In progress','Allocation confirmed','2026-11-04T12:02:00Z');assert.equal(resolutionEligibility(i,s).canResolve,false);
 addIssueConfirmation(i,proof(['H2']),'2026-11-04T12:03:00Z');assert.equal(resolutionEligibility(i,s).canResolve,true);transitionIssue(i,'Resolved',s,'2026-11-04T12:04:00Z');assert.equal(i.status,'Resolved');assert.equal(s.hires[0].milestones[4].status,'In progress');
 recordMilestoneEvent(s,'H1','First timesheet','Blocked','New report','2026-11-04T12:05:00Z');assert.equal(i.status,'In progress');recordMilestoneEvent(s,'H1','First timesheet','In progress','Cleared again','2026-11-04T12:06:00Z');assert.equal(resolutionEligibility(i,s).canResolve,false);
});
test('content gaps need approved guidance confirmation; unrelated milestones do not block them',()=>{
 const s=seed(),i=s.issues[1];s.hires[6].milestones[0].status='Blocked';addIssueConfirmation(i,proof(i.hires),'2026-11-04T12:00:00Z');assert.equal(resolutionEligibility(i,s).canResolve,false);addIssueConfirmation(i,proof(i.hires,'Approved guidance confirmation'),'2026-11-04T12:01:00Z');assert.equal(resolutionEligibility(i,s).canResolve,true);
});
test('unreviewed, progress-only and out-of-issue confirmations are not closure evidence',()=>{
 const s=seed(),i=s.issues[1];assert.throws(()=>addIssueConfirmation(i,{...proof(i.hires),reviewed:false}));assert.throws(()=>addIssueConfirmation(i,proof(['H3'])));addIssueConfirmation(i,proof(i.hires,'Progress update only'));assert.equal(resolutionEligibility(i,s).canResolve,false);
});
test('timeline links exact seeded events, synthetic source events, actions and local updates',()=>{
 const s=seed(),i=s.issues[0];appendIssueEvent(i,'action_created','Confirm assignment','2026-11-04T12:00:00Z');const rows=issueTimeline(i,s,['H1']);assert.ok(rows.some(e=>e.id==='EV-TS-002'));assert.ok(rows.some(e=>e.id.startsWith('Q')));assert.ok(rows.some(e=>e.label==='Daniel-entered local demo'));assert.ok(!rows.some(e=>e.id==='EV-TS-005'));assert.equal(rows[0].date,'2026-11-04T12:00:00Z');
});
