'use client';
import React,{useEffect,useRef,useState} from 'react';
import {ManagerSharing} from './role-questions';
const reasons=[['incorrect','Answer was incorrect'],['incomplete','Information was incomplete'],['source_issue','Source was outdated or irrelevant'],['human_assistance','I still need human assistance'],['other','Other']];
type Feedback = {helpful:boolean, reason:string|null, shareForReview:boolean};
const supportFeedback:Feedback={helpful:false,reason:'human_assistance',shareForReview:true};

export function InteractionFeedback({turn}:any){
 const [helpful,setHelpful]=useState<boolean|null>(turn.feedback?.helpful??null);
 const [reason,setReason]=useState(turn.feedback?.reason||'');
 const [share,setShare]=useState(turn.feedback?.shareForReview||false);
 const [requested,setRequested]=useState(turn.feedback?.reason==='human_assistance'&&turn.feedback.shareForReview);
 const [message,setMessage]=useState('');
 const [busy,setBusy]=useState(false);
 const gap=turn.error||turn.mode==='withheld'||turn.inferenceAttempted||turn.fallback||
  turn.citedExcerpts?.some((c:any)=>String(c.id).startsWith('GAP-'));
 async function save(feedback:Feedback,success:string){
  setBusy(true);
  try{
   const response=await fetch('/api/interactions/feedback',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({interactionId:turn.interactionId,...feedback})});
   const result:any=await response.json();
   if(!response.ok)throw new Error(result.error||'Feedback could not be saved. Try again.');
   setHelpful(feedback.helpful);setReason(feedback.reason||'');setShare(feedback.shareForReview);
   setRequested(feedback.reason==='human_assistance'&&feedback.shareForReview);
   setMessage(success);
  }catch(e:any){setMessage(e.message||'Feedback could not be saved. Try again.');}
  finally{setBusy(false);}
 }
 if(!turn.interactionId||turn.logging?.status!=='saved'){
  return turn.logging?<p className="muted small" role="status">This question could not be saved. For follow-up, contact Talent Development directly.</p>:null;
 }
 return <section className="policy-section" aria-label="Answer feedback">
  <p className="muted small">This interaction is saved privately for up to 30 days.</p>
  {requested?<><strong>{turn.reviewStatus==='reviewed'?'Talent Development reviewed this question':'Shared for Talent Development review'}</strong>
   <p className="muted small">The site owner can review this question, response and citations in Apex.</p>
   <button type="button" className="text-button" disabled={busy} onClick={()=>save({...supportFeedback,shareForReview:false},'Sharing withdrawn.')}>Withdraw sharing</button></>:
  <>{(gap||helpful===false)&&<div className="policy-section">
    <strong>Still need an answer?</strong>
    <p>Flag this as unanswered and share this question, response and citations with the site owner for Talent Development review.</p>
    <button type="button" className="button" disabled={busy} onClick={()=>save(supportFeedback,'Review request saved.')}>Request Talent Development review</button>
   </div>}
   <div className="row" style={{flexWrap:'wrap'}}><span>Was this response helpful?</span>
    <button type="button" disabled={busy} className={'button '+(helpful===true?'primary':'')} aria-pressed={helpful===true} onClick={()=>{setHelpful(true);setMessage('')}}>Helpful</button>
    <button type="button" disabled={busy} className={'button '+(helpful===false?'primary':'')} aria-pressed={helpful===false} onClick={()=>{setHelpful(false);setMessage('')}}>Not helpful</button>
   </div>
   {helpful===false&&<label className="field">Reason (optional)<select disabled={busy} value={reason} onChange={e=>setReason(e.target.value)}>
    <option value="">Choose a reason</option>{reasons.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>}
   {helpful!==null&&<><label className="checkbox"><input type="checkbox" disabled={busy} checked={share} onChange={e=>setShare(e.target.checked)}/>Allow the site owner to review this question, response and citations.</label>
    <button type="button" className="button" disabled={busy} onClick={()=>save({helpful,reason:helpful?null:reason||null,shareForReview:share},'Feedback saved.')}>{busy?'Saving…':'Save feedback'}</button></>}
  </>}
  {message&&<p role="status" className="muted small">{message}</p>}
 </section>;
}

function OwnerNotice({message}:{message:string}){
 if(!message)return null;
 return <p role="status">{message} {(/sign-in required|Authenticated reviewer required/.test(message))&&
   <a className="text-button" href="/signin-with-chatgpt?return_to=%2F">Sign in as site owner</a>}</p>;
}
function ReviewQueue(){
 const [rows,setRows]=useState<any[]|null>(null);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState('');
 async function load(){
  setBusy(true);setMessage('');setRows(null);
  try{
   const response=await fetch('/api/interactions/review?queue=human_assistance',{cache:'no-store'});
   const data:any=await response.json();
   if(!response.ok)throw new Error(data.error);
   setRows(data.requests);
  }catch(e:any){setMessage(e.message||'Could not load requests.');}
  finally{setBusy(false);}
 }
 async function complete(id:string){
  setBusy(true);setMessage('');
  try{
   const response=await fetch('/api/interactions/review',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({action:'complete_review',interactionId:id})});
   const data:any=await response.json();
   if(response.status===404)setRows(items=>items?.filter(row=>row.id!==id)||[]);
   if(!response.ok)throw new Error(data.error);
   setRows(items=>items?.filter(row=>row.id!==id)||[]);
   setMessage('Question marked reviewed.');
  }catch(e:any){setMessage(e.message||'Could not update this request.');}
  finally{setBusy(false);}
 }
 return <section className="policy-section" style={{overflowWrap:'anywhere'}}><h3>Questions awaiting review</h3>
  <p className="muted small">People can share unanswered questions with Talent Development. The site owner can review them here and decide which guidance needs an update.</p>
  <button type="button" className="button" disabled={busy} onClick={load}>{busy?'Working…':rows?'Refresh requests':'Load review requests'}</button>
  <OwnerNotice message={message}/>
  {rows?.length===0&&<p role="status">No shared questions are awaiting review.</p>}
  {rows?.map(row=><details className="policy-section" key={row.id}><summary>{row.question}</summary>
   <p className="muted small">{row.category} · {new Date(row.createdAt).toLocaleDateString()}</p>
   {row.response&&<p className="answer-text">{row.response}</p>}
   {row.citations.map((c:any,i:number)=><p key={i}>[{c.id}] {c.quote}</p>)}
   <button type="button" className="button" disabled={busy} onClick={()=>complete(row.id)}>Mark reviewed</button>
  </details>)}
 </section>;
}
export function InteractionHistory({role,hireId}:{role:'new_hire'|'manager'|'talent_development',hireId?:string}){
 const [rows,setRows]=useState<any[]|null>(null),[message,setMessage]=useState('');
 const pending=useRef<AbortController|null>(null);
 useEffect(()=>()=>pending.current?.abort(),[role,hireId]);
 async function load(){
  pending.current?.abort();
  const request=new AbortController();pending.current=request;
  try{
   const query=new URLSearchParams({role});
   if(hireId)query.set('hireId',hireId);
   const r=await fetch('/api/interactions?'+query,{cache:'no-store',signal:request.signal});
   const d:any=await r.json();
   if(request.signal.aborted)return;
   if(!r.ok)throw new Error(d.error);
   setRows(d.interactions);setMessage('Up to 50 recent questions for this view in your account or browser.');
  }catch(e:any){if(!request.signal.aborted)setMessage(e.message);}
 }
 return <details className="policy-section" style={{overflowWrap:'anywhere'}}><summary>My saved Ask Apex interactions</summary><p className="muted small">History persists across reloads. Anonymous history is tied to this browser cookie; signed-in history is tied to your account.</p><button className="button" onClick={load}>Load my interactions</button><p role="status" className="muted small">{message}</p>{rows?.length===0&&<p>No saved interactions in this account/browser.</p>}{rows?.map(row=><details key={row.id}><summary>{row.question} · {row.status}</summary><p className="muted small">{row.createdAt} · {row.provenance} · {row.reviewStatus}</p><p className="answer-text">{row.result?.response||row.result?.displayedAnswer||row.result?.error||'Evidence-only or unfinished request; full retrieved records are not stored.'}</p>{row.result?.citations?.map((c:any,i:number)=><p key={i}>[{c.id}] {c.quote}</p>)}<InteractionFeedback turn={{interactionId:row.id,logging:{status:'saved'},error:row.result?.error,mode:row.status,fallback:row.result?.fallback,citedExcerpts:row.result?.citations,feedback:row.feedback,reviewStatus:row.reviewStatus}}/>{role==='new_hire'&&row.managerShareEligible&&<ManagerSharing id={row.id} scope={row.managerShareScope} initiallyShared={row.managerShared}/>}</details>)}</details>}
export function LoggedAnalytics(){const [data,setData]=useState<any>(null),[message,setMessage]=useState('');async function load(){try{const r=await fetch('/api/interactions/analytics');const d:any=await r.json();if(!r.ok)throw new Error(d.error);setData(d);setMessage('');}catch(e:any){setMessage(e.message)}}return <section className="panel"><div className="panel-heading"><h2>Logged Ask Apex activity</h2><span className="muted small">Separate from seeded metrics</span></div><p className="muted small">Requests to this fictional-data demo, not verified Apex employee behavior. Owner sign-in required. The table shows aggregate activity.</p><button className="button" onClick={load}>Load aggregate activity</button><OwnerNotice message={message}/>{data&&<><p>{data.total} recorded requests · {data.window}</p><div style={{overflowX:'auto'}}><table><thead><tr><th>Category</th><th>Requests</th><th>Not helpful</th><th>Gap signals</th><th>Human help</th></tr></thead><tbody>{data.categories.map((c:any)=><tr key={c.category}><td>{c.category}</td><td>{c.suppressed?'Fewer than 3':c.count}</td><td>{c.suppressed?'—':c.negativeFeedback}</td><td>{c.suppressed?'—':c.sourceGapSignals}</td><td>{c.suppressed?'—':c.humanAssistance}</td></tr>)}</tbody></table></div><p className="muted small">{data.privacy} Gap signals are heuristic review flags, not confirmed content defects.</p></>}<ReviewQueue/></section>}
