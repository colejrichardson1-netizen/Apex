import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import {
 digest, teamSharingIdentity, allowedManagerShareScope, reserveInteraction, finishInteraction,
 safeResult, setManagerSharing, managerQuestions, sessionQuestionTopics, setFeedback, listReviewRequests
} from '../app/interaction-store.js';

const key='test-secret';
const config=JSON.stringify({employees:{maya:'H1',ethan:'H2'},managers:{sarah:'Sarah Chen'}});
function database(){
 const sql=new DatabaseSync(':memory:');
 for(const migration of fs.readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort()){
  sql.exec(fs.readFileSync('drizzle/'+migration,'utf8').replaceAll('--> statement-breakpoint',''));
 }
 return {prepare(query){return {bind(...args){const statement=sql.prepare(query);return {
  run:async()=>({meta:{changes:Number(statement.run(...args).changes)}}),
  all:async()=>({results:statement.all(...args)}),first:async()=>statement.get(...args)||null,
 };}};},async batch(statements){for(const statement of statements)await statement.run();}};
}
async function record(db,id,actorId,hireId='H1',overrides={}){
 await reserveInteraction(db,{id,actorId,requestKey:id,requestHash:id,role:'new_hire',context:{hireId},question:'Can you clarify the timesheet process?',...overrides});
 const body={mode:'live',answer:'Use the time-entry guide. [TS-1]',citedExcerpts:[{id:'TS-1',quote:'SECRET FULL EXCERPT'}]};
 await finishInteraction(db,id,safeResult(body,{},[{id:'TS-1',text:'SECRET SOURCE'}]),'live');
}

test('manager consent is independent, revocable and limited to own demo team and session',async()=>{
 const db=database(),owner='first',other='second';
 await record(db,'ask',owner);
 await record(db,'outside',owner,'H8');
 await record(db,'manager',owner,'H1',{role:'manager'});
 await record(db,'legacy',owner,null);
 assert.equal((await setManagerSharing(db,'outside',owner,true)),false);
 assert.equal((await setManagerSharing(db,'manager',owner,true)),false);
 assert.equal((await setManagerSharing(db,'legacy',owner,true)),false);
 assert.equal((await setManagerSharing(db,'ask',other,true)),false);
 await setFeedback(db,'ask',owner,{helpful:false,reason:'human_assistance',shareForReview:true});
 assert.equal((await managerQuestions(db,owner)).questions.length,0);
 await setManagerSharing(db,'ask',owner,true);
 const questions=(await managerQuestions(db,owner)).questions;
 assert.equal(questions[0].hireName,'Maya Thompson');
 assert.deepEqual(questions[0].citationIds,['TS-1']);
 assert.equal(questions[0].response,'Use the time-entry guide. [TS-1]');
 assert.equal(questions[0].answerStatus,'answered');
 assert.doesNotMatch(JSON.stringify(questions),/SECRET|actorId|result_json/);
 assert.deepEqual((await managerQuestions(db,other)).questions,[]);
 await setManagerSharing(db,'ask',owner,false);
 assert.deepEqual((await managerQuestions(db,owner)).questions,[]);
 assert.equal((await listReviewRequests(db)).length,1);
});

test('cross-account sharing checks current roster, actor, original hire, fresh and explicit consent',async()=>{
 const db=database();
 const actor=await digest(key,'user:maya');
 const maya=await teamSharingIdentity('maya',config,key),sarah=await teamSharingIdentity('sarah',config,key);
 const unmapped=await teamSharingIdentity('someone',config,key);
 await record(db,'own',actor);
 await record(db,'spoof',actor,'H2');
 await record(db,'guest','stranger','H1');
 await setManagerSharing(db,'own',actor,true);
 assert.deepEqual((await managerQuestions(db,'owner',false,sarah)).questions,[]);
 assert.equal(await setManagerSharing(db,'own',actor,true,maya,'session'),false);
 assert.equal(await setManagerSharing(db,'spoof',actor,true,maya,'verified_team'),false);
 assert.equal(await setManagerSharing(db,'guest','stranger',true,unmapped,'verified_team'),false);
 assert.equal(await setManagerSharing(db,'own',actor,true,maya,'verified_team'),true);
 assert.deepEqual((await managerQuestions(db,'owner',false,sarah)).questions.map(x=>x.id),['own']);
 assert.deepEqual((await managerQuestions(db,actor,false,maya)).questions,[]);
 assert.deepEqual((await managerQuestions(db,'stranger',false,unmapped)).questions,[]);
 const changed=await teamSharingIdentity('sarah',JSON.stringify({employees:{newMaya:'H1'},managers:{sarah:'Sarah Chen'}}),key);
 assert.deepEqual((await managerQuestions(db,'owner',false,changed)).questions,[]);
 assert.equal(await setManagerSharing(db,'own',actor,false,maya),true);
 assert.deepEqual((await managerQuestions(db,'owner',false,sarah)).questions,[]);
 assert.equal(allowedManagerShareScope('new_hire','H2','live',maya),null);
 await assert.rejects(teamSharingIdentity('sarah','{}',key));
 await assert.rejects(teamSharingIdentity('sarah',JSON.stringify({employees:{wrong:'H8'},managers:{sarah:'Sarah Chen'}}),key));
});

test('patterns are scoped aggregates with no raw questions, person or other-session and test traffic',async()=>{
 const db=database();await record(db,'one','a');await record(db,'two','a','H2');
 await record(db,'other','b');await record(db,'test','a','H2',{provenance:'synthetic_test'});
 await record(db,'manager','a',null,{role:'manager'});
 const result=await sessionQuestionTopics(db,'a');
 assert.deepEqual(JSON.parse(JSON.stringify(result)),{scope:'session',categories:[{category:'timesheets',count:2,sourceGapSignals:0}],total:2});
 assert.equal((await sessionQuestionTopics(db,'a',true)).total,1);
 await setManagerSharing(db,'test','a',true);
 assert.equal((await managerQuestions(db,'a')).questions.length,0);
 assert.equal((await managerQuestions(db,'a',true)).questions.length,1);
});

test('reported gaps use an actual refusal, a cited specific gap, or an answer stating missing information',()=>{
 const evidence=[{id:'GAP-DRESS',kind:'gap'},{id:'GAP-KNOWLEDGE',kind:'gap'}];
 const accepted={mode:'live',answer:'The deadline is Friday. [TS-1]',citedExcerpts:[{id:'TS-1'}]};
 assert.equal(safeResult(accepted,{},evidence).sourceGap,false);
 assert.equal(safeResult({...accepted,citedExcerpts:[{id:'GAP-KNOWLEDGE'}]}, {},evidence).sourceGap,false);
 assert.equal(safeResult({...accepted,citedExcerpts:[{id:'GAP-DRESS'}]}, {},evidence).sourceGap,true);
 assert.equal(safeResult({...accepted,answer:'There is no published policy for this question.'}, {},evidence).sourceGap,true);
 assert.equal(safeResult({mode:'withheld'}, {},evidence).sourceGap,true);
});

test('client-workshop attire paraphrase has a retrievable gap and a countable topic',async()=>{
 const {categoryFor}=await import('../app/interaction-store.js');
 const {roleEvidence}=await import('../app/role-records.js');
 const {makeSeed}=await import('../app/core.js');
 const question='What should I wear to my first client-site workshop?';
 assert.equal(categoryFor(question),'client_attire');
 const {evidence}=roleEvidence({question,role:'new_hire',hireId:'H1',state:makeSeed()});
 assert.ok(evidence.some(e=>e.id==='GAP-DRESS'));
 assert.equal(safeResult({mode:'live',answer:'The available records do not include an attire policy.'},{},evidence).sourceGap,true);
});
