'use client';
import React,{useEffect,useState} from 'react';

function withTestScope(path:string){
 return new URLSearchParams(window.location.search).get('interactionTest')==='1' ? path+'?interactionTest=1' : path;
}

export function ManagerSharing({id,scope,initiallyShared=false}:{id:string,scope:'session'|'verified_team',initiallyShared?:boolean}){
 const [shared,setShared]=useState(initiallyShared);
 const [busy,setBusy]=useState(false);
 const [problem,setProblem]=useState('');
 useEffect(()=>{
  setShared(initiallyShared);
  function sync(event:Event){
   const detail=(event as CustomEvent<{id:string,shared:boolean}>).detail;
   if(detail.id===id)setShared(detail.shared);
  }
  window.addEventListener('apex-manager-sharing',sync);
  return ()=>window.removeEventListener('apex-manager-sharing',sync);
 },[id,initiallyShared]);
 async function update(){
  if(busy)return;
  setBusy(true);setProblem('');
  const next=!shared;
  try{
   const response=await fetch('/api/interactions/manager',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({interactionId:id,shared:next,scope,content:'question_answer_citations'})});
   const result=await response.json() as {error?:string};
   if(!response.ok)throw new Error(result.error||'Sharing could not be updated. Try again.');
   setShared(next);
   window.dispatchEvent(new CustomEvent('apex-manager-sharing',{detail:{id,shared:next}}));
  }catch(error){setProblem(error instanceof Error?error.message:'Sharing could not be updated. Try again.');}
  finally{setBusy(false);}
 }
 return <section className="policy-section" aria-label="Manager sharing">
  <strong>{shared?'Shared with your manager':'Need your manager’s help?'}</strong>
  <p className="muted small">{scope==='verified_team'
   ? (shared?'Sarah Chen can see your name, this question, the displayed response, and its citation IDs in her manager account.':'Allow your assigned manager, Sarah Chen, to see your name, this question, the displayed response, and its citation IDs in her account.')
   : (shared?'Your name, this question, the displayed response, and its citation IDs appear in Sarah Chen’s manager view in this demo session.':'Share your name, this question, the displayed response, and its citation IDs with Sarah Chen in this demo session. The manager view is limited to this account or browser.')}</p>
  <button type="button" className="button" onClick={update} disabled={busy}>{busy?'Saving…':shared?'Withdraw manager sharing':'Share question and response with my manager'}</button>
  {problem&&<p role="alert">{problem}</p>}
 </section>;
}

type TeamQuestion={id:string,hireName:string,category:string,question:string,response:string|null,citationIds:string[],answerStatus:'answered'|'withheld'|'unavailable',createdAt:string};
type Topic={category:string,count:number,sourceGapSignals:number};
type Topics={categories:Topic[],total:number};

function useDemoView<T>(path:string,extract:(data:any)=>T){
 const [data,setData]=useState<T|null>(null);
 const [problem,setProblem]=useState('');
 const [revision,setRevision]=useState(0);
 const [loading,setLoading]=useState(true);
 useEffect(()=>{
  const controller=new AbortController();
  setLoading(true);setProblem('');
  fetch(withTestScope(path),{cache:'no-store',signal:controller.signal}).then(async response=>{
   const result:any=await response.json();
   if(!response.ok)throw new Error(result.error||'This view could not be loaded.');
   if(!controller.signal.aborted)setData(extract(result));
  }).catch(error=>{
   if(!controller.signal.aborted){setData(null);setProblem(error.message||'This view could not be loaded.');}
  }).finally(()=>{if(!controller.signal.aborted)setLoading(false);});
  return ()=>controller.abort();
 },[revision,path,extract]);
 return {data,problem,loading,refresh:()=>setRevision(n=>n+1)};
}

const selectQuestions=(data:{questions:TeamQuestion[],scope:'session'|'verified_team'})=>data;
const selectTopics=(data:Topics)=>data;

export function SharedTeamQuestions(){
 const {data,problem,loading,refresh}=useDemoView('/api/interactions/manager',selectQuestions);
 return <section className="panel role-questions" aria-label="Shared team questions">
  <div className="panel-heading"><h2>Questions shared with Sarah</h2><button type="button" className="text-button" onClick={refresh} disabled={loading}>Refresh</button></div>
  <p className="muted small">{data?.scope==='verified_team'?'Questions your assigned hires chose to share with you.':'Demo session · Questions your direct reports chose to share in this account or browser.'}</p>
  {problem?<p role="alert">{problem}</p>:loading?<p role="status">Loading shared questions…</p>:data?.questions.length===0?<p>No team questions have been shared here yet.</p>:
   data?.questions.map(row=><details className="policy-section" key={row.id}><summary>{row.question}</summary><p>{row.hireName} · {row.category} · {new Date(row.createdAt).toLocaleDateString()}</p>{row.response&&<><strong>{row.answerStatus==='answered'?'Response shown to the new hire':row.answerStatus==='withheld'?'Answer withheld':'Response unavailable'}</strong><p className="answer-text">{row.response}</p></>}{row.citationIds?.length>0&&<p className="muted small">Sources: {row.citationIds.join(', ')}</p>}</details>)}
 </section>;
}

export function DemoQuestionTopics(){
 const {data,problem,loading,refresh}=useDemoView('/api/interactions/topics',selectTopics);
 return <section className="panel role-questions" aria-label="New-hire question patterns in this demo">
  <div className="panel-heading"><h2>New-hire question patterns</h2><button type="button" className="text-button" onClick={refresh} disabled={loading}>Refresh</button></div>
  <p className="muted small">This demo session · Topics from new-hire questions asked in this account or browser. The program-wide totals below require owner sign-in.</p>
  {problem?<p role="alert">{problem}</p>:loading?<p role="status">Loading topics…</p>:!data?.total?<p>No new-hire questions have been logged here yet.</p>:<>
   <p>{data.total} new-hire {data.total===1?'question':'questions'} recorded</p>
   <div className="table-wrap"><table><thead><tr><th>Topic</th><th>Questions</th><th>Potential source gaps</th></tr></thead><tbody>{data.categories.map(row=><tr key={row.category}><td>{row.category}</td><td>{row.count}</td><td>{row.sourceGapSignals}</td></tr>)}</tbody></table></div>
  </>}
 </section>;
}
