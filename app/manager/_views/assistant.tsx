import React from 'react';
import {InteractionFeedback,InteractionHistory} from '../../interaction-feedback';
import {SharedTeamQuestions} from '../../role-questions';
import {SharedAnswer,answerLabel} from '../../role-common';
import {AlertCircle,ArrowUpRight,Maximize2,MessageSquare,Send,Sparkles,Users,X} from 'lucide-react';
import {Badge} from './shared';
export const SUGGESTIONS=['Who needs help this week?','Why is Maya flagged?','What should I cover in my conversation with Ethan?','Draft a nudge for Ethan.','Which discussions do I need to schedule?','Which new trainings fit my team’s clients and projects?','What are new hires asking most?'];
export type AssistantProps={chat:any[],question:string,setQuestion:(q:string)=>void,busy:boolean,error:string,configured:boolean|null,hireName:string|null,clearHire:()=>void,ask:(text?:string)=>void,clear:()=>void,openDoc:(id:string)=>void,openHire:(id:string)=>void,inputRef:React.RefObject<HTMLTextAreaElement|null>};
function pretty(text:string){if(!text.startsWith('{')&&!text.startsWith('['))return text;try{return JSON.stringify(JSON.parse(text),null,2)}catch{return text}}
// Shared by the Ask Apex page and the pop-up, which show the same conversation. Layout follows Daniel's Ask Apex AI page.
export function Assistant({inputRef,...p}:AssistantProps&{compact?:boolean}){
 const {chat,busy,compact}=p;
 return <div className={compact?'assistant compact':'assistant'}>
 <div className="assistant-toolbar">{!compact&&<Badge tone={p.configured?'success':''}>{p.configured===false?'Connection required':'Hugging Face'}</Badge>}</div>
 {p.configured===false&&<div className="banner"><AlertCircle size={17}/><span>Ask the site owner to connect Hugging Face. You can still open the knowledge library.</span></div>}
 {p.hireName&&<div className="hire-context"><Users size={16}/><span>Asking about <strong>{p.hireName}</strong></span><button className="text-button push" disabled={busy} onClick={p.clearHire}>Remove <X size={13}/></button></div>}
 <div className="chat-panel">{!chat.length?<div className="chat-empty"><div className="assistant-mark"><Sparkles size={24}/></div><h2>{p.hireName?'What would you like to ask about this hire?':'What would you like to understand?'}</h2><p>{p.hireName?'Write your question below. Nothing has been sent.':'Ask about your team’s progress, flags, discussions, or new trainings.'}</p>{!p.hireName&&<div className="suggestions">{SUGGESTIONS.map(q=><button key={q} disabled={busy} onClick={()=>p.ask(q)}>{q}<ArrowUpRight size={14}/></button>)}</div>}</div>
 :<div className="chat-history">{chat.map((turn:any,i:number)=><article className="turn" key={i}><div className="user-message">{turn.question}</div><div className="answer"><div className="row"><Sparkles size={16}/><strong>Ask Apex</strong><Badge>{answerLabel(turn)}</Badge></div>{turn.hireName&&<span className="muted small">Hire: {turn.hireName}</span>}
  {turn.error?<p className="error-text">{turn.error}</p>:turn.answer?<SharedAnswer turn={turn}/>:<p className="loading">Retrieving evidence…</p>}<InteractionFeedback turn={turn}/></div></article>)}</div>}</div>
 {!compact&&<><SharedTeamQuestions/><InteractionHistory role="manager"/></>}<form className="composer" onSubmit={e=>{e.preventDefault();p.ask()}}><textarea ref={inputRef} aria-label="Question for Ask Apex" maxLength={1500} placeholder={p.hireName?'Type your question about this hire…':'Ask about your team…'} value={p.question} onChange={e=>p.setQuestion(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();p.ask()}}}/><div className="row"><span className="muted small">Hugging Face uses your question and team records · Enter to send</span><button className="button primary push" disabled={!p.question.trim()||busy} type="submit"><Send size={14}/>{busy?'Working…':'Send'}</button></div></form>
 {p.error&&<p role="alert" className="error-text">{p.error}</p>}
 <div className="row chat-footer"><button className="text-button" onClick={p.clear} disabled={busy||!chat.length}>Clear conversation</button><span className="muted small">No messages are sent to employees. Answers do not change records.</span></div>
 </div>
}
export function AssistantPopup({inputRef,...p}:AssistantProps&{open:boolean,setOpen:(o:boolean)=>void,openFull:()=>void}){
 return <>{p.open&&<section className="popup" role="dialog" aria-label="Ask Apex"><div className="popup-head"><span className="row"><Sparkles size={15}/><strong>Ask Apex</strong></span><span className="row push"><button className="text-button" onClick={p.openFull}><Maximize2 size={12}/>Open full page</button><button className="icon-button" aria-label="Close Ask Apex" onClick={()=>p.setOpen(false)}><X size={16}/></button></span></div><div className="popup-body"><Assistant {...p} inputRef={inputRef} compact/></div></section>}
 <button className="fab" aria-label={p.open?'Close Ask Apex':'Open Ask Apex'} aria-expanded={p.open} onClick={()=>p.setOpen(!p.open)}>{p.open?<X size={20}/>:<MessageSquare size={20}/>}</button></>
}
