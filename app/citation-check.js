// Structural provenance validation, not semantic truth verification.
const normalize=s=>String(s).normalize('NFKC').replace(/\s+/g,' ').trim();
function corpus(ref){
 const values=[ref.text];
 const walk=x=>{if(typeof x==='string')values.push(x);else if(x&&typeof x==='object')Object.values(x).forEach(walk);};
 try{walk(JSON.parse(ref.text));}catch{}
 return values.map(normalize);
}
// The model chooses an index; the server supplies the original excerpt verbatim.
export function sourcePassages(ref){
 const values=[];
 const add=(value)=>{if(typeof value!=='string')return;if(value.length>700){for(const sentence of value.match(/[^.!?]+[.!?]*/g)||[])if(sentence.length<=700)add(sentence.trim());return;}if(normalize(value).length>=8&&!values.includes(value))values.push(value);};
 const walk=x=>{if(typeof x==='string')add(x);else if(x&&typeof x==='object'){const json=JSON.stringify(x);if(json.length<=700)add(json);Object.values(x).forEach(walk);}};
 try{walk(JSON.parse(ref.text));}catch{add(ref.text);}
 return values.map((quote,index)=>({index,quote}));
}
export function evidenceWithPassages(evidence){return evidence.map(ref=>({...ref,passages:sourcePassages(ref)}));}
export function validateCitedAnswer(raw,evidence,options={requireDraft:false}){
 let data;
 try{data=JSON.parse(raw.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,''));}catch{return {ok:false,reason:'Response was not valid structured JSON.'};}
 const sources=new Map(evidence.map(e=>[e.id,e]));
 if(!data||!Array.isArray(data.answer)||!data.answer.length||data.answer.length>6||!Array.isArray(data.nextSteps)||(!data.nextSteps.length&&!options.allowEmptyNextSteps)||data.nextSteps.length>4)return {ok:false,reason:'Answer or next-step statements were missing.'};
 const drafts=data.drafts??[];
 if(!Array.isArray(drafts)||drafts.length>4||(options.requireDraft&&!drafts.length))return {ok:false,reason:'The user requested an actual message draft; include drafts with recipient, subject and sourced body paragraphs.'};
 for(const draft of drafts)if(!draft||typeof draft.recipient!=='string'||!draft.recipient.trim()||draft.recipient.length>140||typeof draft.subject!=='string'||!draft.subject.trim()||draft.subject.length>180||!Array.isArray(draft.body)||!draft.body.length||draft.body.length>5)return {ok:false,reason:'A draft needs a recipient role, subject and sourced body paragraphs.'};
 const excerpts=[];
 for(const item of [...data.answer,...data.nextSteps,...drafts.flatMap(d=>d.body)]){
  if(!item||typeof item.text!=='string'||!item.text.trim()||item.text.length>1600||!Array.isArray(item.sources)||!item.sources.length||item.sources.length>5)return {ok:false,reason:'A statement had no usable source references.'};
  const summaryOnly=item.sources.every(s=>s?.id==='SUMMARY');
  const ticketCount=/\b(?:\d+|zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|no)\s+(?:(?:open|closed|active|resolved|pending|unresolved|outstanding|support|help\s*desk)\s+){0,3}tickets?\b|\b(?:ticket count|(?:open |support )?tickets?)\s*(?:is|are|of|:|=|total(?:s|ing)?)\s*\d+\b/i;
  if(summaryOnly && ticketCount.test(item.text))return {ok:false,reason:'SUMMARY.support counts people needing help. It cannot establish how many tickets are open or closed. Restate the metric in people.'};
  if(item.sources.some(s=>sources.get(s?.id)?.kind==='external_reference')&&!/gitlab/i.test(item.text))return {ok:false,reason:'Statements citing external references must explicitly name GitLab; its practices are not Apex policy.'};
  // Citations are rendered by the server; the model must not smuggle extra IDs into prose.
  if(/\[[^\]\n]+\]/.test(item.text))return {ok:false,reason:'Inline citations must be supplied through the sources field.'};
  for(const source of item.sources){
   const ref=sources.get(source?.id);
   if(!ref)return {ok:false,reason:'A statement referenced an ID outside the retrieved evidence.'};
   let quote;
   if(source.excerptIndex!==undefined){
    if(!Number.isInteger(source.excerptIndex)||source.excerptIndex<0)return {ok:false,reason:'An excerptIndex was not a nonnegative integer.'};
    quote=sourcePassages(ref)[source.excerptIndex]?.quote;
    if(!quote)return {ok:false,reason:'An excerptIndex was outside the supplied passages for '+source.id+'.'};
   }else{
    quote=source.quote;
    if(typeof quote!=='string'||normalize(quote).length<8||quote.length>700||!corpus(ref).some(text=>text.includes(normalize(quote))))return {ok:false,reason:'A quoted excerpt did not match the retrieved source '+source.id+'.'};
   }
   if(!excerpts.some(e=>e.id===source.id&&e.quote===quote))excerpts.push({id:source.id,title:ref.title,quote,...(ref.sourceUrl?{sourceUrl:ref.sourceUrl,organization:ref.organization,license:ref.license,attribution:ref.attribution,modificationNotice:ref.modificationNotice}: {})});
  }
 }
 const render=items=>items.map(item=>item.text.trim()+' '+[...new Set(item.sources.map(s=>s.id))].map(id=>'['+id+']').join(' ')).join('\n\n');
 return {ok:true,drafts:drafts.map(d=>({recipient:d.recipient,subject:d.subject,body:d.body.map(p=>p.text.trim()).join('\n\n'),sourceIds:[...new Set(d.body.flatMap(p=>p.sources.map(s=>s.id)))]})),answer:'Answer\n'+render(data.answer)+(data.nextSteps.length?'\n\nSuggested next step · '+(options.role&&options.role!=='talent_development'?'for you':'for Daniel')+' to review\n'+render(data.nextSteps):''),excerpts};
}

export function groundingVerdict(raw){
 try{
  const d=JSON.parse(String(raw).trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,''));
  return {unsupported:Array.isArray(d?.unsupported)?d.unsupported.filter(s=>typeof s==='string').slice(0,4):[],supported:d?.supported===true&&Array.isArray(d.unsupported)&&d.unsupported.length===0,reason:typeof d?.reason==='string'?d.reason.slice(0,600):'The grounding check did not establish support for every statement.'};
 }catch{return {supported:false,reason:'The grounding check did not return a valid verdict.'};}
}
