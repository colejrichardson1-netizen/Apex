'use client';
import {useState} from 'react';
import {permittedDocuments} from './knowledge.js';
export function answerLabel(turn: {mode?:string, model?:string, error?:string}) {
 if(turn.error) return 'Request failed';
 if(turn.mode==='withheld') return 'Answer withheld';
 if(turn.mode==='scope') return 'Scope notice';
 if(turn.mode==='live') return turn.model ? 'Hugging Face · '+turn.model : 'Hugging Face';
 return 'Checking sources';
}
export function SharedAnswer({turn}:any){return <>{turn.citationWarning&&<p role="status" className="callout">{turn.citationWarning}</p>}{turn.answer&&<p className="answer-text">{turn.answer}</p>}{turn.drafts?.map((d:any,i:number)=><section className="policy-section" key={i}><h3>Draft for review · nothing sent</h3><p>To: {d.recipient}</p><strong>{d.subject}</strong><p className="answer-text">{d.body}</p><p className="muted small">Sources: {d.sourceIds?.join(', ')}</p></section>)}{turn.citationStatus&&<p className="muted small">{turn.citationStatus}</p>}{turn.citedExcerpts?.length>0&&<details><summary>Cited excerpts · {turn.citedExcerpts.length}</summary>{turn.citedExcerpts.map((c:any,i:number)=><p key={i}>[{c.id}] {c.quote} {c.sourceUrl&&<a href={c.sourceUrl} target="_blank" rel="noreferrer">Original source ↗</a>}</p>)}</details>}{turn.evidence?.length>0&&<details><summary>Retrieved evidence · {turn.evidence.length} items</summary>{turn.evidence.map((e:any)=><section className="policy-section" key={e.id}><strong>[{e.id}] {e.title}</strong>{e.sourceUrl&&<p><a href={e.sourceUrl} target="_blank" rel="noreferrer">Original source ↗</a> · {e.license?.id} · External reference, not Apex policy</p>}<pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{e.text}</pre></section>)}</details>}</>}
export function ReferenceLibrary({role}:any){const [open,setOpen]=useState('');return <section className="panel"><div className="panel-heading"><h2>Real-world reference practices</h2></div><p className="panel-note">Curated GitLab handbook excerpts · CC BY-SA 4.0 · Not approved Apex policy</p>{permittedDocuments(role,{}).map((d:any)=><details key={d.id} open={open===d.id}><summary onClick={e=>{e.preventDefault();setOpen(open===d.id?'':d.id)}}>{d.title}</summary><p><a href={d.sourceUrl} target="_blank" rel="noreferrer">GitLab original ↗</a></p>{d.sections?.map((s:any)=><p key={s.id}>[{s.id}] {s.text}</p>)}</details>)}</section>}
